-- Hexa Merge keeps the highest tile a player has reached. Older rows and
-- Hexa Lines rows have no best tile and stay NULL.
ALTER TABLE score_progress
  ADD COLUMN IF NOT EXISTS best_tile INTEGER CHECK (best_tile IS NULL OR best_tile >= 2);
