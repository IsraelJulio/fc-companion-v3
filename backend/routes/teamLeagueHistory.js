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

const JOIN = `
  SELECT tlh.*,
         l.name AS league_name,
         l.image_path AS league_image,
         l.season AS league_default_season
  FROM team_league_history tlh
  JOIN leagues l ON l.id = tlh.league_id
`;

// GET all leagues for a team
router.get('/', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${JOIN} WHERE tlh.team_id = $1 ORDER BY tlh.season DESC NULLS LAST, tlh.created_at ASC`,
      [req.params.id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST add team to a league/season
router.post('/', async (req, res) => {
  try {
    const { id: team_id } = req.params;
    const { league_id, season, placement, champion = false } = req.body;

    if (!league_id) return res.status(400).json({ error: 'league_id é obrigatório.' });

    const validErr = validate({ placement });
    if (validErr) return res.status(400).json({ error: validErr });

    const isChampion = champion === true || champion === 'true';
    let warning = null;
    if (isChampion) {
      const { rows: existing } = await pool.query(
        `SELECT t.name FROM team_league_history tlh
         JOIN teams t ON t.id = tlh.team_id
         WHERE tlh.league_id = $1 AND tlh.season IS NOT DISTINCT FROM $2
           AND tlh.champion = TRUE AND tlh.team_id != $3`,
        [parseInt(league_id), season?.trim() || null, parseInt(team_id)]
      );
      if (existing.length) warning = `Atenção: ${existing[0].name} já é campeão nessa liga/temporada.`;
    }

    const { rows } = await pool.query(
      `INSERT INTO team_league_history (team_id, league_id, season, placement, champion)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        parseInt(team_id),
        parseInt(league_id),
        season?.trim() || null,
        placement ? parseInt(placement) : null,
        isChampion,
      ]
    );

    const { rows: full } = await pool.query(`${JOIN} WHERE tlh.id = $1`, [rows[0].id]);
    res.status(201).json({ ...full[0], warning });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este time já possui um registro para essa liga/temporada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT update by history record id
router.put('/:historyId', async (req, res) => {
  try {
    const { historyId } = req.params;
    const { season, placement, champion } = req.body;

    const { rows: current } = await pool.query(
      'SELECT * FROM team_league_history WHERE id = $1 AND team_id = $2',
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
        `SELECT t.name FROM team_league_history tlh
         JOIN teams t ON t.id = tlh.team_id
         WHERE tlh.league_id = $1 AND tlh.season IS NOT DISTINCT FROM $2
           AND tlh.champion = TRUE AND tlh.id != $3`,
        [row.league_id, newSeason, parseInt(historyId)]
      );
      if (existing.length) warning = `Atenção: ${existing[0].name} já é campeão nessa liga/temporada.`;
    }

    await pool.query(
      `UPDATE team_league_history SET season=$1, placement=$2, champion=$3 WHERE id=$4`,
      [
        newSeason,
        placement !== undefined ? (placement ? parseInt(placement) : null) : row.placement,
        newChampion,
        parseInt(historyId),
      ]
    );

    const { rows: full } = await pool.query(`${JOIN} WHERE tlh.id = $1`, [parseInt(historyId)]);
    res.json({ ...full[0], warning });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Este time já possui um registro para essa liga/temporada.' });
    }
    res.status(500).json({ error: err.message });
  }
});

// DELETE by history record id
router.delete('/:historyId', async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM team_league_history WHERE id = $1 AND team_id = $2',
      [parseInt(req.params.historyId), parseInt(req.params.id)]
    );
    if (!rowCount) return res.status(404).json({ error: 'Registro não encontrado.' });
    res.json({ message: 'Registro removido.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
