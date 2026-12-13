export interface ScoreEntry {
  readonly type: 'score';
  readonly points: number;
  /** Hexa Merge only: the highest tile reached in the run. */
  readonly bestTile?: number;
}

export interface LevelRatedEntry {
  readonly type: 'levelRated';
  readonly levelId: number;
  readonly stars: number;
}

export interface LevelCompletedEntry {
  readonly type: 'levelCompleted';
  readonly levelId: number;
  readonly moves: number;
}

export type ProgressEntry = ScoreEntry | LevelRatedEntry | LevelCompletedEntry;
