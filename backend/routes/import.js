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
  players: ['name', 'image_path', 'team_id', 'positions', 'overall', 'potential', 'birth_date', 'nationality', 'skills'],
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

      const reqOptions = {
        headers: { 'User-Agent': 'Mozilla/5.0 FC-Companion/1.0' },
        timeout: 15000,
        ...(targetUrl.startsWith('https') ? { rejectUnauthorized: false } : {}),
      };
      const req = mod.get(targetUrl, reqOptions, (res) => {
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
      console.warn(`[IMPORT] Falha ao baixar imagem de ${item.image_url}:`, err.message);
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

async function processTeamLeagues(teamId, leaguesArray, client) {
  const results = [];

  for (const entry of leaguesArray) {
    if (!entry.league_name || !entry.season) {
      results.push({
        league_name: entry.league_name || null,
        season: entry.season || null,
        status: 'error',
        reason: 'league_name e season são obrigatórios para vincular liga',
      });
      continue;
    }

    const leagueResult = await client.query(
      `SELECT id, name FROM leagues WHERE LOWER(TRIM(name)) = LOWER(TRIM($1)) LIMIT 1`,
      [entry.league_name]
    );

    if (leagueResult.rows.length === 0) {
      results.push({
        league_name: entry.league_name,
        season: entry.season,
        status: 'warning',
        reason: `Liga "${entry.league_name}" não encontrada no banco — entrada ignorada`,
      });
      continue;
    }

    const leagueId = leagueResult.rows[0].id;
    const existing = await client.query(
      `SELECT id FROM team_league_history WHERE team_id = $1 AND league_id = $2 AND season = $3`,
      [teamId, leagueId, entry.season]
    );

    if (existing.rows.length > 0) {
      const updates = {};
      if (entry.placement !== undefined) updates.placement = entry.placement;
      if (entry.champion !== undefined) updates.champion = entry.champion;

      if (Object.keys(updates).length > 0) {
        const fields = Object.keys(updates);
        const values = Object.values(updates);
        const setClauses = fields.map((f, i) => `${f} = $${i + 1}`).join(', ');
        await client.query(
          `UPDATE team_league_history SET ${setClauses}
           WHERE team_id = $${fields.length + 1} AND league_id = $${fields.length + 2} AND season = $${fields.length + 3}`,
          [...values, teamId, leagueId, entry.season]
        );
      }

      results.push({ league_name: leagueResult.rows[0].name, season: entry.season, status: 'updated' });
    } else {
      await client.query(
        `INSERT INTO team_league_history (team_id, league_id, season, placement, champion)
         VALUES ($1, $2, $3, $4, $5)`,
        [teamId, leagueId, entry.season, entry.placement ?? null, entry.champion ?? false]
      );
      results.push({ league_name: leagueResult.rows[0].name, season: entry.season, status: 'created' });
    }
  }

  return results;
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
router.post('/teams', async (req, res) => {
  const { data } = req.body;
  if (!Array.isArray(data)) return res.status(400).json({ error: 'data deve ser um array JSON' });

  const results = [];
  let created = 0, updated = 0, errors = 0, warnings = 0;

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    const client = await pool.connect();
    try {
      if (!item.name?.trim()) throw new Error("Campo 'name' é obrigatório");

      await client.query('BEGIN');

      const { action, row, image_downloaded, warning } = await upsertRecord(client, {
        table: 'teams', entity: 'team', item, allowedFields: ALLOWED_FIELDS.teams,
      });

      let leagueResults = [];
      if (Array.isArray(item.leagues) && item.leagues.length > 0) {
        leagueResults = await processTeamLeagues(row.id, item.leagues, client);
        warnings += leagueResults.filter(r => r.status === 'warning' || r.status === 'error').length;
      }

      await client.query('COMMIT');

      if (action === 'created') created++;
      else updated++;
      if (warning) warnings++;

      const resultItem = { index: i, action, id: row.id, name: row.name, image_downloaded, leagues_processed: leagueResults };
      if (warning) resultItem.warning = warning;
      results.push(resultItem);
    } catch (err) {
      await client.query('ROLLBACK');
      errors++;
      results.push({ index: i, action: 'error', name: item.name || null, error: err.message, leagues_processed: [] });
    } finally {
      client.release();
    }
  }

  res.json({ success: true, summary: { total: data.length, created, updated, errors, warnings }, results });
});

// POST /api/import/players
router.post('/players', async (req, res) => {
  let responseSent = false;
  const safeSend = (payload) => {
    if (responseSent) return;
    responseSent = true;
    res.json(payload);
  };

  const data = req.body?.data;
  const { total_count } = req.body || {};

  if (!data || !Array.isArray(data)) {
    return safeSend({
      success: false,
      summary: { total: 0, created: 0, updated: 0, errors: 1, warnings: 0 },
      results: [{ index: 0, action: 'error', name: null, error: 'Body inválido: esperado { data: [...] }' }],
    });
  }

  if (data.length === 0) {
    return safeSend({
      success: true,
      summary: { total: 0, created: 0, updated: 0, errors: 0, warnings: 0 },
      results: [],
    });
  }

  const isLarge = (total_count || data.length) > 500;
  const BATCH_SIZE = 30;
  const PLAYER_COLS = ['name', 'positions', 'overall', 'potential', 'birth_date', 'nationality', 'skills', 'team_id', 'image_path'];

  const results = [];
  let created = 0, updated = 0, errors = 0, warnings = 0;
  const client = await pool.connect();
  const teamCache = new Map();

  async function resolveTeamId(teamName) {
    const key = teamName.trim().toLowerCase();
    if (teamCache.has(key)) return teamCache.get(key);
    const { rows } = await client.query('SELECT id FROM teams WHERE LOWER(name) = LOWER($1)', [teamName.trim()]);
    const id = rows[0]?.id ?? null;
    teamCache.set(key, id);
    return id;
  }

  console.log(`[IMPORT] Iniciando importação de ${data.length} jogadores`);

  try {
    for (let batchStart = 0; batchStart < data.length; batchStart += BATCH_SIZE) {
      if (batchStart % 100 === 0 && batchStart > 0) {
        console.log(`[IMPORT] Progresso: ${batchStart}/${data.length}`);
      }

      const batch = data.slice(batchStart, batchStart + BATCH_SIZE);
      const prepared = [];

      for (let i = 0; i < batch.length; i++) {
        const item = batch[i];
        const idx = batchStart + i;

        try {
          if (!item.name?.trim()) {
            errors++;
            results.push({ index: idx, action: 'error', name: item.name || null, error: "Campo 'name' é obrigatório" });
            continue;
          }

          let team_id = null;
          let teamWarning = null;
          if ('team_id' in item) {
            team_id = item.team_id;
          } else if (item.team_name) {
            team_id = await resolveTeamId(item.team_name);
            if (team_id === null) {
              teamWarning = `Time '${item.team_name}' não encontrado, team_id definido como NULL`;
              warnings++;
            }
          }

          let image_path = null;
          let image_downloaded = false;
          let imageWarning = null;
          if (isLarge) {
            image_path = item.image_url || item.image_path || null;
          } else {
            const resolved = await resolveImage(item, 'player');
            image_path = resolved.image_path;
            image_downloaded = resolved.image_downloaded;
            imageWarning = resolved.warning;
            if (imageWarning) warnings++;
          }

          prepared.push({
            idx,
            name: item.name.trim(),
            positions: item.positions ?? null,
            overall: item.overall ?? null,
            potential: item.potential ?? null,
            birth_date: item.birth_date ?? null,
            nationality: item.nationality ?? null,
            skills: item.skills ?? null,
            team_id,
            image_path,
            image_downloaded,
            teamWarning,
            imageWarning,
          });
        } catch (itemErr) {
          console.error(`[IMPORT] Erro no item ${idx}:`, itemErr.message);
          errors++;
          results.push({ index: idx, action: 'error', name: item?.name || null, error: itemErr.message });
        }
      }

      if (prepared.length === 0) continue;

      try {
        const batchNames = prepared.map(p => p.name.toLowerCase());
        const { rows: existingRows } = await client.query(
          'SELECT LOWER(TRIM(name)) AS norm_name FROM players WHERE LOWER(TRIM(name)) = ANY($1)',
          [batchNames]
        );
        const existingSet = new Set(existingRows.map(r => r.norm_name));

        const values = [];
        const placeholders = prepared.map((p, i) => {
          const base = i * PLAYER_COLS.length;
          values.push(p.name, p.positions, p.overall, p.potential, p.birth_date, p.nationality, p.skills, p.team_id, p.image_path);
          return `(${PLAYER_COLS.map((_, j) => `$${base + j + 1}`).join(', ')})`;
        });

        const setClauses = PLAYER_COLS
          .filter(c => c !== 'name')
          .map(c => c === 'image_path'
            ? `${c} = COALESCE(EXCLUDED.${c}, players.${c})`
            : `${c} = EXCLUDED.${c}`)
          .join(', ');

        const { rows } = await client.query(
          `INSERT INTO players (${PLAYER_COLS.join(', ')})
           VALUES ${placeholders.join(', ')}
           ON CONFLICT (LOWER(TRIM(name))) DO UPDATE SET ${setClauses}
           RETURNING id, name`,
          values
        );

        const rowMap = new Map(rows.map(r => [r.name.toLowerCase(), r]));

        for (const p of prepared) {
          const row = rowMap.get(p.name.toLowerCase());
          if (!row) {
            errors++;
            results.push({ index: p.idx, action: 'error', name: p.name, error: 'Falha inesperada no upsert' });
            continue;
          }
          const action = existingSet.has(p.name.toLowerCase()) ? 'updated' : 'created';
          if (action === 'created') created++; else updated++;
          const w = [p.teamWarning, p.imageWarning].filter(Boolean).join('; ');
          const resultItem = { index: p.idx, action, id: row.id, name: row.name, image_downloaded: p.image_downloaded };
          if (w) resultItem.warning = w;
          results.push(resultItem);
        }
      } catch (batchErr) {
        console.error(`[IMPORT] Erro no batch ${batchStart}-${batchStart + BATCH_SIZE}:`, batchErr.message);
        for (const p of prepared) {
          errors++;
          results.push({ index: p.idx, action: 'error', name: p.name, error: batchErr.message });
        }
      }
    }
  } catch (fatalErr) {
    console.error('[IMPORT PLAYERS] Erro fatal:', fatalErr);
    return safeSend({
      success: false,
      summary: { total: data.length, created, updated, errors: errors + 1, warnings },
      results: [...results, { index: -1, action: 'error', name: null, error: fatalErr.message }],
    });
  } finally {
    client.release();
  }

  console.log(`[IMPORT] Concluído: ${results.length} resultados`);
  safeSend({ success: true, summary: { total: data.length, created, updated, errors, warnings }, results });
});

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
