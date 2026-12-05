import type { ISQLDatabaseClient } from '../../../src/adapters/persistence/sql/ISQLDatabaseClient.js';

export class FakeSQLDatabaseClient implements ISQLDatabaseClient {
  readonly queries: Array<{ sql: string; params: readonly unknown[] }> = [];
  readonly migrationSqlQueries: string[] = [];
  private readonly appliedMigrationVersions = new Set<string>();
  private readonly queryResponseSequence: unknown[][] = [];
  private queryError: unknown;
  private queryRows: unknown[] = [];

  givenMigrationIsApplied(version: string): void {
    this.appliedMigrationVersions.add(version);
  }

  givenQueryRejects(error: unknown): void {
    this.queryError = error;
  }

  givenQueryReturns<TRow>(rows: TRow[]): void {
    this.queryRows = rows;
  }

  givenQuerySequence<TRow>(...responses: TRow[][]): void {
    this.queryResponseSequence.push(...responses);
  }

  async query<TRow>(sql: string, params: readonly unknown[] = []): Promise<TRow[]> {
    this.queries.push({ sql, params });
    if (this.queryError !== undefined) {
      throw this.queryError;
    }

    const normalizedSql = sql.trim().replace(/\s+/g, ' ').toLowerCase();
    const responseRows = this.queryResponseSequence.shift() ?? this.queryRows;
    if (normalizedSql.startsWith('select id, username, password_hash, role, created_at from users')) {
      return responseRows as TRow[];
    }
    if (normalizedSql.startsWith('insert into users')) {
      return responseRows as TRow[];
    }
    if (normalizedSql.startsWith('select game_id, level_id, level_order, board, config, updated_at from levels')) {
      return responseRows as TRow[];
    }
    if (normalizedSql.startsWith('select exists (')) {
      return responseRows as TRow[];
    }
    if (normalizedSql.startsWith('insert into levels')) {
      return responseRows as TRow[];
    }
    if (normalizedSql.startsWith('select version from schema_migrations')) {
      return Array.from(this.appliedMigrationVersions, (version) => ({ version })) as TRow[];
    }
    if (normalizedSql.startsWith('insert into schema_migrations')) {
      const version = params[0];
      if (typeof version === 'string') {
        this.appliedMigrationVersions.add(version);
      }
    } else if (!normalizedSql.startsWith('create table if not exists schema_migrations')) {
      this.migrationSqlQueries.push(sql);
    }

    return [];
  }

  hasAppliedMigration(version: string): boolean {
    return this.appliedMigrationVersions.has(version);
  }
}
