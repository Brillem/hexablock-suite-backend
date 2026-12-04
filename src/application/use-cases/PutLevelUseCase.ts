import type { ICommandService } from '../ports/ICommandService.js';
import type { ILevelRepository } from '../ports/ILevelRepository.js';
import type { ILevelValidator } from '../../domain/levels/ILevelValidator.js';
import { StoredLevel } from '../../domain/levels/StoredLevel.js';
import type { PutLevelCommand } from './PutLevelCommand.js';
import type { PutLevelResult } from './PutLevelResult.js';

export class PutLevelUseCase<TConfig>
  implements ICommandService<PutLevelCommand<TConfig>, PutLevelResult<TConfig>>
{
  constructor(
    private readonly levelRepo: ILevelRepository,
    private readonly validators: ILevelValidator<unknown>[],
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(command: PutLevelCommand<TConfig>): Promise<PutLevelResult<TConfig>> {
    const validator = this.validators.find((candidate) => candidate.supports(command.gameId));
    if (!validator) {
      throw new Error(`No level validator is registered for game '${command.gameId}'.`);
    }
    validator.validate(command.board, command.config);

    const created = !(await this.levelRepo.exists(command.gameId, command.levelId));
    const level = new StoredLevel(
      command.gameId,
      command.levelId,
      command.order,
      command.board,
      command.config,
      this.now(),
    );
    return { level: await this.levelRepo.save(level), created };
  }
}
