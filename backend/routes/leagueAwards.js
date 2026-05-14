const express = require('express');
const router = express.Router();
const { pool } = require('../db');

const VALID_CATEGORIES = ['top_scorers', 'top_assists', 'top_goalkeepers'];

async function fetchSeasonDetail(leagueId, season) {
  const { rows: lg } = await pool.query(
    'SELECT id, name, image_path FROM leagues WHERE id = $1',
    [leagueId]
  );
  if (!lg.length) return null;

  const result = {
    league_id: parseInt(leagueId),
    league_name: lg[0].name,
    season,
    top_scorers: null,
    top_assists: null,
    top_goalkeepers: null,
  };

  const { rows: cats } = await pool.query(
    'SELECT id, category FROM league_award_categories WHERE league_id = $1 AND season = $2',
    [leagueId, season]
  );

  for (const cat of cats) {
    const { rows: entries } = await pool.query(`
      SELECT lae.position_in_ranking AS position, lae.stat_value, lae.player_id,
             p.name AS player_name, p.image_path AS player_image,
             t.id AS team_id, t.name AS team_name, t.image_path AS team_image
      FROM league_award_entries lae
      JOIN players p ON p.id = lae.player_id
      LEFT JOIN teams t ON t.id = p.team_id
      WHERE lae.award_category_id = $1
      ORDER BY lae.position_in_ranking ASC
    `, [cat.id]);
    result[cat.category] = { category_id: cat.id, entries };
  }

  return result;
}

