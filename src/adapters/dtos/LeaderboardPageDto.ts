import type { GameId } from '../../domain/shared/GameTypes.js';
import type { LeaderboardItemDto } from './LeaderboardItemDto.js';

export interface LeaderboardPageDto {
  readonly gameId: GameId;
  readonly levelId?: number;
  readonly total: number;
  readonly items: readonly LeaderboardItemDto[];
}
