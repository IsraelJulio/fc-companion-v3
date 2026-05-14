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
    const { rows } = await pool.query('SELECT * FROM leagues ORDER BY created_at DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET by id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM leagues WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'League not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, country, founded_year } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    const image_path = req.file ? req.file.filename : null;
    const { rows } = await pool.query(
      'INSERT INTO leagues (name, country, founded_year, image_path) VALUES ($1, $2, $3, $4) RETURNING *',
      [name.trim(), country?.trim() || null, founded_year ? parseInt(founded_year) : null, image_path]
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

    const { name, country, founded_year } = req.body;
    let image_path = current[0].image_path;

    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    const { rows } = await pool.query(
      'UPDATE leagues SET name=$1, country=$2, founded_year=$3, image_path=$4 WHERE id=$5 RETURNING *',
      [
        name?.trim() || current[0].name,
        country?.trim() || null,
        founded_year ? parseInt(founded_year) : null,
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
