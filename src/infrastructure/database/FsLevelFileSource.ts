import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type { ILevelFileSource, LevelFileEntry } from './LevelSeeder.js';

const IGNORED_FILENAMES = new Set(['index.json']);

export class FsLevelFileSource implements ILevelFileSource {
  async readJsonFiles(directory: string): Promise<LevelFileEntry[]> {
    const filePaths = await this.collectJsonFilePaths(directory);
    const entries: LevelFileEntry[] = [];

    for (const filePath of filePaths) {
      const content = await readFile(filePath, 'utf8');
      entries.push({ filePath, content });
    }

    return entries;
  }

  private async collectJsonFilePaths(directory: string): Promise<string[]> {
    const entries = await readdir(directory, { withFileTypes: true });
    const sortedEntries = entries.slice().sort((left, right) => left.name.localeCompare(right.name));
    const collected: string[] = [];

    for (const entry of sortedEntries) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        const nestedPaths = await this.collectJsonFilePaths(fullPath);
        collected.push(...nestedPaths);
      } else if (
        entry.isFile() &&
        entry.name.endsWith('.json') &&
        !IGNORED_FILENAMES.has(entry.name)
      ) {
        collected.push(fullPath);
      }
    }

    return collected;
  }
}