// GET /api/leagues/:id/awards
// Without ?season → returns list of seasons
// With ?season=X   → returns season detail
router.get('/leagues/:id/awards', async (req, res) => {
  try {
    const { id } = req.params;
    const { season } = req.query;

    if (season) {
      const data = await fetchSeasonDetail(id, season);
      if (!data) return res.status(404).json({ error: 'Liga não encontrada' });
      return res.json(data);
    }

    // List seasons
    const { rows } = await pool.query(`
      SELECT
        lac.season,
        bool_or(lac.category = 'top_scorers')     AS has_top_scorers,
        bool_or(lac.category = 'top_assists')      AS has_top_assists,
        bool_or(lac.category = 'top_goalkeepers')  AS has_top_goalkeepers
      FROM league_award_categories lac
      WHERE lac.league_id = $1
      GROUP BY lac.season
      ORDER BY lac.season DESC
    `, [id]);

    const result = [];
    for (const row of rows) {
      const enriched = { ...row };

      if (row.has_top_scorers) {
        const { rows: ts } = await pool.query(`
          SELECT p.name AS top_scorer_name, p.image_path AS top_scorer_image
          FROM league_award_entries lae
          JOIN league_award_categories lac ON lac.id = lae.award_category_id
          JOIN players p ON p.id = lae.player_id
          WHERE lac.league_id = $1 AND lac.season = $2 AND lac.category = 'top_scorers'
            AND lae.position_in_ranking = 1
        `, [id, row.season]);
        enriched.top_scorer_name = ts[0]?.top_scorer_name || null;
        enriched.top_scorer_image = ts[0]?.top_scorer_image || null;
      }

      if (row.has_top_assists) {
        const { rows: ta } = await pool.query(`
          SELECT p.name AS top_assist_name, p.image_path AS top_assist_image
          FROM league_award_entries lae
          JOIN league_award_categories lac ON lac.id = lae.award_category_id
          JOIN players p ON p.id = lae.player_id
          WHERE lac.league_id = $1 AND lac.season = $2 AND lac.category = 'top_assists'
            AND lae.position_in_ranking = 1
        `, [id, row.season]);
        enriched.top_assist_name = ta[0]?.top_assist_name || null;
        enriched.top_assist_image = ta[0]?.top_assist_image || null;
      }

      result.push(enriched);
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/leagues/:id/awards
// Body: { season, category } → creates category (upsert) and returns it
router.post('/leagues/:id/awards', async (req, res) => {
  try {
    const { id } = req.params;
    const { season, category } = req.body;

    if (!season?.trim()) return res.status(400).json({ error: 'season é obrigatório' });
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: 'category inválida. Use: top_scorers, top_assists, top_goalkeepers' });
    }

    const { rows: lg } = await pool.query('SELECT id FROM leagues WHERE id = $1', [id]);
    if (!lg.length) return res.status(404).json({ error: 'Liga não encontrada' });

    const { rows } = await pool.query(`
      INSERT INTO league_award_categories (league_id, season, category)
      VALUES ($1, $2, $3)
      ON CONFLICT (league_id, season, category) DO UPDATE SET season = EXCLUDED.season
      RETURNING *
    `, [id, season.trim(), category]);

    res.status(201).json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/leagues/:id/award-seasons
// Body: { season } → deletes all categories (and entries) for that season
router.delete('/leagues/:id/award-seasons', async (req, res) => {
  try {
    const { id } = req.params;
    const { season } = req.body;
    if (!season) return res.status(400).json({ error: 'season é obrigatório' });

    await pool.query(
      'DELETE FROM league_award_categories WHERE league_id = $1 AND season = $2',
      [id, season]
    );
    res.json({ message: 'Temporada de prêmios excluída' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/award-categories/:categoryId
// Deletes category and all its entries
router.delete('/award-categories/:categoryId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'DELETE FROM league_award_categories WHERE id = $1 RETURNING id',
      [req.params.categoryId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Categoria não encontrada' });
    res.json({ message: 'Categoria excluída' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/award-categories/:categoryId/entries
// Body: { player_id, position_in_ranking, stat_value }
router.post('/award-categories/:categoryId/entries', async (req, res) => {
  try {
    const { categoryId } = req.params;
    const { player_id, position_in_ranking, stat_value } = req.body;

    const pos = parseInt(position_in_ranking);
    const stat = parseInt(stat_value ?? 0);

    if (!player_id) return res.status(400).json({ error: 'player_id é obrigatório' });
    if (!pos || pos < 1 || pos > 5) return res.status(400).json({ error: 'position_in_ranking deve ser entre 1 e 5' });
    if (isNaN(stat) || stat < 0) return res.status(400).json({ error: 'stat_value não pode ser negativo' });

    const { rows: catRows } = await pool.query(
      'SELECT id FROM league_award_categories WHERE id = $1',
      [categoryId]
    );
    if (!catRows.length) return res.status(404).json({ error: 'Categoria não encontrada' });

    const { rows: countRes } = await pool.query(
      'SELECT COUNT(*)::int AS total FROM league_award_entries WHERE award_category_id = $1',
      [categoryId]
    );
    if (countRes[0].total >= 5) {
      return res.status(400).json({ error: 'Limite de 5 jogadores por categoria atingido' });
    }

    const { rows: dupPlayer } = await pool.query(
      'SELECT id FROM league_award_entries WHERE award_category_id = $1 AND player_id = $2',
      [categoryId, player_id]
    );
    if (dupPlayer.length) return res.status(409).json({ error: 'Jogador já está nesta categoria' });

    const { rows: dupPos } = await pool.query(`
      SELECT lae.position_in_ranking, p.name AS player_name
      FROM league_award_entries lae
      JOIN players p ON p.id = lae.player_id
      WHERE lae.award_category_id = $1 AND lae.position_in_ranking = $2
    `, [categoryId, pos]);
    if (dupPos.length) {
      return res.status(409).json({ error: `Posição ${pos} já ocupada por ${dupPos[0].player_name}` });
    }

    const { rows } = await pool.query(`
      INSERT INTO league_award_entries (award_category_id, player_id, position_in_ranking, stat_value)
      VALUES ($1, $2, $3, $4) RETURNING *
    `, [categoryId, player_id, pos, stat]);
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      if (err.constraint?.includes('player_id')) return res.status(409).json({ error: 'Jogador já está nesta categoria' });
      return res.status(409).json({ error: 'Posição já ocupada' });
    }
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/award-categories/:categoryId/entries/:playerId
// Body: { position_in_ranking?, stat_value? }
router.put('/award-categories/:categoryId/entries/:playerId', async (req, res) => {
  try {
    const { categoryId, playerId } = req.params;
    const { position_in_ranking, stat_value } = req.body;

    const { rows: current } = await pool.query(
      'SELECT * FROM league_award_entries WHERE award_category_id = $1 AND player_id = $2',
      [categoryId, playerId]
    );
    if (!current.length) return res.status(404).json({ error: 'Jogador não está nesta categoria' });

    const newPos = position_in_ranking != null ? parseInt(position_in_ranking) : current[0].position_in_ranking;
    const newStat = stat_value != null ? parseInt(stat_value) : current[0].stat_value;

    if (newPos < 1 || newPos > 5) return res.status(400).json({ error: 'position_in_ranking deve ser entre 1 e 5' });
    if (isNaN(newStat) || newStat < 0) return res.status(400).json({ error: 'stat_value não pode ser negativo' });

    if (newPos !== current[0].position_in_ranking) {
      const { rows: dupPos } = await pool.query(`
        SELECT lae.position_in_ranking, p.name AS player_name
        FROM league_award_entries lae
        JOIN players p ON p.id = lae.player_id
        WHERE lae.award_category_id = $1 AND lae.position_in_ranking = $2 AND lae.player_id <> $3
      `, [categoryId, newPos, playerId]);
      if (dupPos.length) {
        return res.status(409).json({ error: `Posição ${newPos} já ocupada por ${dupPos[0].player_name}` });
      }
    }

    const { rows } = await pool.query(`
      UPDATE league_award_entries
      SET position_in_ranking = $1, stat_value = $2
      WHERE award_category_id = $3 AND player_id = $4 RETURNING *
    `, [newPos, newStat, categoryId, playerId]);
    res.json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Posição já ocupada' });
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/award-categories/:categoryId/entries/:playerId
router.delete('/award-categories/:categoryId/entries/:playerId', async (req, res) => {
  try {
    const { categoryId, playerId } = req.params;
    const { rows } = await pool.query(
      'DELETE FROM league_award_entries WHERE award_category_id = $1 AND player_id = $2 RETURNING id',
      [categoryId, playerId]
    );
    if (!rows.length) return res.status(404).json({ error: 'Jogador não está nesta categoria' });
    res.json({ message: 'Jogador removido do ranking' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/players/:playerId/awards — all award entries for a player
router.get('/players/:playerId/awards', async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT lae.position_in_ranking AS position, lae.stat_value,
             lac.category, lac.season,
             l.id AS league_id, l.name AS league_name, l.image_path AS league_image
      FROM league_award_entries lae
      JOIN league_award_categories lac ON lac.id = lae.award_category_id
      JOIN leagues l ON l.id = lac.league_id
      WHERE lae.player_id = $1
      ORDER BY lac.season DESC NULLS LAST, lac.category ASC
    `, [req.params.playerId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
