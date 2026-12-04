import type { ICommandService } from '../ports/ICommandService.js';
import type { ILevelRepository } from '../ports/ILevelRepository.js';
import type { StoredLevel } from '../../domain/levels/StoredLevel.js';
import type { ListLevelsQuery } from './ListLevelsQuery.js';

export class ListLevelsUseCase implements ICommandService<ListLevelsQuery, StoredLevel[]> {
  constructor(private readonly levelRepo: ILevelRepository) {}

  execute(query: ListLevelsQuery): Promise<StoredLevel[]> {
    return this.levelRepo.findByGame(query.gameId, query.updatedSince);
  }
}
