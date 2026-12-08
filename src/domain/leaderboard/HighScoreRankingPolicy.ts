import type { GameId } from '../shared/GameTypes.js';
import type { IRankingPolicy } from './IRankingPolicy.js';
import type { LeaderboardItem } from './LeaderboardItem.js';

export class HighScoreRankingPolicy implements IRankingPolicy {
  supports(gameId: GameId): boolean {
    return gameId === 'lines' || gameId === 'merge';
  }

  compare(left: LeaderboardItem, right: LeaderboardItem): number {
    return (right.bestScore ?? 0) - (left.bestScore ?? 0)
      || left.achievedAt.getTime() - right.achievedAt.getTime()
      || (left.username < right.username ? -1 : left.username > right.username ? 1 : 0);
  }
}
