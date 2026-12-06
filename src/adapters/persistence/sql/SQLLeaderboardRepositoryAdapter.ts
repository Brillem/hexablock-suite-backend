import type { ILeaderboardRepository, LeaderboardRepositoryPage } from '../../../application/ports/ILeaderboardRepository.js';
import { LeaderboardItem } from '../../../domain/leaderboard/LeaderboardItem.js';
import type { GameId } from '../../../domain/shared/GameTypes.js';
import type { ISQLDatabaseClient } from './ISQLDatabaseClient.js';

interface LeaderboardRow {
  username: string;
  best_score?: number;
  stars?: number;
  best_moves?: number;
  achieved_at: Date | string;
}

interface CountRow {
  total: number | string;
}

function parseDate(value: Date | string): Date {
  const parsed = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(parsed.getTime())) throw new Error('The stored leaderboard achieved_at timestamp is invalid.');
  return parsed;
}

export class SQLLeaderboardRepositoryAdapter implements ILeaderboardRepository {
  constructor(private readonly db: ISQLDatabaseClient) {}

  async findPage(
    gameId: GameId,
    levelId: number | undefined,
    limit: number,
    offset: number,
  ): Promise<LeaderboardRepositoryPage> {
    const isScoreGame = gameId === 'lines' || gameId === 'merge';
    const countRows = isScoreGame
      ? await this.db.query<CountRow>(
          'SELECT COUNT(*)::int AS total FROM score_progress WHERE game_id = $1',
          [gameId],
        )
      : await this.db.query<CountRow>(
          `SELECT COUNT(*)::int AS total
           FROM level_progress
           WHERE game_id = $1 AND level_id = $2 AND ${gameId === 'fit' ? 'stars' : 'best_moves'} IS NOT NULL`,
          [gameId, levelId],
        );
    const rows = isScoreGame
      ? await this.db.query<LeaderboardRow>(
          `SELECT u.username, p.best_score, p.achieved_at
           FROM score_progress p
           JOIN users u ON u.id = p.user_id
           WHERE p.game_id = $1
           ORDER BY p.best_score DESC, p.achieved_at ASC, u.username COLLATE "C" ASC
           LIMIT $2 OFFSET $3`,
          [gameId, limit, offset],
        )
      : await this.db.query<LeaderboardRow>(
          `SELECT u.username, p.${gameId === 'fit' ? 'stars' : 'best_moves'}, p.achieved_at
           FROM level_progress p
           JOIN users u ON u.id = p.user_id
           WHERE p.game_id = $1 AND p.level_id = $2 AND p.${gameId === 'fit' ? 'stars' : 'best_moves'} IS NOT NULL
           ORDER BY p.${gameId === 'fit' ? 'stars DESC' : 'best_moves ASC'}, p.achieved_at ASC, u.username COLLATE "C" ASC
           LIMIT $3 OFFSET $4`,
          [gameId, levelId, limit, offset],
        );

    const items = rows.map((row) => new LeaderboardItem({
      username: row.username,
      ...(row.best_score === undefined ? {} : { bestScore: row.best_score }),
      ...(row.stars === undefined ? {} : { stars: row.stars }),
      ...(row.best_moves === undefined ? {} : { bestMoves: row.best_moves }),
      achievedAt: parseDate(row.achieved_at),
    }));
    return { items, total: Number(countRows[0]?.total ?? 0) };
  }
}
