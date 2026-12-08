import type { ICommandService } from '../ports/ICommandService.js';
import type { ILeaderboardRepository } from '../ports/ILeaderboardRepository.js';
import type { ILevelExistencePort } from '../ports/ILevelExistencePort.js';
import { LevelNotFoundError } from '../../domain/errors/LevelNotFoundError.js';
import { UnauthorizedError } from '../../domain/errors/UnauthorizedError.js';
import { ValidationError } from '../../domain/errors/ValidationError.js';
import type { IRankingPolicy } from '../../domain/leaderboard/IRankingPolicy.js';
import type { LeaderboardPage } from '../../domain/leaderboard/LeaderboardPage.js';
import type { GetLeaderboardQuery } from './GetLeaderboardQuery.js';

export class GetLeaderboardUseCase implements ICommandService<GetLeaderboardQuery, LeaderboardPage> {
  constructor(
    private readonly leaderboardRepository: ILeaderboardRepository,
    private readonly levelExistencePort: ILevelExistencePort,
    private readonly rankingPolicies: readonly IRankingPolicy[],
  ) {}

  async execute(query: GetLeaderboardQuery): Promise<LeaderboardPage> {
    if (query.authContext === null) throw new UnauthorizedError();

    const policy = this.rankingPolicies.find((candidate) => candidate.supports(query.gameId));
    if (!policy) throw new ValidationError('The request is not valid.', [
      { field: 'gameId', message: 'No ranking policy supports this game.' },
    ]);

    const isLevelGame = query.gameId === 'fit' || query.gameId === 'sort';
    if (isLevelGame && query.levelId === undefined) {
      throw new ValidationError('The request is not valid.', [
        { field: 'levelId', message: 'Is required for fit and sort.' },
      ]);
    }
    if (!isLevelGame && query.levelId !== undefined) {
      throw new ValidationError('The request is not valid.', [
        { field: 'levelId', message: 'Is not allowed for lines and merge.' },
      ]);
    }

    if (isLevelGame && query.levelId !== undefined) {
      if (!await this.levelExistencePort.exists(query.gameId, query.levelId)) {
        throw new LevelNotFoundError(`Level '${query.gameId}-${query.levelId}' does not exist.`);
      }
    }

    const page = await this.leaderboardRepository.findPage(
      query.gameId,
      query.levelId,
      query.limit,
      query.offset,
    );
    const items = [...page.items].sort(policy.compare.bind(policy))
      .map((item, index) => item.withRank(query.offset + index + 1));
    return {
      gameId: query.gameId,
      ...(query.levelId === undefined ? {} : { levelId: query.levelId }),
      total: page.total,
      items,
    };
  }
}
