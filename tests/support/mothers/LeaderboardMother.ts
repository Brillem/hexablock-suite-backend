import { LeaderboardItem } from '../../../src/domain/leaderboard/LeaderboardItem.js';
import type { GameId } from '../../../src/domain/shared/GameTypes.js';

export class LeaderboardMother {
  static item(
    gameId: GameId = 'lines',
    options: {
      rank?: number;
      username?: string;
      bestScore?: number;
      stars?: number;
      bestMoves?: number;
      achievedAt?: Date;
    } = {},
  ): LeaderboardItem {
    return new LeaderboardItem({
      username: options.username ?? 'player',
      achievedAt: options.achievedAt ?? new Date('2026-01-01T00:00:00.000Z'),
      ...(options.rank === undefined ? {} : { rank: options.rank }),
      ...((gameId === 'lines' || gameId === 'merge') && options.bestScore !== undefined
        ? { bestScore: options.bestScore }
        : {}),
      ...(gameId === 'fit' && options.stars !== undefined ? { stars: options.stars } : {}),
      ...(gameId === 'sort' && options.bestMoves !== undefined
        ? { bestMoves: options.bestMoves }
        : {}),
    });
  }
}
