const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const https = require('https');
const http = require('http');
const { pool } = require('../db');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_FIELDS = {
  leagues: ['name', 'country', 'season', 'image_path'],
  teams:   ['name', 'country', 'founded_year', 'image_path'],
  players: ['name', 'image_path', 'team_id'],
};

function getExtFromContentType(ct) {
  if (ct.includes('svg'))           return '.svg';
  if (ct.includes('png'))           return '.png';
  if (ct.includes('jpeg') || ct.includes('jpg')) return '.jpg';
  if (ct.includes('gif'))           return '.gif';
  if (ct.includes('webp'))          return '.webp';
  return '';
}

function getExtFromUrl(url) {
  try {
    const ext = path.extname(new URL(url).pathname).toLowerCase();
    return ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].includes(ext) ? ext : '';
  } catch { return ''; }
}

function downloadImageFromUrl(url, entity) {
  return new Promise((resolve, reject) => {
    function doGet(targetUrl, hops) {
      if (hops > 5) return reject(new Error('Redirecionamentos demais'));
      const mod = targetUrl.startsWith('https') ? https : http;

      const req = mod.get(targetUrl, {
        headers: { 'User-Agent': 'Mozilla/5.0 FC-Companion/1.0' },
        timeout: 15000,
      }, (res) => {
        if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
          res.resume();
          const loc = res.headers.location;
          const nextUrl = loc.startsWith('http') ? loc : new URL(loc, targetUrl).href;
          return doGet(nextUrl, hops + 1);
        }
        if (res.statusCode !== 200) {
          res.resume();
          return reject(new Error(`HTTP ${res.statusCode}`));
        }

        const ct = res.headers['content-type'] || '';
        const ext = getExtFromContentType(ct) || getExtFromUrl(targetUrl) || '.png';
        const filename = `${entity}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
        const filePath = path.join(uploadsDir, filename);
        const file = fs.createWriteStream(filePath);

        res.pipe(file);
        file.on('finish', () => { file.close(); resolve(filename); });
        file.on('error', (err) => { try { fs.unlinkSync(filePath); } catch {} reject(err); });
        res.on('error', (err) => { file.destroy(); try { fs.unlinkSync(filePath); } catch {} reject(err); });
      });

      req.on('error', reject);
      req.on('timeout', () => { req.destroy(); reject(new Error('Timeout ao baixar imagem')); });
    }

    doGet(url, 0);
  });
}

async function resolveImage(item, entity) {
  if (item.image_url) {
    try {
      const filename = await downloadImageFromUrl(item.image_url, entity);
      return { image_path: filename, image_downloaded: true, warning: null };
    } catch (err) {
      return {
        image_path: item.image_url,
        image_downloaded: false,
        warning: `Imagem não baixada (${err.message}), URL salva como fallback`,
      };
    }
  }
  if (item.image_path) return { image_path: item.image_path, image_downloaded: false, warning: null };
  return { image_path: null, image_downloaded: false, warning: null };
}

async function upsertRecord(client, { table, entity, item, allowedFields, extraPayload = {} }) {
  const { image_path, image_downloaded, warning } = await resolveImage(item, entity);

  const payload = { ...extraPayload };
  for (const field of allowedFields) {
    if (field === 'image_path') continue; // handled separately
    if (field in item) payload[field] = item[field] === '' ? '' : (item[field] ?? null);
  }
  if (image_path !== null) payload.image_path = image_path;

  // Find existing: by id first, then by name
  let existing = null;
  if (item.id) {
    const { rows } = await client.query(`SELECT * FROM ${table} WHERE id = $1`, [item.id]);
    existing = rows[0] || null;
  }
  if (!existing && item.name) {
    const { rows } = await client.query(
      `SELECT * FROM ${table} WHERE LOWER(name) = LOWER($1)`,
      [item.name.trim()]
    );
    existing = rows[0] || null;
  }

  let row, action;

  if (existing) {
    const fields = Object.keys(payload);
    if (fields.length > 0) {
      const setClauses = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
      const { rows } = await client.query(
        `UPDATE ${table} SET ${setClauses} WHERE id = $${fields.length + 1} RETURNING *`,
        [...Object.values(payload), existing.id]
      );
      row = rows[0];
    } else {
      row = existing;
    }
    action = 'updated';
  } else {
    const fields = Object.keys(payload);
    if (fields.length === 0) throw new Error('Nenhum campo válido para inserção');
    const placeholders = fields.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } = await client.query(
      `INSERT INTO ${table} (${fields.join(', ')}) VALUES (${placeholders}) RETURNING *`,
      Object.values(payload)
    );
    row = rows[0];
    action = 'created';
  }

  return { action, row, image_downloaded, warning };
}

async function processImport(req, res, { table, entity, allowedFields, validate, buildExtra }) {
  const { data } = req.body;
  if (!Array.isArray(data)) return res.status(400).json({ error: 'data deve ser um array JSON' });

  const results = [];
  let created = 0, updated = 0, errors = 0, warnings = 0;
  const client = await pool.connect();

  try {
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      try {
        const validationError = validate(item);
        if (validationError) {
          errors++;
          results.push({ index: i, action: 'error', name: item.name || null, error: validationError });
          continue;
        }

        const extra = buildExtra ? await buildExtra(client, item, results) : {};
        const extraWarning = extra._warning;
        delete extra._warning;
        if (extraWarning) warnings++;

        const { action, row, image_downloaded, warning } = await upsertRecord(client, {
          table, entity, item, allowedFields, extraPayload: extra,
        });

        if (action === 'created') created++;
        else updated++;
        if (warning) warnings++;

        const resultItem = { index: i, action, id: row.id, name: row.name, image_downloaded };
        const w = [warning, extraWarning].filter(Boolean).join('; ');
        if (w) resultItem.warning = w;
        results.push(resultItem);
      } catch (err) {
        errors++;
        results.push({ index: i, action: 'error', name: item.name || null, error: err.message });
      }
    }
  } finally {
    client.release();
  }

  res.json({
    success: true,
    summary: { total: data.length, created, updated, errors, warnings },
    results,
  });
}

// POST /api/import/leagues
router.post('/leagues', (req, res) => processImport(req, res, {
  table: 'leagues',
  entity: 'league',
  allowedFields: ALLOWED_FIELDS.leagues,
  validate: (item) => (!item.name?.trim() ? "Campo 'name' é obrigatório" : null),
}));

// POST /api/import/teams
router.post('/teams', (req, res) => processImport(req, res, {
  table: 'teams',
  entity: 'team',
  allowedFields: ALLOWED_FIELDS.teams,
  validate: (item) => (!item.name?.trim() ? "Campo 'name' é obrigatório" : null),
}));

// POST /api/import/players
router.post('/players', (req, res) => processImport(req, res, {
  table: 'players',
  entity: 'player',
  allowedFields: ALLOWED_FIELDS.players,
  validate: (item) => (!item.name?.trim() ? "Campo 'name' é obrigatório" : null),
  buildExtra: async (client, item) => {
    const extra = {};
    if (item.team_name && !('team_id' in item)) {
      const { rows } = await client.query(
        'SELECT id FROM teams WHERE LOWER(name) = LOWER($1)',
        [item.team_name.trim()]
      );
      if (rows.length) {
        extra.team_id = rows[0].id;
      } else {
        extra.team_id = null;
        extra._warning = `Time '${item.team_name}' não encontrado, team_id definido como NULL`;
      }
    } else if ('team_id' in item) {
      extra.team_id = item.team_id;
    }
    return extra;
  },
}));

// POST /api/import/awards
router.post('/awards', async (req, res) => {
  const { data } = req.body;
  if (!Array.isArray(data)) return res.status(400).json({ error: 'data deve ser um array JSON' });

  const VALID_CATS = ['top_scorers', 'top_assists', 'top_goalkeepers'];
  const results = [];
  let created = 0, updated = 0, errors = 0;
  const client = await pool.connect();

  try {
    for (let i = 0; i < data.length; i++) {
      const item = data[i];
      try {
        if (!item.season?.trim()) throw new Error("Campo 'season' é obrigatório");
        if (!VALID_CATS.includes(item.category)) throw new Error('category inválida. Use: top_scorers, top_assists, top_goalkeepers');
        if (!item.player_name && !item.player_id) throw new Error("player_name ou player_id é obrigatório");
        if (!item.league_name && !item.league_id) throw new Error("league_name ou league_id é obrigatório");
        const pos = parseInt(item.position_in_ranking);
        if (!pos || pos < 1 || pos > 5) throw new Error('position_in_ranking deve ser entre 1 e 5');
        const stat = parseInt(item.stat_value ?? 0);
        if (isNaN(stat) || stat < 0) throw new Error('stat_value não pode ser negativo');

        // Resolve league
        let leagueId = item.league_id;
        let leagueName;
        if (leagueId) {
          const { rows } = await client.query('SELECT id, name FROM leagues WHERE id = $1', [leagueId]);
          if (!rows.length) throw new Error(`Liga com id ${leagueId} não encontrada`);
          leagueName = rows[0].name;
        } else {
          const { rows } = await client.query('SELECT id, name FROM leagues WHERE LOWER(name) = LOWER($1)', [item.league_name.trim()]);
          if (!rows.length) throw new Error(`Liga '${item.league_name}' não encontrada`);
          leagueId = rows[0].id;
          leagueName = rows[0].name;
        }

        // Resolve player
        let playerId = item.player_id;
        let playerName;
        if (playerId) {
          const { rows } = await client.query('SELECT id, name FROM players WHERE id = $1', [playerId]);
          if (!rows.length) throw new Error(`Jogador com id ${playerId} não encontrado`);
          playerName = rows[0].name;
        } else {
          const { rows } = await client.query('SELECT id, name FROM players WHERE LOWER(name) = LOWER($1)', [item.player_name.trim()]);
          if (!rows.length) throw new Error(`Jogador '${item.player_name}' não encontrado`);
          playerId = rows[0].id;
          playerName = rows[0].name;
        }

        // Upsert award category
        const { rows: catRows } = await client.query(`
          INSERT INTO league_award_categories (league_id, season, category)
          VALUES ($1, $2, $3)
          ON CONFLICT (league_id, season, category) DO UPDATE SET season = EXCLUDED.season
          RETURNING id
        `, [leagueId, item.season.trim(), item.category]);
        const categoryId = catRows[0].id;

        // Upsert entry
        const { rows: existingEntry } = await client.query(
          'SELECT * FROM league_award_entries WHERE award_category_id = $1 AND player_id = $2',
          [categoryId, playerId]
        );

        let action;
        if (existingEntry.length) {
          if (existingEntry[0].position_in_ranking !== pos) {
            const { rows: posConflict } = await client.query(`
              SELECT lae.position_in_ranking, p.name AS player_name
              FROM league_award_entries lae JOIN players p ON p.id = lae.player_id
              WHERE lae.award_category_id = $1 AND lae.position_in_ranking = $2 AND lae.player_id <> $3
            `, [categoryId, pos, playerId]);
            if (posConflict.length) throw new Error(`Posição ${pos} já ocupada por ${posConflict[0].player_name}`);
          }
          await client.query(
            'UPDATE league_award_entries SET position_in_ranking = $1, stat_value = $2 WHERE award_category_id = $3 AND player_id = $4',
            [pos, stat, categoryId, playerId]
          );
          action = 'updated';
          updated++;
        } else {
          const { rows: posConflict } = await client.query(`
            SELECT lae.position_in_ranking, p.name AS player_name
            FROM league_award_entries lae JOIN players p ON p.id = lae.player_id
            WHERE lae.award_category_id = $1 AND lae.position_in_ranking = $2
          `, [categoryId, pos]);
          if (posConflict.length) throw new Error(`Posição ${pos} já ocupada por ${posConflict[0].player_name}`);

          const { rows: countRes } = await client.query(
            'SELECT COUNT(*)::int AS total FROM league_award_entries WHERE award_category_id = $1',
            [categoryId]
          );
          if (countRes[0].total >= 5) throw new Error('Limite de 5 jogadores por categoria atingido');

          await client.query(
            'INSERT INTO league_award_entries (award_category_id, player_id, position_in_ranking, stat_value) VALUES ($1, $2, $3, $4)',
            [categoryId, playerId, pos, stat]
          );
          action = 'created';
          created++;
        }

        results.push({ index: i, action, id: playerId, name: `${playerName} (${item.category} — ${item.season.trim()})` });
      } catch (err) {
        errors++;
        results.push({ index: i, action: 'error', name: item.player_name || String(item.player_id || `item ${i + 1}`), error: err.message });
      }
    }
  } finally {
    client.release();
  }

  res.json({ success: true, summary: { total: data.length, created, updated, errors, warnings: 0 }, results });
});

module.exports = router;
