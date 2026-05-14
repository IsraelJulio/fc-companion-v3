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
    cb(null, `player-${Date.now()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const okExt = /jpeg|jpg|png|gif|webp|svg/.test(path.extname(file.originalname).toLowerCase());
    const okMime = /jpeg|jpg|png|gif|webp|svg\+xml/.test(file.mimetype);
    cb(null, okExt && okMime);
  },
});

function deleteImage(filename) {
  if (!filename) return;
  const p = path.join(uploadsDir, filename);
  if (fs.existsSync(p)) fs.unlinkSync(p);
}

const BASE_JOIN = `
  SELECT p.*,
         t.name AS team_name, t.image_path AS team_image,
         (SELECT COUNT(*)::int FROM weekly_highlight_players whp WHERE whp.player_id = p.id) AS highlight_count,
         (SELECT COUNT(*)::int FROM league_award_entries lae WHERE lae.player_id = p.id) AS award_count,
         COALESCE(
           json_agg(
             json_build_object(
               'id', plh.id,
               'league_id', plh.league_id,
               'league_name', hl.name,
               'league_image', hl.image_path,
               'team_id', plh.team_id,
               'team_name', ht.name,
               'team_image', ht.image_path,
               'season', plh.season,
               'goals', plh.goals,
               'assists', plh.assists,
               'placement', plh.placement,
               'champion', plh.champion
             ) ORDER BY plh.season DESC NULLS LAST, plh.created_at ASC
           ) FILTER (WHERE plh.id IS NOT NULL),
           '[]'::json
         ) AS history
  FROM players p
  LEFT JOIN teams t ON t.id = p.team_id
  LEFT JOIN player_league_history plh ON plh.player_id = p.id
  LEFT JOIN leagues hl ON hl.id = plh.league_id
  LEFT JOIN teams ht ON ht.id = plh.team_id
`;

const GROUP_BY = `GROUP BY p.id, t.name, t.image_path`;

// GET /team/:teamId — must come before /:id
router.get('/team/:teamId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${BASE_JOIN} WHERE p.team_id = $1 ${GROUP_BY} ORDER BY p.created_at DESC`,
      [req.params.teamId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(`${BASE_JOIN} ${GROUP_BY} ORDER BY p.created_at DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET by id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${BASE_JOIN} WHERE p.id = $1 ${GROUP_BY}`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Player not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, team_id } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    const image_path = req.file ? req.file.filename : null;
    const { rows } = await pool.query(
      'INSERT INTO players (name, image_path, team_id) VALUES ($1, $2, $3) RETURNING id',
      [name.trim(), image_path, team_id ? parseInt(team_id) : null]
    );
    const { rows: full } = await pool.query(
      `${BASE_JOIN} WHERE p.id = $1 ${GROUP_BY}`,
      [rows[0].id]
    );
    res.status(201).json(full[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: current } = await pool.query('SELECT * FROM players WHERE id = $1', [id]);
    if (!current.length) return res.status(404).json({ error: 'Player not found' });

    const { name, team_id } = req.body;
    let image_path = current[0].image_path;
    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    await pool.query(
      'UPDATE players SET name=$1, image_path=$2, team_id=$3 WHERE id=$4',
      [
        name?.trim() || current[0].name,
        image_path,
        team_id !== undefined ? (team_id ? parseInt(team_id) : null) : current[0].team_id,
        id,
      ]
    );
    const { rows: full } = await pool.query(
      `${BASE_JOIN} WHERE p.id = $1 ${GROUP_BY}`,
      [id]
    );
    res.json(full[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM players WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Player not found' });
    deleteImage(rows[0].image_path);
    await pool.query('DELETE FROM players WHERE id = $1', [req.params.id]);
    res.json({ message: 'Player deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
