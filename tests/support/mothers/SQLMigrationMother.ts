export class SQLMigrationMother {
  static initialSchemaVersion(): string {
    return '001_initial_schema.sql';
  }

  static allVersions(): string[] {
    return ['001_initial_schema.sql', '002_merge_best_tile.sql'];
  }
}
