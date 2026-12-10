import type {
  ILevelFileSource,
  LevelFileEntry,
} from '../../../src/infrastructure/database/LevelSeeder.js';

export class FakeLevelFileSource implements ILevelFileSource {
  private readonly files: LevelFileEntry[] = [];
  readonly requestedDirectories: string[] = [];

  givenFile(filePath: string, content: string): void {
    this.files.push({ filePath, content });
  }

  async readJsonFiles(directory: string): Promise<LevelFileEntry[]> {
    this.requestedDirectories.push(directory);
    return this.files.map((entry) => ({ ...entry }));
  }
}
