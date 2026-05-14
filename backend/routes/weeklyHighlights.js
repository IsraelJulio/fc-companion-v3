const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// ── League Highlights ─────────────────────────────────────────────────────────

// GET /api/leagues/:leagueId/highlights
router.get('/leagues/:leagueId/highlights', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT wh.*,
             COUNT(whp.id)::int AS player_count,
             COALESCE(
               json_agg(
                 json_build_object('player_image', p.image_path, 'player_name', p.name)
                 ORDER BY whp.position_in_list
               ) FILTER (WHERE whp.id IS NOT NULL),
               '[]'::json
             ) AS players
      FROM weekly_highlights wh
      LEFT JOIN weekly_highlight_players whp ON whp.highlight_id = wh.id
      LEFT JOIN players p ON p.id = whp.player_id
      WHERE wh.league_id = $1
      GROUP BY wh.id
      ORDER BY wh.created_at DESC
    `, [req.params.leagueId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/leagues/:leagueId/highlights/:highlightId
router.get('/leagues/:leagueId/highlights/:highlightId', async (req, res) => {
  try {
    const { leagueId, highlightId } = req.params;
    const { rows: hlRows } = await pool.query(`
      SELECT wh.*, l.name AS league_name, l.image_path AS league_image
      FROM weekly_highlights wh
      JOIN leagues l ON l.id = wh.league_id
      WHERE wh.id = $1 AND wh.league_id = $2
    `, [highlightId, leagueId]);
    if (!hlRows.length) return res.status(404).json({ error: 'Highlight not found' });

    const { rows: players } = await pool.query(`
      SELECT whp.position_in_list, whp.note, whp.player_id,
             p.name AS player_name, p.image_path AS player_image,
             p.goals AS player_goals, p.assists AS player_assists,
             t.id AS team_id, t.name AS team_name, t.image_path AS team_image
      FROM weekly_highlight_players whp
      JOIN players p ON p.id = whp.player_id
      LEFT JOIN teams t ON t.id = p.team_id
      WHERE whp.highlight_id = $1
      ORDER BY whp.position_in_list ASC
    `, [highlightId]);

    res.json({ highlight: hlRows[0], players });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/leagues/:leagueId/highlights
router.post('/leagues/:leagueId/highlights', async (req, res) => {
  try {
    const { leagueId } = req.params;
    const { week_label, week_start, week_end } = req.body;
    if (!week_label?.trim()) return res.status(400).json({ error: 'week_label é obrigatório' });

    const { rows: lg } = await pool.query('SELECT id FROM leagues WHERE id = $1', [leagueId]);
    if (!lg.length) return res.status(404).json({ error: 'Liga não encontrada' });

    const { rows } = await pool.query(`
      INSERT INTO weekly_highlights (league_id, week_label, week_start, week_end)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [leagueId, week_label.trim(), week_start || null, week_end || null]);
    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/leagues/:leagueId/highlights/:highlightId
