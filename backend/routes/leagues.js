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
