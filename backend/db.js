const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'leagues_db',
});

async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS leagues (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        country VARCHAR(255),
        season VARCHAR(100),
        image_path TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS teams (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        image_path TEXT,
        country VARCHAR(255),
        founded_year INTEGER,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS players (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        image_path TEXT,
        goals INTEGER DEFAULT 0,
        assists INTEGER DEFAULT 0,
        team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS team_league_history (
        id SERIAL PRIMARY KEY,
        team_id INTEGER NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
        league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
        season VARCHAR(50),
        placement INTEGER,
        champion BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(team_id, league_id, season)
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS player_league_history (
        id SERIAL PRIMARY KEY,
        player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
        team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
        season VARCHAR(50),
        goals INTEGER DEFAULT 0,
        assists INTEGER DEFAULT 0,
        placement INTEGER,
        champion BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(player_id, league_id, season)
      );
    `);

    await client.query(`
      CREATE TABLE IF NOT EXISTS coaches (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        image_path TEXT,
        country VARCHAR(255),
        born_year INTEGER,
        team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS coach_league_history (
        id SERIAL PRIMARY KEY,
        coach_id INTEGER NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
        league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
        team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL,
        season VARCHAR(50),
        placement INTEGER,
        champion BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(coach_id, league_id, season)
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS weekly_highlights (
        id SERIAL PRIMARY KEY,
        league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
        week_label VARCHAR(100) NOT NULL,
        week_start DATE,
        week_end DATE,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS weekly_highlight_players (
        id SERIAL PRIMARY KEY,
        highlight_id INTEGER NOT NULL REFERENCES weekly_highlights(id) ON DELETE CASCADE,
        player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        position_in_list INTEGER NOT NULL CHECK (position_in_list BETWEEN 1 AND 10),
        note TEXT,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(highlight_id, player_id),
        UNIQUE(highlight_id, position_in_list)
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS league_award_categories (
        id SERIAL PRIMARY KEY,
        league_id INTEGER NOT NULL REFERENCES leagues(id) ON DELETE CASCADE,
        season VARCHAR(50) NOT NULL,
        category VARCHAR(50) NOT NULL CHECK (category IN ('top_scorers', 'top_assists', 'top_goalkeepers')),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(league_id, season, category)
      );
    `);
    await client.query(`
      CREATE TABLE IF NOT EXISTS league_award_entries (
        id SERIAL PRIMARY KEY,
        award_category_id INTEGER NOT NULL REFERENCES league_award_categories(id) ON DELETE CASCADE,
        player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
        position_in_ranking INTEGER NOT NULL CHECK (position_in_ranking BETWEEN 1 AND 5),
        stat_value INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(award_category_id, player_id),
        UNIQUE(award_category_id, position_in_ranking)
      );
    `);

    // New player attribute columns
    await client.query(`
      ALTER TABLE players
        ADD COLUMN IF NOT EXISTS positions TEXT,
        ADD COLUMN IF NOT EXISTS overall INTEGER CHECK (overall BETWEEN 0 AND 99),
        ADD COLUMN IF NOT EXISTS potential INTEGER CHECK (potential BETWEEN 0 AND 99),
        ADD COLUMN IF NOT EXISTS birth_date DATE,
        ADD COLUMN IF NOT EXISTS nationality VARCHAR(255),
        ADD COLUMN IF NOT EXISTS skills TEXT;
    `);

    // Idempotent migrations for existing databases
    await client.query(`
      DO $$
      BEGIN
        -- leagues: rename founded_year -> season if old column exists
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name='leagues' AND column_name='founded_year'
        ) THEN
          ALTER TABLE leagues RENAME COLUMN founded_year TO season;
          ALTER TABLE leagues ALTER COLUMN season TYPE VARCHAR(100) USING season::VARCHAR;
        END IF;

        -- leagues: drop champion_team_id if exists
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name='leagues' AND column_name='champion_team_id'
        ) THEN
          ALTER TABLE leagues DROP COLUMN champion_team_id;
        END IF;

        -- teams: rename city -> country if old column exists
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name='teams' AND column_name='city'
        ) THEN
          ALTER TABLE teams RENAME COLUMN city TO country;
        END IF;

        -- teams: drop league_id if exists
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name='teams' AND column_name='league_id'
        ) THEN
          ALTER TABLE teams DROP COLUMN league_id;
        END IF;

        -- player_league_history: add team_id if not exists
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name='player_league_history' AND column_name='team_id'
        ) THEN
          ALTER TABLE player_league_history ADD COLUMN team_id INTEGER REFERENCES teams(id) ON DELETE SET NULL;
        END IF;

        -- player_league_history: add season if not exists
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_name='player_league_history' AND column_name='season'
        ) THEN
          ALTER TABLE player_league_history ADD COLUMN season VARCHAR(50);
        END IF;

        -- player_league_history: drop old UNIQUE(player_id, league_id) and add UNIQUE(player_id, league_id, season)
        IF EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name='player_league_history_player_id_league_id_key'
            AND table_name='player_league_history'
        ) THEN
          ALTER TABLE player_league_history DROP CONSTRAINT player_league_history_player_id_league_id_key;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints
          WHERE constraint_name='player_league_history_player_id_league_id_season_key'
            AND table_name='player_league_history'
        ) THEN
          ALTER TABLE player_league_history
            ADD CONSTRAINT player_league_history_player_id_league_id_season_key
            UNIQUE(player_id, league_id, season);
        END IF;
      END $$;
    `);

    // Auto-calculate player goals/assists from history
    await client.query(`
      CREATE OR REPLACE FUNCTION recalc_player_stats()
      RETURNS TRIGGER AS $$
      DECLARE
        target_player_id INTEGER;
      BEGIN
        IF TG_OP = 'DELETE' THEN
          target_player_id := OLD.player_id;
        ELSE
          target_player_id := NEW.player_id;
        END IF;
        UPDATE players
        SET
          goals   = COALESCE((SELECT SUM(goals)   FROM player_league_history WHERE player_id = target_player_id), 0),
          assists = COALESCE((SELECT SUM(assists)  FROM player_league_history WHERE player_id = target_player_id), 0)
        WHERE id = target_player_id;
        IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    await client.query(`
      DROP TRIGGER IF EXISTS trg_recalc_player_stats ON player_league_history;
      CREATE TRIGGER trg_recalc_player_stats
      AFTER INSERT OR UPDATE OR DELETE ON player_league_history
      FOR EACH ROW EXECUTE FUNCTION recalc_player_stats();
    `);
    await client.query(`
      CREATE OR REPLACE FUNCTION recalc_player_stats_on_update()
      RETURNS TRIGGER AS $$
      BEGIN
        IF OLD.player_id <> NEW.player_id THEN
          UPDATE players
          SET
            goals   = COALESCE((SELECT SUM(goals)   FROM player_league_history WHERE player_id = OLD.player_id), 0),
            assists = COALESCE((SELECT SUM(assists)  FROM player_league_history WHERE player_id = OLD.player_id), 0)
          WHERE id = OLD.player_id;
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql;
    `);
    await client.query(`
      DROP TRIGGER IF EXISTS trg_recalc_player_stats_update ON player_league_history;
      CREATE TRIGGER trg_recalc_player_stats_update
      AFTER UPDATE ON player_league_history
      FOR EACH ROW EXECUTE FUNCTION recalc_player_stats_on_update();
    `);
    // Sync existing data
    await client.query(`
      UPDATE players p
      SET
        goals   = COALESCE((SELECT SUM(goals)   FROM player_league_history WHERE player_id = p.id), 0),
        assists = COALESCE((SELECT SUM(assists)  FROM player_league_history WHERE player_id = p.id), 0)
    `);

    await client.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_players_name ON players (LOWER(TRIM(name)))
    `);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_players_team_id    ON players (team_id)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_players_overall     ON players (overall DESC)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_players_potential   ON players (potential DESC)`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_players_nationality ON players (LOWER(nationality))`);
    await client.query(`CREATE INDEX IF NOT EXISTS idx_players_created_at  ON players (created_at DESC)`);

    console.log('✅ Database initialized');
  } catch (err) {
    console.error('❌ Database init error:', err.message);
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { pool, initDB };
