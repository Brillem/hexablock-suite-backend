import type { ICommandService } from '../ports/ICommandService.js';
import type { IProgressRepository } from '../ports/IProgressRepository.js';
import { UnauthorizedError } from '../../domain/errors/UnauthorizedError.js';
import { FitRecord } from '../../domain/progress/FitRecord.js';
import type { AnyProgressRecord } from '../../domain/progress/ProgressRecord.js';
import { ScoreRecord } from '../../domain/progress/ScoreRecord.js';
import { SortRecord } from '../../domain/progress/SortRecord.js';
import type { GetGameProgressQuery } from './GetGameProgressQuery.js';

export class GetGameProgressUseCase
  implements ICommandService<GetGameProgressQuery, AnyProgressRecord>
{
  constructor(private readonly progressRepository: IProgressRepository) {}

  async execute(query: GetGameProgressQuery): Promise<AnyProgressRecord> {
    if (!query.authContext) {
      throw new UnauthorizedError();
    }
    const record = await this.progressRepository.findByUserAndGame(
      query.authContext.userId,
      query.gameId,
    );
    if (record) {
      return record;
    }
    if (query.gameId === 'lines' || query.gameId === 'merge') {
      return new ScoreRecord(query.authContext.userId, query.gameId);
    }
    return query.gameId === 'fit'
      ? new FitRecord(query.authContext.userId)
      : new SortRecord(query.authContext.userId);
  }
}
