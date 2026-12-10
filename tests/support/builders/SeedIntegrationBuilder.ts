import 'dotenv/config';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { expect } from 'vitest';
import { SQLLevelRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import { AuthorizationCommandServiceDecorator } from '../../../src/application/aspects/AuthorizationCommandServiceDecorator.js';
import { PutLevelUseCase } from '../../../src/application/use-cases/PutLevelUseCase.js';
import { FitLevelValidator } from '../../../src/domain/levels/FitLevelValidator.js';
import { SortLevelValidator } from '../../../src/domain/levels/SortLevelValidator.js';
import { FsLevelFileSource } from '../../../src/infrastructure/database/FsLevelFileSource.js';
import {
  LevelSeeder,
  type SeedSummary,
} from '../../../src/infrastructure/database/LevelSeeder.js';
import { MigrationRunner } from '../../../src/infrastructure/database/MigrationRunner.js';
import { PostgresDatabaseClient } from '../../../src/infrastructure/database/PostgresDatabaseClient.js';
import { LevelMother } from '../mothers/LevelMother.js';

interface TrackedLevel {
  readonly gameId: 'fit' | 'sort';
  readonly levelId: number;
}

export class SeedIntegrationBuilder {
  private readonly trackedLevels = new Map<string, TrackedLevel>();
  private readonly tempDirectories: string[] = [];
  private readonly levelRepository: SQLLevelRepositoryAdapter;
  private readonly seeder: LevelSeeder;
  private activeSeedDirectory: string | undefined;
  private latestSummary: SeedSummary | undefined;
  private latestDatabaseCount: number | undefined;

  private constructor(private readonly databaseClient: PostgresDatabaseClient) {
    this.levelRepository = new SQLLevelRepositoryAdapter(databaseClient);
    const putLevelUseCase = new PutLevelUseCase<unknown>(this.levelRepository, [
      new FitLevelValidator(),
      new SortLevelValidator(),
    ]);
    const putLevelService = new AuthorizationCommandServiceDecorator(putLevelUseCase, ['admin']);
    this.seeder = new LevelSeeder(new FsLevelFileSource(), putLevelService);
  }

  static async create(): Promise<SeedIntegrationBuilder> {
    const connectionUrl = process.env.DATABASE_URL;
    if (!connectionUrl) {
      throw new Error('DATABASE_URL must be set to run PostgreSQL seed integration tests.');
    }

    const databaseClient = new PostgresDatabaseClient(connectionUrl);
    try {
      await databaseClient.connect();
      const versionRows = await databaseClient.query<{ server_version_num: string }>(
        'SELECT current_setting($1) AS server_version_num',
        ['server_version_num'],
      );
      const majorVersion = Math.floor(Number(versionRows[0]?.server_version_num) / 10000);
      if (majorVersion !== 16) {
        throw new Error(
          `Integration tests require PostgreSQL 16; found major version ${majorVersion}.`,
        );
      }
      await new MigrationRunner(databaseClient).run();
    } catch (error) {
      await databaseClient.disconnect();
      throw error;
    }

    return new SeedIntegrationBuilder(databaseClient);
  }

  async close(): Promise<void> {
    await this.databaseClient.disconnect();
  }

  async givenSeedDirectoryWithFitAndSortLevels(options?: {
    includeIndexJson?: boolean;
  }): Promise<this> {
    const tempDir = await mkdtemp(path.join(os.tmpdir(), 'hexablock-seed-test-'));
    this.tempDirectories.push(tempDir);
    this.activeSeedDirectory = tempDir;

    const fitDir = path.join(tempDir, 'fit');
    const sortDir = path.join(tempDir, 'sort');
    await mkdir(fitDir, { recursive: true });
    await mkdir(sortDir, { recursive: true });

    const fitLevel = LevelMother.fitRequest({ order: 1 });
    const sortLevel = LevelMother.sortRequest({ order: 1 });

    this.trackedLevels.set(`fit:${fitLevel.levelId}`, {
      gameId: 'fit',
      levelId: fitLevel.levelId,
    });
    this.trackedLevels.set(`sort:${sortLevel.levelId}`, {
      gameId: 'sort',
      levelId: sortLevel.levelId,
    });

    await writeFile(
      path.join(fitDir, `${fitLevel.levelId}.json`),
      JSON.stringify(fitLevel, null, 2),
      'utf8',
    );
    await writeFile(
      path.join(sortDir, `${sortLevel.levelId}.json`),
      JSON.stringify(sortLevel, null, 2),
      'utf8',
    );

    if (options?.includeIndexJson) {
      await writeFile(
        path.join(tempDir, 'index.json'),
        JSON.stringify({ fit: [fitLevel.levelId], sort: [sortLevel.levelId] }, null, 2),
        'utf8',
      );
    }

    return this;
  }

  async whenSeedingDirectory(): Promise<this> {
    if (!this.activeSeedDirectory) {
      throw new Error('A seed directory must be prepared before running the seeder.');
    }

    this.latestSummary = await this.seeder.seedFromDirectory(this.activeSeedDirectory);
    this.latestDatabaseCount = await this.countTrackedLevelsInDatabase();
    return this;
  }

  thenSummaryIs(expected: SeedSummary): this {
    expect(this.latestSummary).toEqual(expected);
    return this;
  }

  thenTrackedDatabaseCountIs(expectedCount: number): this {
    expect(this.latestDatabaseCount).toBe(expectedCount);
    return this;
  }

  async thenAllTrackedLevelsExistInDatabase(): Promise<this> {
    for (const tracked of this.trackedLevels.values()) {
      const stored = await this.levelRepository.findById(tracked.gameId, tracked.levelId);
      expect(stored).not.toBeNull();
      expect(stored?.gameId).toBe(tracked.gameId);
      expect(stored?.levelId).toBe(tracked.levelId);
    }
    return this;
  }

  async cleanup(): Promise<void> {
    const directories = this.tempDirectories.splice(0, this.tempDirectories.length);
    for (const dir of directories) {
      await rm(dir, { recursive: true, force: true });
    }
    this.activeSeedDirectory = undefined;
    this.latestSummary = undefined;
    this.latestDatabaseCount = undefined;

    const levels = Array.from(this.trackedLevels.values());
    if (levels.length === 0) {
      return;
    }

    const gameIds = levels.map(({ gameId }) => gameId);
    const levelIds = levels.map(({ levelId }) => levelId);
    await this.databaseClient.query(
      `DELETE FROM levels
       WHERE (game_id, level_id) IN (
         SELECT * FROM unnest($1::text[], $2::integer[])
       )`,
      [gameIds, levelIds],
    );

    const remainingCount = await this.countTrackedLevelsInDatabase();
    expect(remainingCount).toBe(0);
    this.trackedLevels.clear();
  }

  private async countTrackedLevelsInDatabase(): Promise<number> {
    const levels = Array.from(this.trackedLevels.values());
    if (levels.length === 0) {
      return 0;
    }

    const gameIds = levels.map(({ gameId }) => gameId);
    const levelIds = levels.map(({ levelId }) => levelId);
    const rows = await this.databaseClient.query<{ count: number }>(
      `SELECT COUNT(*)::int AS count
       FROM levels
       WHERE (game_id, level_id) IN (
         SELECT * FROM unnest($1::text[], $2::integer[])
       )`,
      [gameIds, levelIds],
    );
    return rows[0]?.count ?? 0;
  }
}
