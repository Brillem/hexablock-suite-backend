import { expect } from 'vitest';
import type { ILevelExistencePort } from '../../../src/application/ports/ILevelExistencePort.js';
import type { IProgressRepository } from '../../../src/application/ports/IProgressRepository.js';
import { GetAllProgressUseCase } from '../../../src/application/use-cases/GetAllProgressUseCase.js';
import type { GetAllProgressQuery } from '../../../src/application/use-cases/GetAllProgressQuery.js';
import { GetGameProgressUseCase } from '../../../src/application/use-cases/GetGameProgressUseCase.js';
import type { GetGameProgressQuery } from '../../../src/application/use-cases/GetGameProgressQuery.js';
import { SyncProgressUseCase } from '../../../src/application/use-cases/SyncProgressUseCase.js';
import type { ProgressEntry } from '../../../src/domain/progress/ProgressEntry.js';
import type { AnyProgressRecord } from '../../../src/domain/progress/ProgressRecord.js';
import { ScoreRecord } from '../../../src/domain/progress/ScoreRecord.js';
import type { GameId } from '../../../src/domain/shared/GameTypes.js';
import { ProgressMother } from '../mothers/ProgressMother.js';

export class ProgressUseCaseBuilder {
  private readonly existingLevels = new Set<string>();
  private readonly existenceCalls: Array<{ gameId: string; levelId: number }> = [];
  private readonly findCalls: Array<{ userId: string; gameId: GameId }> = [];
  private readonly readCalls: Array<{ userId: string; gameId?: GameId }> = [];
  private readonly storedRecords = new Map<string, AnyProgressRecord>();
  private readonly saveCalls: AnyProgressRecord[] = [];
  private actualResult: AnyProgressRecord | undefined;
  private actualError: unknown;
  private pendingGameId: GameId = 'lines';
  private pendingEntries: readonly ProgressEntry[] = [ProgressMother.scoreEntry()];
  private readResult: unknown;
  private readonly clockValue = new Date('2026-04-05T06:07:08.000Z');
  private readonly repository: IProgressRepository = {
    findAllByUser: async (userId) => {
      this.readCalls.push({ userId });
      return [...this.storedRecords.values()].filter((record) => record.getUserId() === userId);
    },
    findByUserAndGame: async (userId, gameId) => {
      this.findCalls.push({ userId, gameId });
      this.readCalls.push({ userId, gameId });
      return this.storedRecords.get(`${userId}:${gameId}`) ?? null;
    },
    save: async (record) => {
      this.saveCalls.push(record);
      this.storedRecords.set(`${record.getUserId()}:${record.getGameId()}`, record);
      return record;
    },
  };
  private readonly levelPort: ILevelExistencePort = {
    exists: async (gameId, levelId) => {
      this.existenceCalls.push({ gameId, levelId });
      return this.existingLevels.has(`${gameId}:${levelId}`);
    },
  };
  private readonly useCase = new SyncProgressUseCase(
    this.repository,
    this.levelPort,
    () => this.clockValue,
  );

  givenSync(gameId: GameId, ...entries: ProgressEntry[]): this {
    this.pendingGameId = gameId;
    this.pendingEntries = entries;
    return this;
  }

  givenLevelExists(gameId: 'fit' | 'sort', levelId: number): this {
    this.existingLevels.add(`${gameId}:${levelId}`);
    return this;
  }

  givenStoredRecord(record: AnyProgressRecord): this {
    this.storedRecords.set(`${record.getUserId()}:${record.getGameId()}`, record);
    return this;
  }

  async whenSyncing(): Promise<this> {
    try {
      this.actualResult = await this.useCase.execute({
        authContext: { userId: 'player-1', role: 'player' },
        gameId: this.pendingGameId,
        entries: this.pendingEntries,
      });
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenSyncReturnsRecord(): this {
    expect(this.actualResult).toBe(this.saveCalls[0]);
    return this;
  }

  thenErrorMatches(name: string, message: string): this {
    expect(this.actualError).toMatchObject({ name, message });
    return this;
  }

  thenNoSaveOccurred(): this {
    expect(this.saveCalls).toHaveLength(0);
    return this;
  }

  thenLoadedForUser(userId: string, gameId: GameId): this {
    expect(this.findCalls).toEqual([{ userId, gameId }]);
    return this;
  }

  thenSavedScoreIs(bestScore: number): this {
    const record = this.saveCalls[0];
    expect(record).toBeInstanceOf(ScoreRecord);
    expect(record?.getUserId()).toBe('player-1');
    expect((record as ScoreRecord).bestScore).toBe(bestScore);
    return this;
  }

  thenSavedBestTileIs(bestTile: number): this {
    expect((this.saveCalls[0] as ScoreRecord).bestTile).toBe(bestTile);
    return this;
  }

  thenSavedOnceAtInjectedTime(): this {
    expect(this.saveCalls).toHaveLength(1);
    const record = this.saveCalls[0];
    if (record instanceof ScoreRecord) {
      expect(record.achievedAt).toEqual(this.clockValue);
    } else {
      expect(record.levels[0]?.achievedAt).toEqual(this.clockValue);
    }
    expect(record.getUserId()).toBe('player-1');
    return this;
  }

  thenCheckedUniqueLevels(...levelIds: number[]): this {
    expect(this.existenceCalls.map((call) => call.levelId)).toEqual(levelIds);
    return this;
  }

  async whenReadingAll(query: GetAllProgressQuery): Promise<this> {
    this.readResult = await new GetAllProgressUseCase(this.repository).execute(query);
    return this;
  }

  async whenReadingGame(query: GetGameProgressQuery): Promise<this> {
    this.readResult = await new GetGameProgressUseCase(this.repository).execute(query);
    return this;
  }

  thenReadUsesUser(userId: string, gameId?: GameId): this {
    expect(this.readCalls[0]).toEqual(gameId === undefined ? { userId } : { userId, gameId });
    expect(this.readResult).toBeDefined();
    return this;
  }

  thenReadReturnsEmptyRecord(gameId: GameId): this {
    if (gameId === 'lines' || gameId === 'merge') {
      expect(this.readResult).toBeInstanceOf(ScoreRecord);
      expect((this.readResult as ScoreRecord).bestScore).toBeNull();
    } else {
      expect(this.readResult).toMatchObject({ levels: [] });
    }
    return this;
  }
}
