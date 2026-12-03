import { ForbiddenError } from '../../domain/errors/ForbiddenError.js';
import { UnauthorizedError } from '../../domain/errors/UnauthorizedError.js';
import type { UserRole } from '../../domain/shared/UserRole.js';
import type { ICommandService } from '../ports/ICommandService.js';
import type { IAuthorizedCommand } from '../ports/IAuthorizedCommand.js';

export class AuthorizationCommandServiceDecorator<
  TCommand extends IAuthorizedCommand,
  TResult = void,
> implements ICommandService<TCommand, TResult>
{
  constructor(
    private readonly decoratee: ICommandService<TCommand, TResult>,
    private readonly allowedRoles: readonly UserRole[],
  ) {}

  execute(command: TCommand): Promise<TResult> {
    if (command.authContext === null) {
      throw new UnauthorizedError();
    }

    if (!this.allowedRoles.includes(command.authContext.role)) {
      throw new ForbiddenError();
    }

    return this.decoratee.execute(command);
  }
}
