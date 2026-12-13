import type { ICommandService } from '../ports/ICommandService.js';
import type { ILevelExistencePort } from '../ports/ILevelExistencePort.js';
import type { IProgressRepository } from '../ports/IProgressRepository.js';
import { EntryTypeMismatchError } from '../../domain/errors/EntryTypeMismatchError.js';
import { LevelNotFoundError } from '../../domain/errors/LevelNotFoundError.js';
import { UnauthorizedError } from '../../domain/errors/UnauthorizedError.js';
import { FitRecord } from '../../domain/progress/FitRecord.js';
import type { AnyProgressRecord } from '../../domain/progress/ProgressRecord.js';
import { ScoreRecord } from '../../domain/progress/ScoreRecord.js';
import { SortRecord } from '../../domain/progress/SortRecord.js';
import type { GameId } from '../../domain/shared/GameTypes.js';
import type { SyncProgressCommand } from './SyncProgressCommand.js';

function isValidEntryType(gameId: GameId, entry: SyncProgressCommand['entries'][number]): boolean {
  return (entry.type === 'score' && (gameId === 'lines' || gameId === 'merge'))
    || (entry.type === 'levelRated' && gameId === 'fit')
    || (entry.type === 'levelCompleted' && gameId === 'sort');
}

export class SyncProgressUseCase
  implements ICommandService<SyncProgressCommand, AnyProgressRecord>
{
  constructor(
    private readonly progressRepository: IProgressRepository,
    private readonly levelExistence: ILevelExistencePort,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(command: SyncProgressCommand): Promise<AnyProgressRecord> {
    for (const entry of command.entries) {
      if (!isValidEntryType(command.gameId, entry)) {
        throw new EntryTypeMismatchError(
          `Entry type '${entry.type}' is not valid for game '${command.gameId}'.`,
        );
      }
      if (entry.type === 'score' && entry.bestTile !== undefined && command.gameId !== 'merge') {
        throw new EntryTypeMismatchError(
          `Field 'bestTile' is not valid for game '${command.gameId}'.`,
        );
      }
    }

    if (command.gameId === 'fit' || command.gameId === 'sort') {
      const levelIds = [...new Set(
        command.entries.flatMap((entry) => entry.type === 'score' ? [] : [entry.levelId]),
      )];
      for (const levelId of levelIds) {
        if (!(await this.levelExistence.exists(command.gameId, levelId))) {
          throw new LevelNotFoundError(
            `Level '${command.gameId}-${levelId}' does not exist.`,
          );
        }
      }
    }

    if (!command.authContext) {
      throw new UnauthorizedError();
    }
    const userId = command.authContext.userId;
    const record = await this.progressRepository.findByUserAndGame(userId, command.gameId)
      ?? this.emptyRecord(userId, command.gameId);
    record.merge(command.entries, this.now());
    return this.progressRepository.save(record);
  }

  private emptyRecord(userId: string, gameId: GameId): AnyProgressRecord {
    if (gameId === 'lines' || gameId === 'merge') {
      return new ScoreRecord(userId, gameId);
    }
    return gameId === 'fit' ? new FitRecord(userId) : new SortRecord(userId);
  }
}
