import { expect, vi } from 'vitest';
import type { ILevelRepository } from '../../../src/application/ports/ILevelRepository.js';
import { GetLevelUseCase } from '../../../src/application/use-cases/GetLevelUseCase.js';
import type { GetLevelQuery } from '../../../src/application/use-cases/GetLevelQuery.js';
import { ListLevelsUseCase } from '../../../src/application/use-cases/ListLevelsUseCase.js';
import type { ListLevelsQuery } from '../../../src/application/use-cases/ListLevelsQuery.js';
import { PutLevelUseCase } from '../../../src/application/use-cases/PutLevelUseCase.js';
import type { PutLevelCommand } from '../../../src/application/use-cases/PutLevelCommand.js';
import type { PutLevelResult } from '../../../src/application/use-cases/PutLevelResult.js';
import type { FitLevelConfig } from '../../../src/domain/levels/FitLevelConfig.js';
import { FitLevelValidator } from '../../../src/domain/levels/FitLevelValidator.js';
import type { ILevelValidator } from '../../../src/domain/levels/ILevelValidator.js';
import { SortLevelValidator } from '../../../src/domain/levels/SortLevelValidator.js';
import type { SortLevelConfig } from '../../../src/domain/levels/SortLevelConfig.js';
import type { StoredLevel } from '../../../src/domain/levels/StoredLevel.js';
import { LevelMother } from '../mothers/LevelMother.js';

type LevelConfig = FitLevelConfig | SortLevelConfig;

export class LevelUseCaseBuilder {
  private readonly findByGame = vi.fn<ILevelRepository['findByGame']>();
  private readonly findById = vi.fn<ILevelRepository['findById']>();
  private readonly exists = vi.fn<ILevelRepository['exists']>();
  private readonly levelRepository: ILevelRepository = {
    findByGame: (gameId, updatedSince) => this.findByGame(gameId, updatedSince),
    findById: (gameId, levelId) => this.findById(gameId, levelId),
    exists: (gameId, levelId) => this.exists(gameId, levelId),
    save: async <TConfig>(level: StoredLevel<TConfig>) => level,
  };
  private readonly validators: ILevelValidator<unknown>[] = [
    new FitLevelValidator(),
    new SortLevelValidator(),
  ];
  private readonly fixedNow = new Date('2026-02-03T04:05:06.000Z');
  private expectedLevel: StoredLevel | undefined;
  private expectedLevels: StoredLevel[] = [];
  private actualPutCommand: PutLevelCommand<FitLevelConfig> | undefined;
  private actualLevels: StoredLevel[] | undefined;
  private actualLevel: StoredLevel | undefined;
  private actualPutResult: PutLevelResult<LevelConfig> | undefined;
  private actualError: unknown;

  givenLevelsInRepository(...levels: StoredLevel[]): this {
    this.expectedLevels = levels;
    this.findByGame.mockResolvedValue(levels);
    return this;
  }

  givenTwoLevelsInRepository(): this {
    return this.givenLevelsInRepository(
      LevelMother.fitLevel({ order: 2 }),
      LevelMother.fitLevel({ order: 1 }),
    );
  }

  async whenListingLevels(query: ListLevelsQuery = { gameId: 'fit' }): Promise<this> {
    try {
      this.actualLevels = await new ListLevelsUseCase(this.levelRepository).execute(query);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  givenLevelExists(level: StoredLevel = LevelMother.fitLevel()): this {
    this.expectedLevel = level;
    this.findById.mockResolvedValue(level);
    return this;
  }

  givenLevelDoesNotExist(): this {
    this.expectedLevel = undefined;
    this.findById.mockResolvedValue(null);
    return this;
  }

  async whenGettingLevel(query: GetLevelQuery = { gameId: 'fit', levelId: 1 }): Promise<this> {
    try {
      this.actualLevel = await new GetLevelUseCase(this.levelRepository).execute(query);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  givenFitLevelCanBeCreated(): this {
    this.exists.mockResolvedValue(false);
    return this;
  }

  givenFitLevelAlreadyExists(): this {
    this.exists.mockResolvedValue(true);
    return this;
  }

  async whenPuttingFitLevel(
    command: PutLevelCommand<FitLevelConfig> = LevelMother.fitCommand(),
  ): Promise<this> {
    this.actualPutCommand = command;
    try {
      const useCase = new PutLevelUseCase<LevelConfig>(
        this.levelRepository,
        this.validators,
        () => this.fixedNow,
      );
      this.actualPutResult = await useCase.execute(command);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  async whenPuttingInvalidFitLevel(): Promise<this> {
    const command = LevelMother.fitCommand();
    const invalidCommand: PutLevelCommand<FitLevelConfig> = {
      ...command,
      config: { ...command.config, maxMoves: [3, 3, 8] },
    };
    return this.whenPuttingFitLevel(invalidCommand);
  }

  thenFindByGameWasCalledWith(gameId: 'fit' | 'sort', updatedSince?: Date): this {
    expect(this.findByGame).toHaveBeenCalledWith(gameId, updatedSince);
    return this;
  }

  thenExistenceWasCheckedFor(gameId: 'fit' | 'sort', levelId: number): this {
    expect(this.exists).toHaveBeenCalledWith(gameId, levelId);
    return this;
  }

  thenExistenceWasCheckedForPutLevel(): this {
    expect(this.actualPutCommand).toBeDefined();
    expect(this.exists).toHaveBeenCalledWith(
      this.actualPutCommand?.gameId,
      this.actualPutCommand?.levelId,
    );
    return this;
  }

  thenExistenceWasNotChecked(): this {
    expect(this.exists).not.toHaveBeenCalled();
    return this;
  }

  thenListsLevels(...levels: StoredLevel[]): this {
    expect(this.actualLevels).toEqual(levels);
    return this;
  }

  thenListsConfiguredLevels(): this {
    expect(this.actualLevels).toEqual(this.expectedLevels);
    return this;
  }

  thenReturnsLevel(level: StoredLevel): this {
    expect(this.actualLevel).toEqual(level);
    return this;
  }

  thenReturnsConfiguredLevel(): this {
    expect(this.actualLevel).toEqual(this.expectedLevel);
    return this;
  }
  thenLevelNotFound(): this {
    expect(this.actualError).toMatchObject({
      code: 'LEVEL_NOT_FOUND',
      message: "Level 'fit-1' does not exist.",
    });
    return this;
  }

  thenLevelWasCreatedAt(date: Date): this {
    expect(this.actualPutResult?.created).toBe(true);
    expect(this.actualPutResult?.level.updatedAt).toEqual(date);
    return this;
  }

  thenLevelWasReplaced(): this {
    expect(this.actualPutResult?.created).toBe(false);
    return this;
  }

  thenValidationFailedFor(field: string): this {
    expect(this.actualError).toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(
      (this.actualError as { details?: Array<{ field: string }> }).details?.map(({ field }) => field),
    ).toContain(field);
    return this;
  }
}
