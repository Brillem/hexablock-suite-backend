import { expect } from 'vitest';
import { SQLLeaderboardRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLeaderboardRepositoryAdapter.js';
import type { ISQLDatabaseClient } from '../../../src/adapters/persistence/sql/ISQLDatabaseClient.js';
import type { GameId } from '../../../src/domain/shared/GameTypes.js';
import { FakeSQLDatabaseClient } from '../fakes/FakeSQLDatabaseClient.js';

export class SQLLeaderboardRepositoryAdapterBuilder {
  private readonly fakeDatabase = new FakeSQLDatabaseClient();
  private readonly responseSequence: unknown[][] = [];
  private readonly database: ISQLDatabaseClient = {
    query: async <TRow>(sql: string, params?: readonly unknown[]) => {
      await this.fakeDatabase.query(sql, params);
      return (this.responseSequence.shift() as TRow[] | undefined) ?? [];
    },
  };
  private readonly repository = new SQLLeaderboardRepositoryAdapter(this.database);
  private page: unknown;

  givenResponses(...responses: unknown[][]): this {
    this.responseSequence.push(...responses);
    return this;
  }

  async whenFindingPage(
    gameId: GameId,
    levelId: number | undefined = undefined,
    limit = 20,
    offset = 0,
  ): Promise<this> {
    this.page = await this.repository.findPage(gameId, levelId, limit, offset);
    return this;
  }

  thenPageMatches(expected: unknown): this {
    expect(this.page).toMatchObject(expected as object);
    return this;
  }

  thenQueryCountIs(count: number): this {
    expect(this.fakeDatabase.queries).toHaveLength(count);
    return this;
  }

  thenQueryIncludes(fragment: string): this {
    expect(this.fakeDatabase.queries.map((query) => query.sql).join('\n')).toContain(fragment);
    return this;
  }

  thenParametersAre(index: number, ...parameters: unknown[]): this {
    expect(this.fakeDatabase.queries[index]?.params).toEqual(parameters);
    return this;
  }

  thenQueryIsParameterized(): this {
    for (const query of this.fakeDatabase.queries) {
      expect(query.sql).not.toContain('lines');
      expect(query.sql).not.toContain('fit');
    }
    return this;
  }

  thenPageHasMetric(metric: 'bestScore' | 'stars' | 'bestMoves'): this {
    const item = (this.page as { items: Array<object> }).items[0];
    expect(item).toHaveProperty(metric);
    return this;
  }
}