router.put('/leagues/:leagueId/highlights/:highlightId', async (req, res) => {
  try {
    const { leagueId, highlightId } = req.params;
    const { week_label, week_start, week_end } = req.body;

    const { rows: current } = await pool.query(
      'SELECT * FROM weekly_highlights WHERE id = $1 AND league_id = $2',
      [highlightId, leagueId]
    );
    if (!current.length) return res.status(404).json({ error: 'Highlight not found' });

    const { rows } = await pool.query(`
      UPDATE weekly_highlights
      SET week_label = $1, week_start = $2, week_end = $3
      WHERE id = $4 RETURNING *
    `, [
      week_label?.trim() || current[0].week_label,
      week_start !== undefined ? (week_start || null) : current[0].week_start,
      week_end !== undefined ? (week_end || null) : current[0].week_end,
      highlightId,
    ]);
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/leagues/:leagueId/highlights/:highlightId
router.delete('/leagues/:leagueId/highlights/:highlightId', async (req, res) => {
  try {
    const { leagueId, highlightId } = req.params;
    const { rows } = await pool.query(
      'SELECT id FROM weekly_highlights WHERE id = $1 AND league_id = $2',
      [highlightId, leagueId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Highlight not found' });
    await pool.query('DELETE FROM weekly_highlights WHERE id = $1', [highlightId]);
    res.json({ message: 'Highlight deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Highlight Players ─────────────────────────────────────────────────────────

// GET /api/highlights/:highlightId/players
router.get('/highlights/:highlightId/players', async (req, res) => {
  try {
    const { highlightId } = req.params;
    const { rows: hlRows } = await pool.query(`
      SELECT wh.*, l.name AS league_name, l.image_path AS league_image
      FROM weekly_highlights wh
      JOIN leagues l ON l.id = wh.league_id
      WHERE wh.id = $1
    `, [highlightId]);
    if (!hlRows.length) return res.status(404).json({ error: 'Highlight not found' });

    const { rows: players } = await pool.query(`
      SELECT whp.position_in_list, whp.note, whp.player_id,
             p.name AS player_name, p.image_path AS player_image,
             p.goals AS player_goals, p.assists AS player_assists,
             t.id AS team_id, t.name AS team_name, t.image_path AS team_image
      FROM weekly_highlight_players whp
      JOIN players p ON p.id = whp.player_id
      LEFT JOIN teams t ON t.id = p.team_id
      WHERE whp.highlight_id = $1
      ORDER BY whp.position_in_list ASC
    `, [highlightId]);

    res.json({ highlight: hlRows[0], players });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/highlights/:highlightId/players
router.post('/highlights/:highlightId/players', async (req, res) => {
  try {
    const { highlightId } = req.params;
    const { player_id, position_in_list, note } = req.body;
    const pos = parseInt(position_in_list);

    const { rows: hl } = await pool.query('SELECT id FROM weekly_highlights WHERE id = $1', [highlightId]);
    if (!hl.length) return res.status(404).json({ error: 'Highlight not found' });

    if (!pos || pos < 1 || pos > 10) {
      return res.status(400).json({ error: 'position_in_list deve ser entre 1 e 10' });
    }

    const { rows: countRes } = await pool.query(
      'SELECT COUNT(*)::int AS total FROM weekly_highlight_players WHERE highlight_id = $1',
      [highlightId]
    );
    if (countRes[0].total >= 10) {
      return res.status(400).json({ error: 'Limite de 10 jogadores por lista atingido' });
    }

    const { rows: dupPlayer } = await pool.query(
      'SELECT id FROM weekly_highlight_players WHERE highlight_id = $1 AND player_id = $2',
      [highlightId, player_id]
    );
    if (dupPlayer.length) return res.status(409).json({ error: 'Jogador já está na lista' });

    const { rows: dupPos } = await pool.query(`
      SELECT whp.position_in_list, p.name AS player_name
      FROM weekly_highlight_players whp
      JOIN players p ON p.id = whp.player_id
      WHERE whp.highlight_id = $1 AND whp.position_in_list = $2
    `, [highlightId, pos]);
    if (dupPos.length) {
      return res.status(409).json({ error: `Posição ${pos} já ocupada por ${dupPos[0].player_name}` });
    }

    const { rows } = await pool.query(`
      INSERT INTO weekly_highlight_players (highlight_id, player_id, position_in_list, note)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [highlightId, player_id, pos, note || null]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      if (err.constraint?.includes('player_id')) return res.status(409).json({ error: 'Jogador já está na lista' });
      return res.status(409).json({ error: 'Posição já ocupada' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/highlights/:highlightId/players/:playerId
router.put('/highlights/:highlightId/players/:playerId', async (req, res) => {
  try {
    const { highlightId, playerId } = req.params;
    const { position_in_list, note } = req.body;

    const { rows: current } = await pool.query(
      'SELECT * FROM weekly_highlight_players WHERE highlight_id = $1 AND player_id = $2',
      [highlightId, playerId]
    );
    if (!current.length) return res.status(404).json({ error: 'Jogador não está nesta lista' });

    const newPos = position_in_list != null ? parseInt(position_in_list) : current[0].position_in_list;
    if (newPos < 1 || newPos > 10) {
      return res.status(400).json({ error: 'position_in_list deve ser entre 1 e 10' });
    }

    if (newPos !== current[0].position_in_list) {
      const { rows: dupPos } = await pool.query(`
        SELECT whp.position_in_list, p.name AS player_name
        FROM weekly_highlight_players whp
        JOIN players p ON p.id = whp.player_id
        WHERE whp.highlight_id = $1 AND whp.position_in_list = $2 AND whp.player_id <> $3
      `, [highlightId, newPos, playerId]);
      if (dupPos.length) {
        return res.status(409).json({ error: `Posição ${newPos} já ocupada por ${dupPos[0].player_name}` });
      }
    }

    const { rows } = await pool.query(`
      UPDATE weekly_highlight_players
      SET position_in_list = $1, note = $2
      WHERE highlight_id = $3 AND player_id = $4 RETURNING *
    `, [
      newPos,
      note !== undefined ? (note || null) : current[0].note,
      highlightId,
      playerId,
    ]);
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Posição já ocupada' });
    res.status(500).json({ error: err.message });
  }
});

// POST /api/highlights/:highlightId/swap-positions
router.post('/highlights/:highlightId/swap-positions', async (req, res) => {
  try {
    const { highlightId } = req.params;
    const { player_id_a, player_id_b } = req.body;

    const { rows } = await pool.query(`
      SELECT player_id, position_in_list
      FROM weekly_highlight_players
      WHERE highlight_id = $1 AND player_id = ANY($2::int[])
    `, [highlightId, [player_id_a, player_id_b]]);

    if (rows.length !== 2) return res.status(404).json({ error: 'Jogadores não encontrados nesta lista' });

    const a = rows.find(r => r.player_id == player_id_a);
    const b = rows.find(r => r.player_id == player_id_b);

    // Single UPDATE swaps both atomically — PostgreSQL defers UNIQUE check to statement end
    await pool.query(`
      UPDATE weekly_highlight_players
      SET position_in_list = CASE
        WHEN player_id = $1 THEN $2
        WHEN player_id = $3 THEN $4
      END
      WHERE highlight_id = $5 AND player_id IN ($1, $3)
    `, [player_id_a, b.position_in_list, player_id_b, a.position_in_list, highlightId]);

    res.json({ message: 'Posições trocadas' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/highlights/:highlightId/players/:playerId
router.delete('/highlights/:highlightId/players/:playerId', async (req, res) => {
  try {
    const { highlightId, playerId } = req.params;
    const { rows } = await pool.query(
      'DELETE FROM weekly_highlight_players WHERE highlight_id = $1 AND player_id = $2 RETURNING id',
      [highlightId, playerId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Jogador não está nesta lista' });
    res.json({ message: 'Jogador removido' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Player Highlight History ──────────────────────────────────────────────────

// GET /api/players/:playerId/weekly-highlights
router.get('/players/:playerId/weekly-highlights', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT whp.position_in_list, whp.note,
             wh.id AS highlight_id, wh.week_label, wh.week_start, wh.week_end,
             l.id AS league_id, l.name AS league_name, l.image_path AS league_image
      FROM weekly_highlight_players whp
      JOIN weekly_highlights wh ON wh.id = whp.highlight_id
      JOIN leagues l ON l.id = wh.league_id
      WHERE whp.player_id = $1
      ORDER BY wh.created_at DESC
    `, [req.params.playerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
