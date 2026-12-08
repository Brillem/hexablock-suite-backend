import type { GameId } from '../shared/GameTypes.js';
import type { LeaderboardItem } from './LeaderboardItem.js';

export interface LeaderboardPage {
  readonly gameId: GameId;
  readonly levelId?: number;
  readonly total: number;
  readonly items: readonly LeaderboardItem[];
}
