import type { GameId, LevelGameId } from '../../domain/shared/GameTypes.js';
import type { LeaderboardItem } from '../../domain/leaderboard/LeaderboardItem.js';

export interface LeaderboardRepositoryPage {
  readonly items: readonly LeaderboardItem[];
  readonly total: number;
}

export interface ILeaderboardRepository {
  findPage(
    gameId: GameId,
    levelId: number | undefined,
    limit: number,
    offset: number,
  ): Promise<LeaderboardRepositoryPage>;
}

export type LeaderboardLevelGameId = LevelGameId;
