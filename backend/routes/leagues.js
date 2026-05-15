const express = require('express');
const router = express.Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { pool } = require('../db');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `league-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|svg\+xml/;
    const okExt = /jpeg|jpg|png|gif|webp|svg/.test(path.extname(file.originalname).toLowerCase());
    const okMime = allowed.test(file.mimetype);
    cb(null, okExt && okMime);
  },
});

function deleteImage(filename) {
  if (!filename) return;
  const p = path.join(uploadsDir, filename);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

// GET all
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT l.*,
             (SELECT COUNT(DISTINCT tlh.team_id)::int
              FROM team_league_history tlh
              WHERE tlh.league_id = l.id) AS team_count,
             (SELECT COUNT(DISTINCT tlh.season)::int
              FROM team_league_history tlh
              WHERE tlh.league_id = l.id) AS season_count,
             (SELECT COUNT(*)::int FROM weekly_highlights wh WHERE wh.league_id = l.id) AS highlight_count,
             (SELECT array_agg(DISTINCT lac.season ORDER BY lac.season DESC)
              FROM league_award_categories lac
              WHERE lac.league_id = l.id) AS award_seasons,
             (SELECT lac.season
              FROM league_award_categories lac
              WHERE lac.league_id = l.id
              ORDER BY lac.season DESC NULLS LAST
              LIMIT 1) AS latest_awards_season,
             latest.team_name AS latest_champion_name,
             latest.team_image AS latest_champion_image,
             latest.season AS latest_champion_season,
             lh.id AS lh_id,
             lh.week_label AS lh_week_label,
             lh.week_start AS lh_week_start,
             lh.week_end AS lh_week_end,
             lh.player_count AS lh_player_count
      FROM leagues l
      LEFT JOIN LATERAL (
        SELECT t.name AS team_name, t.image_path AS team_image, tlh.season
        FROM team_league_history tlh
        JOIN teams t ON t.id = tlh.team_id
        WHERE tlh.league_id = l.id AND tlh.champion = TRUE
        ORDER BY tlh.season DESC NULLS LAST, tlh.created_at DESC
        LIMIT 1
      ) latest ON true
      LEFT JOIN LATERAL (
        SELECT wh.id, wh.week_label, wh.week_start, wh.week_end,
               COUNT(whp.id)::int AS player_count
        FROM weekly_highlights wh
        LEFT JOIN weekly_highlight_players whp ON whp.highlight_id = wh.id
        WHERE wh.league_id = l.id
        GROUP BY wh.id
        ORDER BY wh.created_at DESC
        LIMIT 1
      ) lh ON true
      ORDER BY l.created_at DESC
    `);
    const data = rows.map(r => {
      const latest_highlight = r.lh_id ? {
        id: r.lh_id,
        week_label: r.lh_week_label,
        week_start: r.lh_week_start,
        week_end: r.lh_week_end,
        player_count: r.lh_player_count,
      } : null;
      const { lh_id, lh_week_label, lh_week_start, lh_week_end, lh_player_count, ...rest } = r;
      return { ...rest, latest_highlight };
    });
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET by id — includes teams and champions lists
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT l.*,
             (SELECT COUNT(DISTINCT tlh.team_id)::int
              FROM team_league_history tlh
              WHERE tlh.league_id = l.id) AS team_count,
             (SELECT COUNT(DISTINCT tlh.season)::int
              FROM team_league_history tlh
              WHERE tlh.league_id = l.id) AS season_count,
             (SELECT COUNT(*)::int FROM weekly_highlights wh WHERE wh.league_id = l.id) AS highlight_count,
             (SELECT array_agg(DISTINCT lac.season ORDER BY lac.season DESC)
              FROM league_award_categories lac
              WHERE lac.league_id = l.id) AS award_seasons,
             (SELECT lac.season
              FROM league_award_categories lac
              WHERE lac.league_id = l.id
              ORDER BY lac.season DESC NULLS LAST
              LIMIT 1) AS latest_awards_season
      FROM leagues l
      WHERE l.id = $1
    `, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'League not found' });

    const league = rows[0];

    const { rows: teams } = await pool.query(`
      SELECT tlh.id, tlh.season, tlh.placement, tlh.champion,
             t.id AS team_id, t.name AS team_name, t.image_path AS team_image
      FROM team_league_history tlh
      JOIN teams t ON t.id = tlh.team_id
      WHERE tlh.league_id = $1
      ORDER BY tlh.season DESC NULLS LAST, tlh.placement ASC NULLS LAST
    `, [req.params.id]);

    const { rows: champions } = await pool.query(`
      SELECT tlh.season, t.id AS team_id, t.name AS team_name, t.image_path AS team_image
      FROM team_league_history tlh
      JOIN teams t ON t.id = tlh.team_id
      WHERE tlh.league_id = $1 AND tlh.champion = TRUE
      ORDER BY tlh.season DESC NULLS LAST
    `, [req.params.id]);

    const { rows: topScorers } = await pool.query(`
      SELECT p.id, p.name, p.image_path, SUM(plh.goals)::int AS total_goals
      FROM player_league_history plh
      JOIN players p ON p.id = plh.player_id
      WHERE plh.league_id = $1
      GROUP BY p.id, p.name, p.image_path
      ORDER BY total_goals DESC
      LIMIT 3
    `, [req.params.id]);

    const { rows: topAssists } = await pool.query(`
      SELECT p.id, p.name, p.image_path, SUM(plh.assists)::int AS total_assists
      FROM player_league_history plh
      JOIN players p ON p.id = plh.player_id
      WHERE plh.league_id = $1
      GROUP BY p.id, p.name, p.image_path
      ORDER BY total_assists DESC
      LIMIT 3
    `, [req.params.id]);

    const { rows: coaches } = await pool.query(`
      SELECT DISTINCT ON (c.id) c.id, c.name, c.image_path,
             clh.season, clh.placement, clh.champion,
             cht.id AS team_id, cht.name AS team_name, cht.image_path AS team_image
      FROM coach_league_history clh
      JOIN coaches c ON c.id = clh.coach_id
      LEFT JOIN teams cht ON cht.id = clh.team_id
      WHERE clh.league_id = $1
      ORDER BY c.id, clh.season DESC NULLS LAST
    `, [req.params.id]);

    res.json({ ...league, teams, champions, top_scorers: topScorers, top_assists: topAssists, coaches });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, country, season } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    const image_path = req.file ? req.file.filename : null;
    const { rows } = await pool.query(
      'INSERT INTO leagues (name, country, season, image_path) VALUES ($1, $2, $3, $4) RETURNING *',
      [name.trim(), country?.trim() || null, season?.trim() || null, image_path]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: current } = await pool.query('SELECT * FROM leagues WHERE id = $1', [id]);
    if (!current.length) return res.status(404).json({ error: 'League not found' });

    const { name, country, season } = req.body;
    let image_path = current[0].image_path;

    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    const { rows } = await pool.query(
      'UPDATE leagues SET name=$1, country=$2, season=$3, image_path=$4 WHERE id=$5 RETURNING *',
      [
        name?.trim() || current[0].name,
        country?.trim() || null,
        season?.trim() || null,
        image_path,
        id,
      ]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Shared helper ─────────────────────────────────────────────────────────────

async function resolveOrCreatePlayer(playerName, teamName, client) {
  const byNameAndTeam = await client.query(`
    SELECT p.id, p.name, p.team_id, t.name AS team_name
    FROM players p
    LEFT JOIN teams t ON t.id = p.team_id
    WHERE LOWER(TRIM(p.name)) = LOWER(TRIM($1))
      AND LOWER(TRIM(t.name)) = LOWER(TRIM($2))
    LIMIT 1
  `, [playerName, teamName]);
  if (byNameAndTeam.rows.length > 0) {
    return { player: byNameAndTeam.rows[0], action: 'found', warning: null };
  }

  const byName = await client.query(`
    SELECT p.id, p.name, p.team_id, t.name AS team_name
    FROM players p
    LEFT JOIN teams t ON t.id = p.team_id
    WHERE LOWER(TRIM(p.name)) = LOWER(TRIM($1))
    LIMIT 1
  `, [playerName]);
  if (byName.rows.length > 0) {
    return {
      player: byName.rows[0],
      action: 'found',
      warning: `Jogador encontrado só pelo nome — time "${teamName}" ignorado`,
    };
  }

  let teamId = null;
  let teamWarning = null;

  if (teamName) {
    const teamResult = await client.query(`
      SELECT id, name FROM teams
      WHERE LOWER(TRIM(name)) = LOWER(TRIM($1))
      LIMIT 1
    `, [teamName]);

    if (teamResult.rows.length > 0) {
      teamId = teamResult.rows[0].id;
    } else {
      const newTeam = await client.query(`
        INSERT INTO teams (name) VALUES ($1) RETURNING id, name
      `, [teamName]);
      teamId = newTeam.rows[0].id;
      teamWarning = `Time "${teamName}" não existia e foi criado automaticamente`;
    }
  }

  const newPlayer = await client.query(`
    INSERT INTO players (name, team_id)
    VALUES ($1, $2)
    RETURNING id, name, team_id
  `, [playerName, teamId]);

  return {
    player: { ...newPlayer.rows[0], team_name: teamName },
    action: 'player_created',
    warning: teamWarning
      ? `Jogador criado automaticamente. ${teamWarning}`
      : `Jogador "${playerName}" não existia e foi criado automaticamente`,
  };
}

// ── POST /:id/import/history ──────────────────────────────────────────────────

router.post('/:id/import/history', async (req, res) => {
  const leagueId = parseInt(req.params.id);
  const { data } = req.body;

  if (!Array.isArray(data) || data.length === 0) {
    return res.status(400).json({ error: 'Body inválido: esperado { data: [...] }' });
  }

  const results = [];

  for (let i = 0; i < data.length; i++) {
    const item = data[i];
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (!item.player_name || !item.team_name) {
        results.push({ index: i, action: 'error', error: 'player_name e team_name são obrigatórios' });
        await client.query('ROLLBACK');
        continue;
      }
      if (!item.season) {
        results.push({ index: i, action: 'error', player_name: item.player_name, error: 'season é obrigatório' });
        await client.query('ROLLBACK');
        continue;
      }

      const { player, action: playerAction, warning } = await resolveOrCreatePlayer(item.player_name, item.team_name, client);

      const existing = await client.query(`
        SELECT id FROM player_league_history
        WHERE player_id = $1 AND league_id = $2 AND season = $3
      `, [player.id, leagueId, item.season]);

      let action;
      if (existing.rows.length > 0) {
        const updates = {};
        if (item.goals     !== undefined) updates.goals     = item.goals;
        if (item.assists   !== undefined) updates.assists   = item.assists;
        if (item.placement !== undefined) updates.placement = item.placement;
        if (item.champion  !== undefined) updates.champion  = item.champion;

        if (Object.keys(updates).length > 0) {
          const fields = Object.keys(updates);
          const values = Object.values(updates);
          const set = fields.map((f, idx) => `${f} = $${idx + 1}`).join(', ');
          await client.query(
            `UPDATE player_league_history SET ${set}
             WHERE player_id = $${fields.length + 1} AND league_id = $${fields.length + 2} AND season = $${fields.length + 3}`,
            [...values, player.id, leagueId, item.season]
          );
        }
        action = 'updated';
      } else {
        await client.query(`
          INSERT INTO player_league_history
            (player_id, league_id, team_id, season, goals, assists, placement, champion)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        `, [
          player.id, leagueId, player.team_id || null, item.season,
          item.goals ?? 0, item.assists ?? 0, item.placement ?? null, item.champion ?? false,
        ]);
        action = 'created';
      }

      await client.query('COMMIT');
      results.push({
        index: i, action,
        player_action: playerAction,
        player_id: player.id, player_name: player.name, team_name: player.team_name,
        season: item.season, goals: item.goals ?? 0, assists: item.assists ?? 0,
        warning: warning || undefined,
      });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      results.push({ index: i, action: 'error', player_name: item.player_name || null, error: err.message });
    } finally {
      client.release();
    }
  }

  const summary = {
    total:           results.length,
    created:         results.filter(r => r.action === 'created').length,
    updated:         results.filter(r => r.action === 'updated').length,
    errors:          results.filter(r => r.action === 'error').length,
    warnings:        results.filter(r => r.warning).length,
    players_created: results.filter(r => r.player_action === 'player_created').length,
    teams_created:   results.filter(r => r.warning?.includes('Time') && r.warning?.includes('criado')).length,
  };
  res.json({ success: true, summary, results });
});

// ── POST /:id/import/weekly ───────────────────────────────────────────────────

router.post('/:id/import/weekly', async (req, res) => {
  const leagueId = parseInt(req.params.id);
  const { data } = req.body;

  if (!Array.isArray(data) || data.length === 0) {
    return res.status(400).json({ error: 'Body inválido: esperado { data: [...] }' });
  }

  const results = [];

  for (let i = 0; i < data.length; i++) {
    const week = data[i];
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      if (!week.week_label) {
        results.push({ index: i, action: 'error', error: 'week_label é obrigatório' });
        await client.query('ROLLBACK');
        continue;
      }
      if (!Array.isArray(week.players) || week.players.length === 0) {
        results.push({ index: i, action: 'error', week_label: week.week_label, error: 'players é obrigatório e não pode ser vazio' });
        await client.query('ROLLBACK');
        continue;
      }
      if (week.players.length > 10) {
        results.push({ index: i, action: 'error', week_label: week.week_label, error: 'Máximo de 10 jogadores por semana' });
        await client.query('ROLLBACK');
        continue;
      }

      const existingWeek = await client.query(`
        SELECT id FROM weekly_highlights
        WHERE league_id = $1 AND LOWER(TRIM(week_label)) = LOWER(TRIM($2))
      `, [leagueId, week.week_label]);

      let highlightId, weekAction;
      if (existingWeek.rows.length > 0) {
        highlightId = existingWeek.rows[0].id;
        await client.query(`
          UPDATE weekly_highlights
          SET week_start = COALESCE($1, week_start), week_end = COALESCE($2, week_end)
          WHERE id = $3
        `, [week.week_start || null, week.week_end || null, highlightId]);
        weekAction = 'updated';
      } else {
        const inserted = await client.query(`
          INSERT INTO weekly_highlights (league_id, week_label, week_start, week_end)
          VALUES ($1, $2, $3, $4) RETURNING id
        `, [leagueId, week.week_label, week.week_start || null, week.week_end || null]);
        highlightId = inserted.rows[0].id;
        weekAction = 'created';
      }

      const playerResults = [];
      for (const entry of week.players) {
        if (!entry.player_name || !entry.team_name) {
          playerResults.push({ player_name: entry.player_name || null, action: 'error', error: 'player_name e team_name são obrigatórios' });
          continue;
        }
        if (!entry.position || entry.position < 1 || entry.position > 10) {
          playerResults.push({ player_name: entry.player_name, action: 'error', error: 'position deve ser entre 1 e 10' });
          continue;
        }

        const { player, action: playerAction, warning } = await resolveOrCreatePlayer(entry.player_name, entry.team_name, client);

        await client.query(`
          INSERT INTO weekly_highlight_players (highlight_id, player_id, position_in_list, note)
          VALUES ($1, $2, $3, $4)
          ON CONFLICT (highlight_id, player_id)
            DO UPDATE SET position_in_list = $3, note = $4
        `, [highlightId, player.id, entry.position, entry.note || null]);

        playerResults.push({
          player_name:   player.name,
          team_name:     player.team_name,
          position:      entry.position,
          action:        'upserted',
          player_action: playerAction,
          warning:       warning || undefined,
        });
      }

      await client.query('COMMIT');
      results.push({ index: i, action: weekAction, week_label: week.week_label, highlight_id: highlightId, players: playerResults });
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {});
      results.push({ index: i, action: 'error', week_label: week.week_label || null, error: err.message });
    } finally {
      client.release();
    }
  }

  const allPlayerResults = results.flatMap(r => r.players || []);
  const summary = {
    total:           results.length,
    weeks_created:   results.filter(r => r.action === 'created').length,
    weeks_updated:   results.filter(r => r.action === 'updated').length,
    errors:          results.filter(r => r.action === 'error').length,
    players_created: allPlayerResults.filter(p => p.player_action === 'player_created').length,
    teams_created:   allPlayerResults.filter(p => p.warning?.includes('Time') && p.warning?.includes('criado')).length,
  };
  res.json({ success: true, summary, results });
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM leagues WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'League not found' });
    deleteImage(rows[0].image_path);
    await pool.query('DELETE FROM leagues WHERE id = $1', [req.params.id]);
    res.json({ message: 'League deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
