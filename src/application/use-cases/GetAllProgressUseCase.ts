import type { ICommandService } from '../ports/ICommandService.js';
import type { IProgressRepository } from '../ports/IProgressRepository.js';
import { UnauthorizedError } from '../../domain/errors/UnauthorizedError.js';
import type { AnyProgressRecord } from '../../domain/progress/ProgressRecord.js';
import type { GetAllProgressQuery } from './GetAllProgressQuery.js';

export class GetAllProgressUseCase
  implements ICommandService<GetAllProgressQuery, AnyProgressRecord[]>
{
  constructor(private readonly progressRepository: IProgressRepository) {}

  execute(query: GetAllProgressQuery): Promise<AnyProgressRecord[]> {
    if (!query.authContext) {
      throw new UnauthorizedError();
    }
    return this.progressRepository.findAllByUser(query.authContext.userId);
  }
}
