const express = require('express');
const router = express.Router({ mergeParams: true });
const { pool } = require('../db');

function validateEntry({ goals, assists, placement }) {
  if (goals !== undefined && (isNaN(parseInt(goals)) || parseInt(goals) < 0)) {
    return 'Gols não podem ser negativos.';
  }
  if (assists !== undefined && (isNaN(parseInt(assists)) || parseInt(assists) < 0)) {
    return 'Assistências não podem ser negativas.';
  }
  if (placement !== undefined && placement !== '' && placement !== null) {
    const p = parseInt(placement);
    if (isNaN(p) || p < 1) return 'Colocação deve ser um inteiro positivo.';
  }
  return null;
}

const HISTORY_JOIN = `
  SELECT plh.*,
         l.name AS league_name,
         l.image_path AS league_image,
         l.season AS league_default_season,
         t.name AS team_name,
         t.image_path AS team_image
  FROM player_league_history plh
  JOIN leagues l ON l.id = plh.league_id
  LEFT JOIN teams t ON t.id = plh.team_id
`;

// GET all history for a player
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${HISTORY_JOIN} WHERE plh.player_id = $1 ORDER BY plh.season DESC NULLS LAST, plh.created_at ASC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add league entry
router.post('/', async (req, res) => {
  try {
    const { id: player_id } = req.params;
    const { league_id, team_id, season, goals = 0, assists = 0, placement, champion = false } = req.body;

    if (!league_id) return res.status(400).json({ error: 'league_id é obrigatório.' });

    const validErr = validateEntry({ goals, assists, placement });
    if (validErr) return res.status(400).json({ error: validErr });

    const { rows } = await pool.query(
      `INSERT INTO player_league_history (player_id, league_id, team_id, season, goals, assists, placement, champion)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        parseInt(player_id),
        parseInt(league_id),
        team_id ? parseInt(team_id) : null,
        season?.trim() || null,
        parseInt(goals) || 0,
        parseInt(assists) || 0,
        placement ? parseInt(placement) : null,
        champion === true || champion === 'true',
      ]
    );

    const { rows: full } = await pool.query(`${HISTORY_JOIN} WHERE plh.id = $1`, [rows[0].id]);
    const { rows: totals } = await pool.query(
      'SELECT id, name, goals, assists FROM players WHERE id = $1',
      [parseInt(player_id)]
    );
    res.status(201).json({ history_entry: full[0], player_totals: totals[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este jogador já possui um registro para essa liga/temporada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT update by history record id
router.put('/:historyId', async (req, res) => {
  try {
    const { historyId } = req.params;
    const { goals, assists, placement, champion, team_id, season } = req.body;

    const { rows: current } = await pool.query(
      'SELECT * FROM player_league_history WHERE id = $1 AND player_id = $2',
      [parseInt(historyId), parseInt(req.params.id)]
    );
    if (!current.length) return res.status(404).json({ error: 'Registro não encontrado.' });

    const validErr = validateEntry({ goals, assists, placement });
    if (validErr) return res.status(400).json({ error: validErr });

    const row = current[0];
    await pool.query(
      `UPDATE player_league_history
       SET goals=$1, assists=$2, placement=$3, champion=$4, team_id=$5, season=$6
       WHERE id=$7`,
      [
        goals !== undefined ? parseInt(goals) || 0 : row.goals,
        assists !== undefined ? parseInt(assists) || 0 : row.assists,
        placement !== undefined ? (placement ? parseInt(placement) : null) : row.placement,
        champion !== undefined ? (champion === true || champion === 'true') : row.champion,
        team_id !== undefined ? (team_id ? parseInt(team_id) : null) : row.team_id,
        season !== undefined ? (season?.trim() || null) : row.season,
        parseInt(historyId),
      ]
    );

    const { rows: full } = await pool.query(`${HISTORY_JOIN} WHERE plh.id = $1`, [parseInt(historyId)]);
    const { rows: totals } = await pool.query(
      'SELECT id, name, goals, assists FROM players WHERE id = $1',
      [parseInt(req.params.id)]
    );
    res.json({ history_entry: full[0], player_totals: totals[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este jogador já possui um registro para essa liga/temporada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE by history record id
router.delete('/:historyId', async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM player_league_history WHERE id = $1 AND player_id = $2',
      [parseInt(req.params.historyId), parseInt(req.params.id)]
    );
    if (!rowCount) return res.status(404).json({ error: 'Registro não encontrado.' });
    const { rows: totals } = await pool.query(
      'SELECT id, name, goals, assists FROM players WHERE id = $1',
      [parseInt(req.params.id)]
    );
    res.json({ message: 'Registro removido.', player_totals: totals[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
