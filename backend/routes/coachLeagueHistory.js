const express = require('express');
const router = express.Router({ mergeParams: true });
const { pool } = require('../db');

function validate({ placement }) {
  if (placement !== undefined && placement !== '' && placement !== null) {
    const p = parseInt(placement);
    if (isNaN(p) || p < 1) return 'Colocação deve ser um inteiro positivo.';
  }
  return null;
}

const HISTORY_JOIN = `
  SELECT clh.*,
         l.name AS league_name,
         l.image_path AS league_image,
         t.name AS team_name,
         t.image_path AS team_image
  FROM coach_league_history clh
  JOIN leagues l ON l.id = clh.league_id
  LEFT JOIN teams t ON t.id = clh.team_id
`;

// GET all history for a coach
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${HISTORY_JOIN} WHERE clh.coach_id = $1 ORDER BY clh.season DESC NULLS LAST, clh.created_at ASC`,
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
    const { id: coach_id } = req.params;
    const { league_id, team_id, season, placement, champion = false } = req.body;

    if (!league_id) return res.status(400).json({ error: 'league_id é obrigatório.' });

    const validErr = validate({ placement });
    if (validErr) return res.status(400).json({ error: validErr });

    const isChampion = champion === true || champion === 'true';
    let warning = null;
    if (isChampion) {
      const { rows: existing } = await pool.query(
        `SELECT c.name FROM coach_league_history clh
         JOIN coaches c ON c.id = clh.coach_id
         WHERE clh.league_id = $1 AND clh.season IS NOT DISTINCT FROM $2
           AND clh.champion = TRUE AND clh.coach_id != $3`,
        [parseInt(league_id), season?.trim() || null, parseInt(coach_id)]
      );
      if (existing.length) warning = `Atenção: ${existing[0].name} já é campeão nessa liga/temporada.`;
    }

    const { rows } = await pool.query(
      `INSERT INTO coach_league_history (coach_id, league_id, team_id, season, placement, champion)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        parseInt(coach_id),
        parseInt(league_id),
        team_id ? parseInt(team_id) : null,
        season?.trim() || null,
        placement ? parseInt(placement) : null,
        isChampion,
      ]
    );

    const { rows: full } = await pool.query(`${HISTORY_JOIN} WHERE clh.id = $1`, [rows[0].id]);
    res.status(201).json({ ...full[0], warning });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este técnico já possui um registro para essa liga/temporada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT update by history record id
router.put('/:historyId', async (req, res) => {
  try {
    const { historyId } = req.params;
    const { placement, champion, team_id, season } = req.body;

    const { rows: current } = await pool.query(
      'SELECT * FROM coach_league_history WHERE id = $1 AND coach_id = $2',
      [parseInt(historyId), parseInt(req.params.id)]
    );
    if (!current.length) return res.status(404).json({ error: 'Registro não encontrado.' });

    const validErr = validate({ placement });
    if (validErr) return res.status(400).json({ error: validErr });

    const row = current[0];
    const newChampion = champion !== undefined ? (champion === true || champion === 'true') : row.champion;
    const newSeason = season !== undefined ? (season?.trim() || null) : row.season;

    let warning = null;
    if (newChampion) {
      const { rows: existing } = await pool.query(
        `SELECT c.name FROM coach_league_history clh
         JOIN coaches c ON c.id = clh.coach_id
         WHERE clh.league_id = $1 AND clh.season IS NOT DISTINCT FROM $2
           AND clh.champion = TRUE AND clh.id != $3`,
        [row.league_id, newSeason, parseInt(historyId)]
      );
      if (existing.length) warning = `Atenção: ${existing[0].name} já é campeão nessa liga/temporada.`;
    }

    await pool.query(
      `UPDATE coach_league_history SET season=$1, placement=$2, champion=$3, team_id=$4 WHERE id=$5`,
      [
        newSeason,
        placement !== undefined ? (placement ? parseInt(placement) : null) : row.placement,
        newChampion,
        team_id !== undefined ? (team_id ? parseInt(team_id) : null) : row.team_id,
        parseInt(historyId),
      ]
    );

    const { rows: full } = await pool.query(`${HISTORY_JOIN} WHERE clh.id = $1`, [parseInt(historyId)]);
    res.json({ ...full[0], warning });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este técnico já possui um registro para essa liga/temporada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE by history record id
router.delete('/:historyId', async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM coach_league_history WHERE id = $1 AND coach_id = $2',
      [parseInt(req.params.historyId), parseInt(req.params.id)]
    );
    if (!rowCount) return res.status(404).json({ error: 'Registro não encontrado.' });
    res.json({ message: 'Registro removido.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
