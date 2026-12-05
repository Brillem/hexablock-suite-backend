import type { ICommandService } from '../ports/ICommandService.js';
import type { ILevelRepository } from '../ports/ILevelRepository.js';
import { LevelNotFoundError } from '../../domain/errors/LevelNotFoundError.js';
import type { StoredLevel } from '../../domain/levels/StoredLevel.js';
import type { GetLevelQuery } from './GetLevelQuery.js';

export class GetLevelUseCase implements ICommandService<GetLevelQuery, StoredLevel> {
  constructor(private readonly levelRepo: ILevelRepository) {}

  async execute(query: GetLevelQuery): Promise<StoredLevel> {
    const level = await this.levelRepo.findById(query.gameId, query.levelId);
    if (level === null) {
      throw new LevelNotFoundError(`Level '${query.gameId}-${query.levelId}' does not exist.`);
    }
    return level;
  }
}
