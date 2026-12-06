import type { GameId } from '../shared/GameTypes.js';
import type { IRankingPolicy } from './IRankingPolicy.js';
import type { LeaderboardItem } from './LeaderboardItem.js';

export class FewestMovesRankingPolicy implements IRankingPolicy {
  supports(gameId: GameId): boolean {
    return gameId === 'sort';
  }

  compare(left: LeaderboardItem, right: LeaderboardItem): number {
    return (left.bestMoves ?? 0) - (right.bestMoves ?? 0)
      || left.achievedAt.getTime() - right.achievedAt.getTime()
      || (left.username < right.username ? -1 : left.username > right.username ? 1 : 0);
  }
}
