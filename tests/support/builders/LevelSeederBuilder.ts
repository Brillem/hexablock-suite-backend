import { expect } from 'vitest';
import { AuthorizationCommandServiceDecorator } from '../../../src/application/aspects/AuthorizationCommandServiceDecorator.js';
import type { ILevelRepository } from '../../../src/application/ports/ILevelRepository.js';
import { PutLevelUseCase } from '../../../src/application/use-cases/PutLevelUseCase.js';
import { FitLevelValidator } from '../../../src/domain/levels/FitLevelValidator.js';
import { SortLevelValidator } from '../../../src/domain/levels/SortLevelValidator.js';
import type { StoredLevel } from '../../../src/domain/levels/StoredLevel.js';
import type { LevelGameId } from '../../../src/domain/shared/GameTypes.js';
import {
  LevelSeeder,
  type SeedSummary,
} from '../../../src/infrastructure/database/LevelSeeder.js';
import { FakeLevelFileSource } from '../fakes/FakeLevelFileSource.js';
import { LevelMother } from '../mothers/LevelMother.js';

class InMemoryLevelRepository implements ILevelRepository {
  private readonly levels = new Map<string, StoredLevel<unknown>>();

  givenLevel(level: StoredLevel): void {
    this.levels.set(level.getKey(), level);
  }

  async findByGame(gameId: LevelGameId, updatedSince?: Date): Promise<StoredLevel[]> {
    return Array.from(this.levels.values())
      .filter(
        (level) =>
          level.gameId === gameId &&
          (updatedSince === undefined || level.updatedAt.getTime() > updatedSince.getTime()),
      )
      .sort((left, right) => left.order - right.order) as StoredLevel[];
  }

  async findById(gameId: LevelGameId, levelId: number): Promise<StoredLevel | null> {
    return (this.levels.get(`${gameId}-${levelId}`) as StoredLevel | undefined) ?? null;
  }

  async exists(gameId: LevelGameId, levelId: number): Promise<boolean> {
    return this.levels.has(`${gameId}-${levelId}`);
  }

  async save<TConfig>(level: StoredLevel<TConfig>): Promise<StoredLevel<TConfig>> {
    this.levels.set(level.getKey(), level);
    return level;
  }

  count(): number {
    return this.levels.size;
  }
}

export class LevelSeederBuilder {
  private readonly fileSource = new FakeLevelFileSource();
  private readonly levelRepository = new InMemoryLevelRepository();
  private actualSummary: SeedSummary | undefined;
  private actualError: unknown;

  givenExistingFitLevelInRepository(levelId: number): this {
    this.levelRepository.givenLevel(LevelMother.fitLevel({ levelId, order: 1 }));
    return this;
  }

  givenValidFitLevelFile(filePath: string, levelId?: number): this {
    const dto = LevelMother.fitRequest(levelId === undefined ? {} : { levelId });
    this.fileSource.givenFile(filePath, JSON.stringify(dto));
    return this;
  }

  givenValidSortLevelFile(filePath: string, levelId?: number): this {
    const dto = LevelMother.sortRequest(levelId === undefined ? {} : { levelId });
    this.fileSource.givenFile(filePath, JSON.stringify(dto));
    return this;
  }

  givenLevelFileRejectedByMapper(filePath: string): this {
    const dto = LevelMother.fitRequest();
    this.fileSource.givenFile(
      filePath,
      JSON.stringify({ ...dto, schemaVersion: 2 }),
    );
    return this;
  }

  givenLevelFileRejectedByUseCase(filePath: string): this {
    const dto = LevelMother.fitRequest();
    this.fileSource.givenFile(
      filePath,
      JSON.stringify({
        ...dto,
        fit: {
          ...dto.fit,
          scoring: {
            ...dto.fit.scoring,
            maxMoves: [5, 5, 8],
          },
        },
      }),
    );
    return this;
  }

  givenMalformedJsonFile(filePath: string): this {
    this.fileSource.givenFile(filePath, '{ invalid json');
    return this;
  }

  async whenSeeding(directory = 'seeds/levels'): Promise<void> {
    this.actualSummary = undefined;
    this.actualError = undefined;

    const putLevelUseCase = new PutLevelUseCase<unknown>(
      this.levelRepository,
      [new FitLevelValidator(), new SortLevelValidator()],
      () => new Date('2026-12-09T00:00:00.000Z'),
    );
    const authorizedPutLevel = new AuthorizationCommandServiceDecorator(putLevelUseCase, ['admin']);
    const seeder = new LevelSeeder(this.fileSource, authorizedPutLevel);

    try {
      this.actualSummary = await seeder.seedFromDirectory(directory);
    } catch (error: unknown) {
      this.actualError = error;
    }
  }

  thenSummaryIs(expected: SeedSummary): this {
    expect(this.actualError).toBeUndefined();
    expect(this.actualSummary).toEqual(expected);
    return this;
  }

  thenStoredLevelCountIs(expectedCount: number): this {
    expect(this.levelRepository.count()).toBe(expectedCount);
    return this;
  }

  thenErrorIncludesFilePath(filePath: string): this {
    expect(this.actualSummary).toBeUndefined();
    expect(this.actualError).toBeInstanceOf(Error);
    expect((this.actualError as Error).message).toContain(filePath);
    return this;
  }

  thenRequestedDirectoryWas(directory: string): this {
    expect(this.fileSource.requestedDirectories).toContain(directory);
    return this;
  }
}
