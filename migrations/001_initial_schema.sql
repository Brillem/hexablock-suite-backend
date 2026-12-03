CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'player' CHECK (role IN ('player', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS levels (
  game_id TEXT NOT NULL,
  level_id INTEGER NOT NULL CHECK (level_id > 0),
  level_order INTEGER NOT NULL CHECK (level_order > 0),
  board JSONB NOT NULL,
  config JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (game_id, level_id)
);

CREATE TABLE IF NOT EXISTS score_progress (
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  game_id TEXT NOT NULL,
  best_score INTEGER NOT NULL CHECK (best_score >= 0),
  achieved_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, game_id)
);

CREATE TABLE IF NOT EXISTS level_progress (
  user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  game_id TEXT NOT NULL,
  level_id INTEGER NOT NULL,
  stars INTEGER CHECK (stars IS NULL OR stars BETWEEN 1 AND 3),
  best_moves INTEGER CHECK (best_moves IS NULL OR best_moves > 0),
  achieved_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (user_id, game_id, level_id),
  FOREIGN KEY (game_id, level_id) REFERENCES levels (game_id, level_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_levels_updated_at ON levels (game_id, updated_at);
CREATE INDEX IF NOT EXISTS idx_levels_game_order ON levels (game_id, level_order);
CREATE INDEX IF NOT EXISTS idx_score_progress_leaderboard
  ON score_progress (game_id, best_score DESC, achieved_at ASC);
CREATE INDEX IF NOT EXISTS idx_level_progress_stars_leaderboard
  ON level_progress (game_id, level_id, stars DESC, achieved_at ASC)
  WHERE stars IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_level_progress_moves_leaderboard
  ON level_progress (game_id, level_id, best_moves ASC, achieved_at ASC)
  WHERE best_moves IS NOT NULL;
