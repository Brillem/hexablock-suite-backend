export interface ISQLDatabaseClient {
  query<TRow>(sql: string, params?: readonly unknown[]): Promise<TRow[]>;
}
