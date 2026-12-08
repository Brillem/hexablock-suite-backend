import { expect } from 'vitest';
import type { ILeaderboardRepository, LeaderboardRepositoryPage } from '../../../src/application/ports/ILeaderboardRepository.js';
import type { ILevelExistencePort } from '../../../src/application/ports/ILevelExistencePort.js';
import { GetLeaderboardUseCase } from '../../../src/application/use-cases/GetLeaderboardUseCase.js';
import type { GetLeaderboardQuery } from '../../../src/application/use-cases/GetLeaderboardQuery.js';
import type { IRankingPolicy } from '../../../src/domain/leaderboard/IRankingPolicy.js';
import type { LeaderboardItem } from '../../../src/domain/leaderboard/LeaderboardItem.js';
import type { LeaderboardPage } from '../../../src/domain/leaderboard/LeaderboardPage.js';
import type { GameId } from '../../../src/domain/shared/GameTypes.js';
import { FewestMovesRankingPolicy } from '../../../src/domain/leaderboard/FewestMovesRankingPolicy.js';
import { HighScoreRankingPolicy } from '../../../src/domain/leaderboard/HighScoreRankingPolicy.js';
import { StarsRankingPolicy } from '../../../src/domain/leaderboard/StarsRankingPolicy.js';
import { LeaderboardMother } from '../mothers/LeaderboardMother.js';

export class GetLeaderboardUseCaseBuilder {
  private readonly existingLevels = new Set<string>();
  private readonly levelCalls: Array<{ gameId: 'fit' | 'sort'; levelId: number }> = [];
  private readonly repositoryCalls: Array<{ gameId: GameId; levelId?: number; limit: number; offset: number }> = [];
  private readonly returnedItems: LeaderboardItem[] = [];
  private readonly repository: ILeaderboardRepository = {
    findPage: async (gameId, levelId, limit, offset): Promise<LeaderboardRepositoryPage> => {
      this.repositoryCalls.push({ gameId, ...(levelId === undefined ? {} : { levelId }), limit, offset });
      return { items: [...this.returnedItems], total: this.total };
    },
  };
  private readonly levelPort: ILevelExistencePort = {
    exists: async (gameId, levelId) => {
      this.levelCalls.push({ gameId, levelId });
      return this.existingLevels.has(`${gameId}:${levelId}`);
    },
  };
  private readonly rankingPolicies: readonly IRankingPolicy[] = [
    new HighScoreRankingPolicy(),
    new StarsRankingPolicy(),
    new FewestMovesRankingPolicy(),
  ];
  private readonly useCase = new GetLeaderboardUseCase(this.repository, this.levelPort, this.rankingPolicies);
  private query: GetLeaderboardQuery = {
    authContext: { userId: 'player-1', role: 'player' },
    gameId: 'lines',
    limit: 20,
    offset: 0,
  };
  private total = 0;
  private actualResult: LeaderboardPage | undefined;
  private actualError: unknown;

  givenQuery(query: GetLeaderboardQuery): this {
    this.query = query;
    return this;
  }

  givenLevelExists(gameId: 'fit' | 'sort', levelId: number): this {
    this.existingLevels.add(`${gameId}:${levelId}`);
    return this;
  }

  givenItems(total: number, ...items: LeaderboardItem[]): this {
    this.total = total;
    this.returnedItems.push(...items);
    return this;
  }

  async whenExecuting(): Promise<this> {
    try {
      this.actualResult = await this.useCase.execute(this.query);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenErrorMatches(code: string, message: string): this {
    expect(this.actualError).toMatchObject({ code, message });
    return this;
  }

  thenValidationDetailIs(field: string, message: string): this {
    expect(this.actualError).toMatchObject({ code: 'VALIDATION_ERROR', details: [{ field, message }] });
    return this;
  }

  thenLevelWasChecked(gameId: 'fit' | 'sort', levelId: number): this {
    expect(this.levelCalls).toContainEqual({ gameId, levelId });
    return this;
  }

  thenRepositoryWasNotCalled(): this {
    expect(this.repositoryCalls).toHaveLength(0);
    return this;
  }

  thenPageMatches(expected: unknown): this {
    expect(this.actualResult).toMatchObject(expected as object);
    return this;
  }

  thenRanksAre(...ranks: number[]): this {
    expect(this.actualResult?.items.map((item) => item.rank)).toEqual(ranks);
    return this;
  }

  thenRepositoryReceived(limit: number, offset: number): this {
    expect(this.repositoryCalls[0]).toMatchObject({ limit, offset });
    return this;
  }

  givenDefaultItem(): this {
    this.returnedItems.push(LeaderboardMother.item());
    this.total = 1;
    return this;
  }
}
