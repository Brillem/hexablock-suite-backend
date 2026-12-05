import { expect } from 'vitest';
import { SQLLevelRepositoryAdapter } from '../../../src/adapters/persistence/sql/SQLLevelRepositoryAdapter.js';
import type { LevelGameId } from '../../../src/domain/shared/GameTypes.js';
import type { StoredLevel } from '../../../src/domain/levels/StoredLevel.js';
import type { ILevelRepository } from '../../../src/application/ports/ILevelRepository.js';
import { FakeSQLDatabaseClient } from '../fakes/FakeSQLDatabaseClient.js';
import { LevelMother } from '../mothers/LevelMother.js';

interface TestLevelRow {
  game_id: string;
  level_id: number;
  level_order: number;
  board: unknown;
  config: unknown;
  updated_at: Date | string;
}

function rowFrom(level: StoredLevel): TestLevelRow {
  return {
    game_id: level.gameId,
    level_id: level.levelId,
    level_order: level.order,
    board: JSON.parse(JSON.stringify(level.board)) as unknown,
    config: level.config,
    updated_at: level.updatedAt,
  };
}

export class SQLLevelRepositoryAdapterBuilder {
  private readonly databaseClient = new FakeSQLDatabaseClient();
  private actualLevels: StoredLevel[] | undefined;
  private actualLevel: StoredLevel | null | undefined;
  private actualExists: boolean | undefined;
  private actualSavedLevel: StoredLevel | undefined;
  private expectedLevels: StoredLevel[] = [];
  private expectedSavedLevel: StoredLevel | undefined;
  private actualError: unknown;

  givenLevelRows(...levels: StoredLevel[]): this {
    this.expectedLevels = levels;
    this.databaseClient.givenQueryReturns(levels.map(rowFrom));
    return this;
  }

  givenOrderedFitLevelRows(): this {
    return this.givenLevelRows(
      LevelMother.fitLevel({ levelId: 10, order: 2 }),
      LevelMother.fitLevel({ levelId: 11, order: 1 }),
    );
  }

  givenSingleFitLevelRow(): this {
    return this.givenLevelRows(LevelMother.fitLevel({ levelId: 1 }));
  }

  givenNoLevelRows(): this {
    this.expectedLevels = [];
    this.databaseClient.givenQueryReturns([]);
    return this;
  }

  givenLevelExistsRow(exists: boolean): this {
    this.databaseClient.givenQueryReturns([{ exists }]);
    return this;
  }

  givenDatabaseRejects(error: unknown): this {
    this.databaseClient.givenQueryRejects(error);
    return this;
  }

  buildRepository(): ILevelRepository {
    return new SQLLevelRepositoryAdapter(this.databaseClient);
  }

  async whenLevelsAreFoundByGame(
    gameId: LevelGameId = 'fit',
    updatedSince?: Date,
  ): Promise<this> {
    try {
      this.actualLevels = await this.buildRepository().findByGame(gameId, updatedSince);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenLevelIsFoundById(gameId = 'fit' as const, levelId = 1): Promise<this> {
    try {
      this.actualLevel = await this.buildRepository().findById(gameId, levelId);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenLevelExistenceIsChecked(gameId = 'fit' as const, levelId = 1): Promise<this> {
    try {
      this.actualExists = await this.buildRepository().exists(gameId, levelId);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenLevelIsSaved(level: StoredLevel = LevelMother.fitLevel()): Promise<this> {
    this.expectedSavedLevel = level;
    this.databaseClient.givenQuerySequence([rowFrom(level)]);
    try {
      this.actualSavedLevel = await this.buildRepository().save(level);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenSaveReturnsNoRows(): Promise<this> {
    const level = LevelMother.fitLevel();
    this.expectedSavedLevel = level;
    this.databaseClient.givenQuerySequence< TestLevelRow >([]);
    try {
      this.actualSavedLevel = await this.buildRepository().save(level);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenReturnsLevels(...levels: StoredLevel[]): this {
    expect(this.actualLevels?.map((level) => ({ key: level.getKey(), order: level.order }))).toEqual(
      levels.map((level) => ({ key: level.getKey(), order: level.order })),
    );
    return this;
  }

  thenReturnsConfiguredLevels(): this {
    return this.thenReturnsLevels(...this.expectedLevels);
  }

  thenReturnsLevel(level: StoredLevel): this {
    expect(this.actualLevel?.getKey()).toBe(level.getKey());
    expect(this.actualLevel?.config).toEqual(level.config);
    return this;
  }

  thenReturnsConfiguredLevel(): this {
    const level = this.expectedLevels[0];
    if (!level) {
      throw new Error('A configured level row is required for this assertion.');
    }
    return this.thenReturnsLevel(level);
  }

  thenLevelDoesNotExist(): this {
    expect(this.actualLevel).toBeNull();
    return this;
  }

  thenExistenceIs(expected: boolean): this {
    expect(this.actualExists).toBe(expected);
    return this;
  }

  thenSavedLevelMatchesConfiguredLevel(): this {
    const level = this.expectedSavedLevel;
    if (!level) {
      throw new Error('A configured saved level is required for this assertion.');
    }
    expect(this.actualSavedLevel?.getKey()).toBe(level.getKey());
    expect(this.actualSavedLevel?.config).toEqual(level.config);
    return this;
  }

  thenListQueryFiltersStrictlyAfter(updatedSince: Date): this {
    expect(this.databaseClient.queries[0]?.sql).toContain('updated_at > $2');
    expect(this.databaseClient.queries[0]?.params).toEqual(['fit', updatedSince]);
    return this;
  }

  thenSaveUsesParameterizedUpsert(): this {
    const query = this.databaseClient.queries[0];
    expect(query?.sql).toContain('ON CONFLICT (game_id, level_id) DO UPDATE');
    expect(query?.sql).toContain('updated_at = EXCLUDED.updated_at');
    expect(query?.params).toHaveLength(6);
    return this;
  }

  thenSaveFailureIsExplicit(): this {
    expect(this.actualError).toBeInstanceOf(Error);
    expect((this.actualError as Error).message).toBe(
      'The database did not return the saved level.',
    );
    return this;
  }

  thenDatabaseErrorWasPropagated(error: Error): this {
    expect(this.actualError).toBe(error);
    return this;
  }
}
