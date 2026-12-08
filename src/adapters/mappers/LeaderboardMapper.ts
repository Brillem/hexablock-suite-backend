import type { LeaderboardItemDto } from '../dtos/LeaderboardItemDto.js';
import type { LeaderboardPageDto } from '../dtos/LeaderboardPageDto.js';
import type { LeaderboardItem } from '../../domain/leaderboard/LeaderboardItem.js';
import type { LeaderboardPage } from '../../domain/leaderboard/LeaderboardPage.js';

export class LeaderboardMapper {
  static toResponse(page: LeaderboardPage): LeaderboardPageDto {
    return {
      gameId: page.gameId,
      ...(page.levelId === undefined ? {} : { levelId: page.levelId }),
      total: page.total,
      items: page.items.map((item) => this.toItem(item, page.gameId)),
    };
  }

  private static toItem(item: LeaderboardItem, gameId: LeaderboardPage['gameId']): LeaderboardItemDto {
    const common = {
      rank: item.rank,
      username: item.username,
      achievedAt: item.achievedAt.toISOString(),
    };
    if (gameId === 'lines' || gameId === 'merge') {
      return {
        ...common,
        ...(item.bestScore === undefined ? {} : { bestScore: item.bestScore }),
      };
    }
    if (gameId === 'fit') {
      return {
        ...common,
        ...(item.stars === undefined ? {} : { stars: item.stars }),
      };
    }
    return {
      ...common,
      ...(item.bestMoves === undefined ? {} : { bestMoves: item.bestMoves }),
    };
  }
}
