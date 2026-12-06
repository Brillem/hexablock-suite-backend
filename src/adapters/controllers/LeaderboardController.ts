import type { ICommandService } from '../../application/ports/ICommandService.js';
import type { GetLeaderboardQuery } from '../../application/use-cases/GetLeaderboardQuery.js';
import type { LeaderboardPage } from '../../domain/leaderboard/LeaderboardPage.js';
import type { AuthPrincipal } from '../../application/security/AuthPrincipal.js';
import type { GameId } from '../../domain/shared/GameTypes.js';
import type { LeaderboardPageDto } from '../dtos/LeaderboardPageDto.js';
import { LeaderboardMapper } from '../mappers/LeaderboardMapper.js';

export class LeaderboardController {
  constructor(private readonly getLeaderboardService: ICommandService<GetLeaderboardQuery, LeaderboardPage>) {}

  async getLeaderboard(
    gameId: GameId,
    levelId: number | undefined,
    limit: number,
    offset: number,
    principal: AuthPrincipal | null,
  ): Promise<LeaderboardPageDto> {
    const command: GetLeaderboardQuery = {
      authContext: principal,
      gameId,
      ...(levelId === undefined ? {} : { levelId }),
      limit,
      offset,
    };
    return LeaderboardMapper.toResponse(await this.getLeaderboardService.execute(command));
  }
}
