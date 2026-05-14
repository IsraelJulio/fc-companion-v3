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
    cb(null, `coach-${Date.now()}${ext}`);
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
  SELECT c.*,
         t.name AS team_name, t.image_path AS team_image,
         COALESCE((
           SELECT COUNT(*)::int FROM coach_league_history WHERE coach_id = c.id
         ), 0) AS league_count,
         COALESCE((
           SELECT COUNT(*)::int FROM coach_league_history WHERE coach_id = c.id AND champion = TRUE
         ), 0) AS title_count
  FROM coaches c
  LEFT JOIN teams t ON t.id = c.team_id
`;

const BASE_JOIN_WITH_HISTORY = `
  SELECT c.*,
         t.name AS team_name, t.image_path AS team_image,
         COALESCE((
           SELECT COUNT(*)::int FROM coach_league_history WHERE coach_id = c.id
         ), 0) AS league_count,
         COALESCE((
           SELECT COUNT(*)::int FROM coach_league_history WHERE coach_id = c.id AND champion = TRUE
         ), 0) AS title_count,
         COALESCE(
           json_agg(
             json_build_object(
               'id', clh.id,
               'league_id', clh.league_id,
               'league_name', hl.name,
               'league_image', hl.image_path,
               'team_id', clh.team_id,
               'team_name', ht.name,
               'team_image', ht.image_path,
               'season', clh.season,
               'placement', clh.placement,
               'champion', clh.champion
             ) ORDER BY clh.season DESC NULLS LAST, clh.created_at ASC
           ) FILTER (WHERE clh.id IS NOT NULL),
           '[]'::json
         ) AS history
  FROM coaches c
  LEFT JOIN teams t ON t.id = c.team_id
  LEFT JOIN coach_league_history clh ON clh.coach_id = c.id
  LEFT JOIN leagues hl ON hl.id = clh.league_id
  LEFT JOIN teams ht ON ht.id = clh.team_id
`;

const GROUP_BY = `GROUP BY c.id, t.name, t.image_path`;

// GET all
router.get('/', async (_req, res) => {
  try {
    const { rows } = await pool.query(`${BASE_JOIN} ORDER BY c.created_at DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET by id with full history
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${BASE_JOIN_WITH_HISTORY} WHERE c.id = $1 ${GROUP_BY}`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Coach not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST create
router.post('/', upload.single('image'), async (req, res) => {
  try {
    const { name, country, born_year, team_id } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    const image_path = req.file ? req.file.filename : null;
    const { rows } = await pool.query(
      'INSERT INTO coaches (name, image_path, country, born_year, team_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
      [name.trim(), image_path, country?.trim() || null, born_year ? parseInt(born_year) : null, team_id ? parseInt(team_id) : null]
    );
    const { rows: full } = await pool.query(`${BASE_JOIN} WHERE c.id = $1`, [rows[0].id]);
    res.status(201).json(full[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT update
router.put('/:id', upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { rows: current } = await pool.query('SELECT * FROM coaches WHERE id = $1', [id]);
    if (!current.length) return res.status(404).json({ error: 'Coach not found' });

    const { name, country, born_year, team_id } = req.body;
    let image_path = current[0].image_path;
    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    await pool.query(
      'UPDATE coaches SET name=$1, image_path=$2, country=$3, born_year=$4, team_id=$5 WHERE id=$6',
      [
        name?.trim() || current[0].name,
        image_path,
        country?.trim() || null,
        born_year !== undefined ? (born_year ? parseInt(born_year) : null) : current[0].born_year,
        team_id !== undefined ? (team_id ? parseInt(team_id) : null) : current[0].team_id,
        id,
      ]
    );
    const { rows: full } = await pool.query(`${BASE_JOIN} WHERE c.id = $1`, [id]);
    res.json(full[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE
router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT * FROM coaches WHERE id = $1', [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Coach not found' });
    deleteImage(rows[0].image_path);
    await pool.query('DELETE FROM coaches WHERE id = $1', [req.params.id]);
    res.json({ message: 'Coach deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
