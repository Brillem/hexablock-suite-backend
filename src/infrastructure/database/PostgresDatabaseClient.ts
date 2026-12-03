import { Pool, type QueryResultRow } from 'pg';
import type { ISQLDatabaseClient } from '../../adapters/persistence/sql/ISQLDatabaseClient.js';

export class PostgresDatabaseClient implements ISQLDatabaseClient {
  private readonly pool: Pool;

  constructor(connectionUrl: string) {
    const useSsl =
      connectionUrl.includes('sslmode=require') || process.env.NODE_ENV === 'production';

    this.pool = new Pool({
      connectionString: connectionUrl,
      max: 5,
      connectionTimeoutMillis: 10_000,
      ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
    });
  }

  async connect(): Promise<void> {
    const connection = await this.pool.connect();
    connection.release();
  }

  async disconnect(): Promise<void> {
    await this.pool.end();
  }

  async query<TRow>(sql: string, params?: readonly unknown[]): Promise<TRow[]> {
    const result = await this.pool.query<TRow & QueryResultRow>(sql, params ? [...params] : undefined);
    return result.rows;
  }
}
