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
    cb(null, `team-${Date.now()}${ext}`);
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

const JOIN = `
  SELECT t.*, l.name AS league_name, l.image_path AS league_image,
         (SELECT COUNT(*)::int FROM players WHERE team_id = t.id) AS player_count
  FROM teams t
  LEFT JOIN leagues l ON l.id = t.league_id
`;

// GET /league/:leagueId — must come before /:id
router.get('/league/:leagueId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${JOIN} WHERE t.league_id = $1 ORDER BY t.created_at DESC`,
      [req.params.leagueId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(`${JOIN} ORDER BY t.created_at DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET by id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`${JOIN} WHERE t.id = $1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Team not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, city, founded_year, league_id } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    const image_path = req.file ? req.file.filename : null;
    const { rows } = await pool.query(
      'INSERT INTO teams (name, image_path, city, founded_year, league_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [name.trim(), image_path, city?.trim() || null, founded_year ? parseInt(founded_year) : null, league_id ? parseInt(league_id) : null]
    );
    const { rows: full } = await pool.query(`${JOIN} WHERE t.id = $1`, [rows[0].id]);
    res.status(201).json(full[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: current } = await pool.query('SELECT * FROM teams WHERE id = $1', [id]);
    if (!current.length) return res.status(404).json({ error: 'Team not found' });

    const { name, city, founded_year, league_id } = req.body;
    let image_path = current[0].image_path;
    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    await pool.query(
      'UPDATE teams SET name=$1, image_path=$2, city=$3, founded_year=$4, league_id=$5 WHERE id=$6',
      [
        name?.trim() || current[0].name,
        image_path,
        city?.trim() || null,
        founded_year ? parseInt(founded_year) : null,
        league_id ? parseInt(league_id) : null,
        id,
      ]
    );
    const { rows: full } = await pool.query(`${JOIN} WHERE t.id = $1`, [id]);
    res.json(full[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM teams WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Team not found' });
    deleteImage(rows[0].image_path);
    await pool.query('DELETE FROM teams WHERE id = $1', [req.params.id]);
    res.json({ message: 'Team deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
