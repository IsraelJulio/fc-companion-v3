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
         CASE WHEN p.birth_date IS NOT NULL
              THEN DATE_PART('year', AGE(NOW(), p.birth_date))::INTEGER
              ELSE NULL
         END AS age,
         CASE WHEN p.positions IS NOT NULL
              THEN (SELECT array_agg(trim(pos)) FROM unnest(string_to_array(p.positions, ',')) AS pos WHERE trim(pos) <> '')
              ELSE NULL
         END AS positions_array,
         CASE WHEN p.skills IS NOT NULL
              THEN (SELECT array_agg(trim(sk)) FROM unnest(string_to_array(p.skills, ',')) AS sk WHERE trim(sk) <> '')
              ELSE NULL
         END AS skills_array,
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

const SORT_MAP = {
  recent:   'p.created_at DESC',
  name:     'p.name ASC',
  goals:    'p.goals DESC, p.created_at DESC',
  assists:  'p.assists DESC, p.created_at DESC',
  ovr:      'p.overall DESC NULLS LAST, p.created_at DESC',
  pot:      'p.potential DESC NULLS LAST, p.created_at DESC',
  youngest: 'p.birth_date DESC NULLS LAST',
  oldest:   'p.birth_date ASC NULLS LAST',
};

// Lightweight SELECT for paginated list (no history aggregation)
const LIST_SELECT = `
  SELECT
    p.*,
    CASE WHEN p.birth_date IS NOT NULL
         THEN DATE_PART('year', AGE(NOW(), p.birth_date))::INTEGER
         ELSE NULL
    END AS age,
    t.name  AS team_name,
    t.image_path AS team_image,
    (SELECT COUNT(*)::int FROM weekly_highlight_players whp WHERE whp.player_id = p.id) AS highlight_count,
    (SELECT COUNT(*)::int FROM league_award_entries    lae WHERE lae.player_id = p.id) AS award_count,
    CASE WHEN p.positions IS NOT NULL
         THEN (SELECT array_agg(trim(pos)) FROM unnest(string_to_array(p.positions, ',')) AS pos WHERE trim(pos) <> '')
         ELSE NULL
    END AS positions_array,
    CASE WHEN p.skills IS NOT NULL
         THEN (SELECT array_agg(trim(sk))  FROM unnest(string_to_array(p.skills,    ',')) AS sk  WHERE trim(sk)  <> '')
         ELSE NULL
    END AS skills_array
  FROM players p
  LEFT JOIN teams t ON t.id = p.team_id
`;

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

