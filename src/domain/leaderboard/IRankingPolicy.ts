import type { GameId } from '../shared/GameTypes.js';
import type { LeaderboardItem } from './LeaderboardItem.js';

export interface IRankingPolicy {
  supports(gameId: GameId): boolean;
  compare(left: LeaderboardItem, right: LeaderboardItem): number;
}
