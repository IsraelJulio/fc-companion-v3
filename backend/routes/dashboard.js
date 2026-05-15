const express = require('express');
const router = express.Router();
const { pool } = require('../db');

// GET /api/dashboard?league_id=&season=
router.get('/', async (req, res) => {
  const { league_id, season } = req.query;
  const leagueFilter = league_id ? parseInt(league_id) : null;

  try {
    const [
      kpisRes,
      topScorersRes,
      topAssistsRes,
      topGoalkeepersRes,
      topTeamsByTitlesRes,
      topCoachesByTitlesRes,
      topPlayersByOverallRes,
      topPlayersByPotentialRes,
      goalsByLeagueRes,
      teamsByPlayerCountRes,
      playersByPositionRes,
      registrationsRes,
      goalsVsAssistsRes,
      latestHighlightsRes,
      latestAwardsRes,
      recentLeaguesRes,
      recentTeamsRes,
      recentPlayersRes,
      recentCoachesRes,
    ] = await Promise.all([
      // KPIs
      pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM leagues ${leagueFilter ? 'WHERE id = $1' : ''}) AS leagues,
          (SELECT COUNT(DISTINCT team_id)::int FROM team_league_history ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS teams,
          (SELECT COUNT(DISTINCT player_id)::int FROM player_league_history ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS players,
          (SELECT COUNT(DISTINCT coach_id)::int FROM coach_league_history ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS coaches,
          (SELECT COALESCE(SUM(goals),0)::int FROM player_league_history ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS total_goals,
          (SELECT COALESCE(SUM(assists),0)::int FROM player_league_history ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS total_assists,
          (SELECT COUNT(*)::int FROM weekly_highlights ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS weekly_highlights,
          (SELECT COUNT(*)::int FROM league_award_categories ${leagueFilter ? 'WHERE league_id = $1' : ''}) AS awards
      `, leagueFilter ? [leagueFilter] : []),

      // Top scorers
      pool.query(`
        SELECT p.id, p.name, p.image_path, t.name AS team_name,
               SUM(plh.goals)::int AS total_goals
        FROM player_league_history plh
        JOIN players p ON p.id = plh.player_id
        LEFT JOIN teams t ON t.id = plh.team_id
        WHERE TRUE
          ${leagueFilter ? 'AND plh.league_id = $1' : ''}
          ${season ? `AND plh.season = $${leagueFilter ? 2 : 1}` : ''}
        GROUP BY p.id, p.name, p.image_path, t.name
        ORDER BY total_goals DESC NULLS LAST
        LIMIT 5
      `, [leagueFilter, season].filter(Boolean)),

      // Top assists
      pool.query(`
        SELECT p.id, p.name, p.image_path, t.name AS team_name,
               SUM(plh.assists)::int AS total_assists
        FROM player_league_history plh
        JOIN players p ON p.id = plh.player_id
        LEFT JOIN teams t ON t.id = plh.team_id
        WHERE TRUE
          ${leagueFilter ? 'AND plh.league_id = $1' : ''}
          ${season ? `AND plh.season = $${leagueFilter ? 2 : 1}` : ''}
        GROUP BY p.id, p.name, p.image_path, t.name
        ORDER BY total_assists DESC NULLS LAST
        LIMIT 5
      `, [leagueFilter, season].filter(Boolean)),

      // Top goalkeepers (least goals conceded via stat_value in top_goalkeepers category)
      pool.query(`
        SELECT p.id, p.name, p.image_path, t.name AS team_name,
               lae.stat_value AS goals_conceded, lae.position_in_ranking AS rank
        FROM league_award_entries lae
        JOIN league_award_categories lac ON lac.id = lae.award_category_id
        JOIN players p ON p.id = lae.player_id
        LEFT JOIN teams t ON t.id = p.team_id
        WHERE lac.category = 'top_goalkeepers'
          ${leagueFilter ? 'AND lac.league_id = $1' : ''}
          ${season ? `AND lac.season = $${leagueFilter ? 2 : 1}` : ''}
        ORDER BY lae.position_in_ranking ASC
        LIMIT 5
      `, [leagueFilter, season].filter(Boolean)),

      // Top teams by titles
      pool.query(`
        SELECT t.id, t.name, t.image_path,
               COUNT(*) FILTER (WHERE tlh.champion = TRUE)::int AS title_count,
               COUNT(DISTINCT tlh.league_id)::int AS league_count
        FROM team_league_history tlh
        JOIN teams t ON t.id = tlh.team_id
        WHERE TRUE ${leagueFilter ? 'AND tlh.league_id = $1' : ''}
        GROUP BY t.id, t.name, t.image_path
        ORDER BY title_count DESC NULLS LAST, league_count DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Top coaches by titles
      pool.query(`
        SELECT c.id, c.name, c.image_path,
               COUNT(*) FILTER (WHERE clh.champion = TRUE)::int AS title_count,
               COUNT(DISTINCT clh.league_id)::int AS league_count
        FROM coach_league_history clh
        JOIN coaches c ON c.id = clh.coach_id
        WHERE TRUE ${leagueFilter ? 'AND clh.league_id = $1' : ''}
        GROUP BY c.id, c.name, c.image_path
        ORDER BY title_count DESC NULLS LAST, league_count DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Top players by overall
      pool.query(`
        SELECT p.id, p.name, p.image_path, p.overall, p.potential, t.name AS team_name
        FROM players p
        LEFT JOIN teams t ON t.id = p.team_id
        WHERE p.overall IS NOT NULL
          ${leagueFilter ? `AND EXISTS (SELECT 1 FROM player_league_history plh WHERE plh.player_id = p.id AND plh.league_id = $1)` : ''}
        ORDER BY p.overall DESC NULLS LAST
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Top players by potential
      pool.query(`
        SELECT p.id, p.name, p.image_path, p.overall, p.potential, t.name AS team_name
        FROM players p
        LEFT JOIN teams t ON t.id = p.team_id
        WHERE p.potential IS NOT NULL
          ${leagueFilter ? `AND EXISTS (SELECT 1 FROM player_league_history plh WHERE plh.player_id = p.id AND plh.league_id = $1)` : ''}
        ORDER BY p.potential DESC NULLS LAST
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Goals by league (for chart)
      pool.query(`
        SELECT l.id, l.name,
               COALESCE(SUM(plh.goals),0)::int AS total_goals,
               COALESCE(SUM(plh.assists),0)::int AS total_assists
        FROM leagues l
        LEFT JOIN player_league_history plh ON plh.league_id = l.id
          ${season ? `AND plh.season = $1` : ''}
        ${leagueFilter ? `WHERE l.id = $${season ? 2 : 1}` : ''}
        GROUP BY l.id, l.name
        ORDER BY total_goals DESC
        LIMIT 10
      `, [season, leagueFilter].filter(Boolean)),

      // Teams by player count (top 10)
      pool.query(`
        SELECT t.id, t.name, t.image_path,
               COUNT(p.id)::int AS player_count
        FROM teams t
        LEFT JOIN players p ON p.team_id = t.id
        ${leagueFilter ? `WHERE EXISTS (SELECT 1 FROM team_league_history tlh WHERE tlh.team_id = t.id AND tlh.league_id = $1)` : ''}
        GROUP BY t.id, t.name, t.image_path
        ORDER BY player_count DESC
        LIMIT 10
      `, leagueFilter ? [leagueFilter] : []),

      // Players by position
      pool.query(`
        SELECT TRIM(pos) AS position, COUNT(*)::int AS count
        FROM players,
             LATERAL unnest(string_to_array(positions, ',')) AS pos
        WHERE positions IS NOT NULL AND positions <> ''
          ${leagueFilter ? `AND EXISTS (SELECT 1 FROM player_league_history plh WHERE plh.player_id = players.id AND plh.league_id = $1)` : ''}
        GROUP BY TRIM(pos)
        ORDER BY count DESC
      `, leagueFilter ? [leagueFilter] : []),

      // Registrations over time (last 6 months)
      pool.query(`
        SELECT
          TO_CHAR(DATE_TRUNC('month', gs.month), 'YYYY-MM') AS month,
          (SELECT COUNT(*)::int FROM leagues WHERE DATE_TRUNC('month', created_at) = gs.month) AS leagues,
          (SELECT COUNT(*)::int FROM teams WHERE DATE_TRUNC('month', created_at) = gs.month) AS teams,
          (SELECT COUNT(*)::int FROM players WHERE DATE_TRUNC('month', created_at) = gs.month) AS players,
          (SELECT COUNT(*)::int FROM coaches WHERE DATE_TRUNC('month', created_at) = gs.month) AS coaches
        FROM (
          SELECT generate_series(
            DATE_TRUNC('month', NOW() - INTERVAL '5 months'),
            DATE_TRUNC('month', NOW()),
            INTERVAL '1 month'
          ) AS month
        ) gs
        ORDER BY gs.month ASC
      `),

      // Goals vs assists by season
      pool.query(`
        SELECT plh.season,
               COALESCE(SUM(plh.goals),0)::int AS total_goals,
               COALESCE(SUM(plh.assists),0)::int AS total_assists
        FROM player_league_history plh
        WHERE plh.season IS NOT NULL
          ${leagueFilter ? 'AND plh.league_id = $1' : ''}
        GROUP BY plh.season
        ORDER BY plh.season ASC
      `, leagueFilter ? [leagueFilter] : []),

      // Latest weekly highlights (1 per league)
      pool.query(`
        SELECT DISTINCT ON (wh.league_id)
               wh.id, wh.league_id, l.name AS league_name,
               wh.week_label, wh.week_start, wh.week_end,
               (SELECT COUNT(*)::int FROM weekly_highlight_players whp WHERE whp.highlight_id = wh.id) AS player_count,
               (
                 SELECT json_agg(json_build_object(
                   'id', p.id, 'name', p.name, 'image_path', p.image_path
                 ) ORDER BY whp2.position_in_list ASC)
                 FROM weekly_highlight_players whp2
                 JOIN players p ON p.id = whp2.player_id
                 WHERE whp2.highlight_id = wh.id
                 LIMIT 5
               ) AS top_players
        FROM weekly_highlights wh
        JOIN leagues l ON l.id = wh.league_id
        ${leagueFilter ? 'WHERE wh.league_id = $1' : ''}
        ORDER BY wh.league_id, wh.created_at DESC
        LIMIT 6
      `, leagueFilter ? [leagueFilter] : []),

      // Latest awards
      pool.query(`
        SELECT lac.id, lac.season, lac.category,
               l.id AS league_id, l.name AS league_name,
               json_agg(json_build_object(
                 'position', lae.position_in_ranking,
                 'stat_value', lae.stat_value,
                 'player_id', p.id,
                 'player_name', p.name,
                 'player_image', p.image_path
               ) ORDER BY lae.position_in_ranking ASC) AS entries
        FROM league_award_categories lac
        JOIN leagues l ON l.id = lac.league_id
        LEFT JOIN league_award_entries lae ON lae.award_category_id = lac.id
        LEFT JOIN players p ON p.id = lae.player_id
        ${leagueFilter ? 'WHERE lac.league_id = $1' : ''}
        GROUP BY lac.id, lac.season, lac.category, l.id, l.name
        ORDER BY lac.created_at DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Recent leagues
      pool.query(`
        SELECT id, name, image_path, created_at
        FROM leagues
        ${leagueFilter ? 'WHERE id = $1' : ''}
        ORDER BY created_at DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Recent teams
      pool.query(`
        SELECT t.id, t.name, t.image_path, t.created_at
        FROM teams t
        ${leagueFilter ? `WHERE EXISTS (SELECT 1 FROM team_league_history tlh WHERE tlh.team_id = t.id AND tlh.league_id = $1)` : ''}
        ORDER BY t.created_at DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Recent players
      pool.query(`
        SELECT p.id, p.name, p.image_path, p.created_at, t.name AS team_name
        FROM players p
        LEFT JOIN teams t ON t.id = p.team_id
        ${leagueFilter ? `WHERE EXISTS (SELECT 1 FROM player_league_history plh WHERE plh.player_id = p.id AND plh.league_id = $1)` : ''}
        ORDER BY p.created_at DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),

      // Recent coaches
      pool.query(`
        SELECT c.id, c.name, c.image_path, c.created_at, t.name AS team_name
        FROM coaches c
        LEFT JOIN teams t ON t.id = c.team_id
        ${leagueFilter ? `WHERE EXISTS (SELECT 1 FROM coach_league_history clh WHERE clh.coach_id = c.id AND clh.league_id = $1)` : ''}
        ORDER BY c.created_at DESC
        LIMIT 5
      `, leagueFilter ? [leagueFilter] : []),
    ]);

    res.json({
      kpis: kpisRes.rows[0],
      top_scorers: topScorersRes.rows,
      top_assists: topAssistsRes.rows,
      top_goalkeepers: topGoalkeepersRes.rows,
      top_teams_by_titles: topTeamsByTitlesRes.rows,
      top_coaches_by_titles: topCoachesByTitlesRes.rows,
      top_players_by_overall: topPlayersByOverallRes.rows,
      top_players_by_potential: topPlayersByPotentialRes.rows,
      goals_by_league: goalsByLeagueRes.rows,
      teams_by_player_count: teamsByPlayerCountRes.rows,
      players_by_position: playersByPositionRes.rows,
      registrations_over_time: registrationsRes.rows,
      goals_vs_assists_by_season: goalsVsAssistsRes.rows,
      latest_weekly_highlights: latestHighlightsRes.rows,
      latest_awards: latestAwardsRes.rows,
      recent_leagues: recentLeaguesRes.rows,
      recent_teams: recentTeamsRes.rows,
      recent_players: recentPlayersRes.rows,
      recent_coaches: recentCoachesRes.rows,
      filtered_by: leagueFilter ? { league_id: leagueFilter } : null,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/dashboard/filters — leagues + seasons for dropdowns
router.get('/filters', async (_req, res) => {
  try {
    const [leaguesRes, seasonsRes] = await Promise.all([
      pool.query('SELECT id, name, image_path FROM leagues ORDER BY name ASC'),
      pool.query(`
        SELECT DISTINCT season FROM (
          SELECT season FROM player_league_history WHERE season IS NOT NULL
          UNION
          SELECT season FROM team_league_history WHERE season IS NOT NULL
          UNION
          SELECT season FROM coach_league_history WHERE season IS NOT NULL
        ) s
        ORDER BY season DESC
      `),
    ]);
    res.json({
      leagues: leaguesRes.rows,
      seasons: seasonsRes.rows.map(r => r.season),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
