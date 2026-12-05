import type { ICommandService } from '../../application/ports/ICommandService.js';
import type { AuthPrincipal } from '../../application/security/AuthPrincipal.js';
import type { GetAllProgressQuery } from '../../application/use-cases/GetAllProgressQuery.js';
import type { GetGameProgressQuery } from '../../application/use-cases/GetGameProgressQuery.js';
import type { SyncProgressCommand } from '../../application/use-cases/SyncProgressCommand.js';
import type { ProgressEntry } from '../../domain/progress/ProgressEntry.js';
import type { AnyProgressRecord } from '../../domain/progress/ProgressRecord.js';
import type { GameId } from '../../domain/shared/GameTypes.js';
import type { ProgressRecordDto } from '../dtos/ProgressRecordDto.js';
import { ProgressMapper } from '../mappers/ProgressMapper.js';

export class ProgressController {
  constructor(
    private readonly getAllProgressService: ICommandService<GetAllProgressQuery, AnyProgressRecord[]>,
    private readonly getGameProgressService: ICommandService<GetGameProgressQuery, AnyProgressRecord>,
    private readonly syncProgressService: ICommandService<SyncProgressCommand, AnyProgressRecord>,
  ) {}

  async getAll(principal: AuthPrincipal): Promise<ProgressRecordDto[]> {
    const records = await this.getAllProgressService.execute({ authContext: principal });
    return records.map((record) => ProgressMapper.toResponse(record));
  }

  async getGame(gameId: GameId, principal: AuthPrincipal): Promise<ProgressRecordDto> {
    const record = await this.getGameProgressService.execute({
      authContext: principal,
      gameId,
    });
    return ProgressMapper.toResponse(record);
  }

  async sync(
    gameId: GameId,
    entries: readonly ProgressEntry[],
    principal: AuthPrincipal,
  ): Promise<ProgressRecordDto> {
    const record = await this.syncProgressService.execute({
      authContext: principal,
      gameId,
      entries,
    });
    return ProgressMapper.toResponse(record);
  }
}
