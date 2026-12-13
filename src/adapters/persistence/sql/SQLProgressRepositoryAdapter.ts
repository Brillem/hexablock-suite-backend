import type { IProgressRepository } from '../../../application/ports/IProgressRepository.js';
import { FitRecord } from '../../../domain/progress/FitRecord.js';
import type { AnyProgressRecord } from '../../../domain/progress/ProgressRecord.js';
import { ScoreRecord } from '../../../domain/progress/ScoreRecord.js';
import { SortRecord } from '../../../domain/progress/SortRecord.js';
import type { GameId } from '../../../domain/shared/GameTypes.js';
import type { ISQLDatabaseClient } from './ISQLDatabaseClient.js';

interface ScoreProgressRow {
  game_id: 'lines' | 'merge';
  best_score: number;
  best_tile: number | null;
  achieved_at: Date | string;
}

interface LevelProgressRow {
  game_id: 'fit' | 'sort';
  level_id: number;
  stars: number | null;
  best_moves: number | null;
  achieved_at: Date | string;
}

function date(value: Date | string): Date {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error('The stored progress achieved_at timestamp is invalid.');
  }
  return parsed;
}

export class SQLProgressRepositoryAdapter implements IProgressRepository {
  constructor(private readonly db: ISQLDatabaseClient) {}

  async findAllByUser(userId: string): Promise<AnyProgressRecord[]> {
    const scores = await this.db.query<ScoreProgressRow>(
      `SELECT game_id, best_score, best_tile, achieved_at
       FROM score_progress
       WHERE user_id = $1
       ORDER BY game_id ASC`,
      [userId],
    );
    const levels = await this.db.query<LevelProgressRow>(
      `SELECT game_id, level_id, stars, best_moves, achieved_at
       FROM level_progress
       WHERE user_id = $1
       ORDER BY level_id ASC`,
      [userId],
    );
    const records: AnyProgressRecord[] = scores.map(
      (row) => new ScoreRecord(
        userId,
        row.game_id,
        row.best_score,
        date(row.achieved_at),
        row.best_tile ?? null,
      ),
    );
    for (const gameId of ['fit', 'sort'] as const) {
      const rows = levels.filter((row) => row.game_id === gameId);
      if (gameId === 'fit' && rows.length > 0) {
        records.push(new FitRecord(userId, rows.map((row) => ({
          levelId: row.level_id,
          stars: row.stars as number,
          achievedAt: date(row.achieved_at),
        }))));
      } else if (gameId === 'sort' && rows.length > 0) {
        records.push(new SortRecord(userId, rows.map((row) => ({
          levelId: row.level_id,
          bestMoves: row.best_moves as number,
          achievedAt: date(row.achieved_at),
        }))));
      }
    }
    return records.sort((left, right) => left.getGameId().localeCompare(right.getGameId()));
  }

  async findByUserAndGame(userId: string, gameId: GameId): Promise<AnyProgressRecord | null> {
    if (gameId === 'lines' || gameId === 'merge') {
      const rows = await this.db.query<ScoreProgressRow>(
        `SELECT game_id, best_score, best_tile, achieved_at
         FROM score_progress
         WHERE user_id = $1 AND game_id = $2`,
        [userId, gameId],
      );
      const row = rows[0];
      return row
        ? new ScoreRecord(userId, gameId, row.best_score, date(row.achieved_at), row.best_tile ?? null)
        : null;
    }
    const rows = await this.db.query<LevelProgressRow>(
      `SELECT game_id, level_id, stars, best_moves, achieved_at
       FROM level_progress
       WHERE user_id = $1 AND game_id = $2
       ORDER BY level_id ASC`,
      [userId, gameId],
    );
    if (rows.length === 0) {
      return null;
    }
    if (gameId === 'fit') {
      return new FitRecord(userId, rows.map((row) => ({
        levelId: row.level_id,
        stars: row.stars as number,
        achievedAt: date(row.achieved_at),
      })));
    }
    return new SortRecord(userId, rows.map((row) => ({
      levelId: row.level_id,
      bestMoves: row.best_moves as number,
      achievedAt: date(row.achieved_at),
    })));
  }

  async save(record: AnyProgressRecord): Promise<AnyProgressRecord> {
    const userId = record.getUserId();
    const gameId = record.getGameId();
    if (record instanceof ScoreRecord) {
      if (record.bestScore === null) {
        return record;
      }
      if (gameId !== 'lines' && gameId !== 'merge') {
        throw new Error(`The score record game '${gameId}' is not supported.`);
      }
      await this.db.query(
        `INSERT INTO score_progress (user_id, game_id, best_score, achieved_at, best_tile)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id, game_id) DO UPDATE SET
           best_tile = GREATEST(score_progress.best_tile, EXCLUDED.best_tile),
           best_score = CASE
             WHEN EXCLUDED.best_score > score_progress.best_score THEN EXCLUDED.best_score
             ELSE score_progress.best_score
           END,
           achieved_at = CASE
             WHEN EXCLUDED.best_score > score_progress.best_score THEN EXCLUDED.achieved_at
             ELSE score_progress.achieved_at
           END`,
        [userId, gameId, record.bestScore, record.achievedAt, record.bestTile],
      );
      return record;
    }

    if (record instanceof FitRecord) {
      for (const level of record.levels) {
        await this.db.query(
          `INSERT INTO level_progress (user_id, game_id, level_id, stars, best_moves, achieved_at)
           VALUES ($1, 'fit', $2, $3, NULL, $4)
           ON CONFLICT (user_id, game_id, level_id) DO UPDATE SET
             stars = CASE
               WHEN EXCLUDED.stars > level_progress.stars THEN EXCLUDED.stars
               ELSE level_progress.stars
             END,
             achieved_at = CASE
               WHEN EXCLUDED.stars > level_progress.stars THEN EXCLUDED.achieved_at
               ELSE level_progress.achieved_at
             END`,
          [userId, level.levelId, level.stars, level.achievedAt],
        );
      }
      return record;
    }

    for (const level of record.levels) {
      await this.db.query(
        `INSERT INTO level_progress (user_id, game_id, level_id, stars, best_moves, achieved_at)
         VALUES ($1, 'sort', $2, NULL, $3, $4)
         ON CONFLICT (user_id, game_id, level_id) DO UPDATE SET
           best_moves = CASE
             WHEN EXCLUDED.best_moves < level_progress.best_moves THEN EXCLUDED.best_moves
             ELSE level_progress.best_moves
           END,
           achieved_at = CASE
             WHEN EXCLUDED.best_moves < level_progress.best_moves THEN EXCLUDED.achieved_at
             ELSE level_progress.achieved_at
           END`,
        [userId, level.levelId, level.bestMoves, level.achievedAt],
      );
    }
    return record;
  }
}