// GET /meta — distinct positions and nationalities for filter dropdowns
router.get('/meta', async (_req, res) => {
  try {
    const [posRes, natRes] = await Promise.all([
      pool.query(`
        SELECT DISTINCT TRIM(pos) AS position
        FROM players, unnest(string_to_array(positions, ',')) AS pos
        WHERE positions IS NOT NULL AND TRIM(pos) <> ''
        ORDER BY 1
      `),
      pool.query(`
        SELECT DISTINCT nationality FROM players
        WHERE nationality IS NOT NULL AND nationality <> ''
        ORDER BY 1
      `),
    ]);
    res.json({
      positions:     posRes.rows.map(r => r.position),
      nationalities: natRes.rows.map(r => r.nationality),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /meta/positions — distinct positions (alias for /meta split endpoint)
router.get('/meta/positions', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT TRIM(pos) AS position
      FROM players, unnest(string_to_array(positions, ',')) AS pos
      WHERE positions IS NOT NULL AND TRIM(pos) <> ''
      ORDER BY 1
    `);
    res.json(result.rows.map(r => r.position));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /meta/nationalities — distinct nationalities (alias for /meta split endpoint)
router.get('/meta/nationalities', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT DISTINCT nationality FROM players
      WHERE nationality IS NOT NULL AND nationality <> ''
      ORDER BY nationality
    `);
    res.json(result.rows.map(r => r.nationality));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /meta/leagues — leagues that have at least 1 player in history
router.get('/meta/leagues', async (_req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        l.id,
        l.name,
        l.image_path,
        COUNT(DISTINCT plh.player_id) AS player_count
      FROM leagues l
      INNER JOIN player_league_history plh ON plh.league_id = l.id
      GROUP BY l.id, l.name, l.image_path
      ORDER BY l.name
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET all — paginated when ?page is present, full list otherwise (backward compat)
router.get('/', async (req, res) => {
  // Backward compat: callers without ?page get the full dataset with history
  if (req.query.page === undefined) {
    try {
      const { rows } = await pool.query(`${BASE_JOIN} ${GROUP_BY} ORDER BY p.created_at DESC`);
      return res.json(rows);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }

  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 10));
    const offset = (page - 1) * limit;

    const searchVal      = req.query.search?.trim()      || null;
    const positionVal    = req.query.position?.trim()    || null;
    const nationalityVal = req.query.nationality?.trim() || null;
    const ovrMinVal      = req.query.overall_min !== undefined && req.query.overall_min !== '' ? parseInt(req.query.overall_min) : null;
    const ovrMaxVal      = req.query.overall_max !== undefined && req.query.overall_max !== '' ? parseInt(req.query.overall_max) : null;

    const noTeam   = req.query.team_id === '0';
    const teamIdVal = !noTeam && req.query.team_id !== undefined && req.query.team_id !== ''
      ? parseInt(req.query.team_id) : null;

    const leagueIdVal = req.query.league_id !== undefined && req.query.league_id !== ''
      ? parseInt(req.query.league_id) : null;

    const orderClause = SORT_MAP[req.query.sort] || SORT_MAP.recent;

    // Build parameterised WHERE — $1…$5 are always present (null = ignored)
    const whereParams = [searchVal, positionVal, nationalityVal, ovrMinVal, ovrMaxVal];
    let teamClause = '';
    if (noTeam) {
      teamClause = 'AND p.team_id IS NULL';
    } else if (teamIdVal !== null && !isNaN(teamIdVal)) {
      whereParams.push(teamIdVal);
      teamClause = `AND p.team_id = $${whereParams.length}`;
    }

    let leagueJoin = '';
    if (leagueIdVal !== null && !isNaN(leagueIdVal)) {
      whereParams.push(leagueIdVal);
      leagueJoin = `INNER JOIN player_league_history plh ON plh.player_id = p.id AND plh.league_id = $${whereParams.length}`;
    }

    const WHERE = `
      WHERE ($1::text IS NULL OR LOWER(p.name) LIKE '%' || LOWER($1::text) || '%')
        AND ($2::text IS NULL OR p.positions ILIKE '%' || $2::text || '%')
        AND ($3::text IS NULL OR LOWER(p.nationality) = LOWER($3::text))
        AND ($4::int  IS NULL OR p.overall >= $4::int)
        AND ($5::int  IS NULL OR p.overall <= $5::int)
        ${teamClause}
    `;

    const dataSelect = leagueJoin
      ? LIST_SELECT.replace('SELECT\n', 'SELECT DISTINCT\n')
      : LIST_SELECT;

    const [countRes, dataRes] = await Promise.all([
      pool.query(`SELECT ${leagueJoin ? 'COUNT(DISTINCT p.id)' : 'COUNT(*)'} FROM players p ${leagueJoin} ${WHERE}`, whereParams),
      pool.query(
        `${dataSelect} ${leagueJoin} ${WHERE} ORDER BY ${orderClause} LIMIT $${whereParams.length + 1} OFFSET $${whereParams.length + 2}`,
        [...whereParams, limit, offset]
      ),
    ]);

    const total      = parseInt(countRes.rows[0].count);
    const totalPages = Math.ceil(total / limit);

    res.json({
      data: dataRes.rows,
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    });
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
    const { name, team_id, positions, overall, potential, birth_date, nationality, skills } = req.body;
    if (!name?.trim()) return res.status(400).json({ error: 'Name is required' });
    const image_path = req.file ? req.file.filename : null;
    const { rows } = await pool.query(
      `INSERT INTO players (name, image_path, team_id, positions, overall, potential, birth_date, nationality, skills)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [
        name.trim(),
        image_path,
        team_id ? parseInt(team_id) : null,
        positions || null,
        overall !== undefined && overall !== '' ? parseInt(overall) : null,
        potential !== undefined && potential !== '' ? parseInt(potential) : null,
        birth_date || null,
        nationality || null,
        skills || null,
      ]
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

    const { name, team_id, positions, overall, potential, birth_date, nationality, skills } = req.body;
    let image_path = current[0].image_path;
    if (req.file) {
      deleteImage(image_path);
      image_path = req.file.filename;
    }

    await pool.query(
      `UPDATE players SET name=$1, image_path=$2, team_id=$3,
        positions=$4, overall=$5, potential=$6, birth_date=$7, nationality=$8, skills=$9
       WHERE id=$10`,
      [
        name?.trim() || current[0].name,
        image_path,
        team_id !== undefined ? (team_id ? parseInt(team_id) : null) : current[0].team_id,
        positions !== undefined ? (positions || null) : current[0].positions,
        overall !== undefined ? (overall !== '' ? parseInt(overall) : null) : current[0].overall,
        potential !== undefined ? (potential !== '' ? parseInt(potential) : null) : current[0].potential,
        birth_date !== undefined ? (birth_date || null) : current[0].birth_date,
        nationality !== undefined ? (nationality || null) : current[0].nationality,
        skills !== undefined ? (skills || null) : current[0].skills,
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
