import { expect } from 'vitest';
import type { ISQLDatabaseClient } from '../../../src/adapters/persistence/sql/ISQLDatabaseClient.js';
import { SQLProgressRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLProgressRepositoryAdapter.js';
import type { AnyProgressRecord } from '../../../src/domain/progress/ProgressRecord.js';
import { FakeSQLDatabaseClient } from '../fakes/FakeSQLDatabaseClient.js';

export class SQLProgressRepositoryAdapterBuilder {
  private readonly fakeDatabase = new FakeSQLDatabaseClient();
  private readonly queryResponses: unknown[][] = [];
  private readonly database: ISQLDatabaseClient = {
    query: async <TRow>(sql: string, params?: readonly unknown[]) => {
      const fakeRows = await this.fakeDatabase.query<TRow>(sql, params);
      return (this.queryResponses.shift() as TRow[] | undefined) ?? fakeRows;
    },
  };
  private readonly repository = new SQLProgressRepositoryAdapter(this.database);
  private actualRecord: unknown;

  givenQueryResponses(...responses: unknown[][]): this {
    this.queryResponses.push(...responses);
    return this;
  }

  async whenFindingByGame(userId: string, gameId: 'lines' | 'merge' | 'fit' | 'sort'): Promise<this> {
    this.actualRecord = await this.repository.findByUserAndGame(userId, gameId);
    return this;
  }

  async whenFindingAll(userId: string): Promise<this> {
    this.actualRecord = await this.repository.findAllByUser(userId);
    return this;
  }

  async whenSaving(record: AnyProgressRecord): Promise<this> {
    await this.repository.save(record);
    return this;
  }

  thenRecordMatches(expected: unknown): this {
    expect(this.actualRecord).toEqual(expected);
    return this;
  }

  thenQueryIncludes(fragment: string): this {
    expect(this.fakeDatabase.queries.map((query) => query.sql).join('\n')).toContain(fragment);
    return this;
  }

  thenNoScoreInsertOccurred(): this {
    expect(this.fakeDatabase.queries.some((query) => query.sql.includes('INSERT INTO score_progress'))).toBe(false);
    return this;
  }

  thenQueryCountIs(count: number): this {
    expect(this.fakeDatabase.queries).toHaveLength(count);
    return this;
  }
}
