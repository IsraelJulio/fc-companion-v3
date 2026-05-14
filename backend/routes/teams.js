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

const BASE_JOIN = `
  SELECT t.*,
         (SELECT COUNT(*)::int FROM players WHERE team_id = t.id) AS player_count,
         COALESCE(
           (SELECT json_agg(
              json_build_object(
                'id', tlh.id,
                'league_id', tlh.league_id,
                'league_name', l.name,
                'league_image', l.image_path,
                'season', tlh.season,
                'placement', tlh.placement,
                'champion', tlh.champion
              ) ORDER BY tlh.season DESC NULLS LAST, tlh.created_at ASC
            )
            FROM team_league_history tlh
            JOIN leagues l ON l.id = tlh.league_id
            WHERE tlh.team_id = t.id),
           '[]'::json
         ) AS leagues
  FROM teams t
`;

// GET /league/:leagueId — teams that participate in a league (via team_league_history)
router.get('/league/:leagueId', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `${BASE_JOIN}
       WHERE EXISTS (
         SELECT 1 FROM team_league_history tlh
         WHERE tlh.team_id = t.id AND tlh.league_id = $1
       )
       ORDER BY t.created_at DESC`,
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
    const { rows } = await pool.query(`${BASE_JOIN} ORDER BY t.created_at DESC`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET by id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(`${BASE_JOIN} WHERE t.id = $1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Team not found' });

    const { rows: coaches } = await pool.query(`
      SELECT id, name, image_path, country,
             (SELECT COUNT(*)::int FROM coach_league_history WHERE coach_id = coaches.id AND champion = TRUE) AS title_count
      FROM coaches
      WHERE team_id = $1
      ORDER BY name ASC
    `, [req.params.id]);

    res.json({ ...rows[0], coaches });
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
      'INSERT INTO teams (name, image_path, country, founded_year) VALUES ($1, $2, $3, $4) RETURNING id',
      [name.trim(), image_path, country?.trim() || null, founded_year ? parseInt(founded_year) : null]
    );
    const { rows: full } = await pool.query(`${BASE_JOIN} WHERE t.id = $1`, [rows[0].id]);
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

    const { name, country, founded_year } = req.body;
    let image_path = current[0].image_path;
    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    await pool.query(
      'UPDATE teams SET name=$1, image_path=$2, country=$3, founded_year=$4 WHERE id=$5',
      [
        name?.trim() || current[0].name,
        image_path,
        country?.trim() || null,
        founded_year ? parseInt(founded_year) : null,
        id,
      ]
    );
    const { rows: full } = await pool.query(`${BASE_JOIN} WHERE t.id = $1`, [id]);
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
