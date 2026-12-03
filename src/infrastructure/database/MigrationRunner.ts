import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ISQLDatabaseClient } from '../../adapters/persistence/sql/ISQLDatabaseClient.js';

export class MigrationRunner {
  private readonly migrationsDirectory = path.resolve(process.cwd(), 'migrations');

  constructor(private readonly databaseClient: ISQLDatabaseClient) {}

  async run(): Promise<void> {
    await this.databaseClient.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const appliedRows = await this.databaseClient.query<{ version: string }>(
      'SELECT version FROM schema_migrations',
    );
    const appliedVersions = new Set(appliedRows.map((row) => row.version));
    const migrationFiles = (await readdir(this.migrationsDirectory))
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const migrationFile of migrationFiles) {
      if (appliedVersions.has(migrationFile)) {
        continue;
      }

      const migrationSql = await readFile(
        path.join(this.migrationsDirectory, migrationFile),
        'utf8',
      );
      await this.databaseClient.query(migrationSql);
      await this.databaseClient.query(
        'INSERT INTO schema_migrations (version) VALUES ($1)',
        [migrationFile],
      );
    }
  }
}
