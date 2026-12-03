import type { ISQLDatabaseClient } from '../../../src/adapters/persistence/sql/ISQLDatabaseClient.js';

export class FakeSQLDatabaseClient implements ISQLDatabaseClient {
  readonly queries: Array<{ sql: string; params: readonly unknown[] }> = [];
  readonly migrationSqlQueries: string[] = [];
  private readonly appliedMigrationVersions = new Set<string>();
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

  async query<TRow>(sql: string, params: readonly unknown[] = []): Promise<TRow[]> {
    this.queries.push({ sql, params });
    if (this.queryError !== undefined) {
      throw this.queryError;
    }

    const normalizedSql = sql.trim().replace(/\s+/g, ' ').toLowerCase();
    if (normalizedSql.startsWith('select id, username, password_hash, role, created_at from users')) {
      return this.queryRows as TRow[];
    }
    if (normalizedSql.startsWith('insert into users')) {
      return this.queryRows as TRow[];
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
