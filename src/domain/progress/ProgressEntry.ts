export interface ScoreEntry {
  readonly type: 'score';
  readonly points: number;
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
