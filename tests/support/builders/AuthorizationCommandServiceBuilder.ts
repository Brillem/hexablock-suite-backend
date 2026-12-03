import { expect } from 'vitest';
import type { AuthPrincipal } from '../../../src/application/security/AuthPrincipal.js';
import { AuthorizationCommandServiceDecorator } from '../../../src/application/aspects/AuthorizationCommandServiceDecorator.js';
import type { ICommandService } from '../../../src/application/ports/ICommandService.js';
import type { IAuthorizedCommand } from '../../../src/application/ports/IAuthorizedCommand.js';
import type { UserRole } from '../../../src/domain/shared/UserRole.js';
import { ForbiddenError } from '../../../src/domain/errors/ForbiddenError.js';
import { UnauthorizedError } from '../../../src/domain/errors/UnauthorizedError.js';
import { AuthPrincipalMother } from '../mothers/AuthPrincipalMother.js';

interface TestCommand extends IAuthorizedCommand {
  readonly id: string;
}

export class AuthorizationCommandServiceBuilder {
  private readonly receivedCommands: TestCommand[] = [];
  private readonly decoratee: ICommandService<TestCommand, string> = {
    execute: async (command) => {
      this.receivedCommands.push(command);
      return 'completed';
    },
  };
  private command: TestCommand = {
    id: 'command-1',
    authContext: AuthPrincipalMother.admin(),
  };
  private allowedRoles: readonly UserRole[] = ['admin'];
  private actualResult: string | undefined;
  private actualError: unknown;

  givenAuthenticatedCommand(principal: AuthPrincipal): this {
    this.command = { id: 'command-1', authContext: principal };
    return this;
  }

  givenAdminCommand(): this {
    return this.givenAuthenticatedCommand(AuthPrincipalMother.admin());
  }

  givenPlayerCommand(): this {
    return this.givenAuthenticatedCommand(AuthPrincipalMother.player());
  }

  givenUnauthenticatedCommand(): this {
    this.command = { id: 'command-1', authContext: null };
    return this;
  }

  givenAllowedRoles(...roles: UserRole[]): this {
    this.allowedRoles = roles;
    return this;
  }

  async whenCommandExecutes(): Promise<this> {
    const decorator = new AuthorizationCommandServiceDecorator(
      this.decoratee,
      this.allowedRoles,
    );
    try {
      this.actualResult = await decorator.execute(this.command);
    } catch (error) {
      this.actualError = error;
    }
    return this;
  }

  thenDecorateeReturnsCompleted(): this {
    expect(this.actualResult).toBe('completed');
    return this;
  }

  thenDecorateeWasInvoked(): this {
    expect(this.receivedCommands).toEqual([this.command]);
    return this;
  }

  thenUnauthorizedErrorWasRaisedWithoutInvokingDecoratee(): this {
    expect(this.actualError).toBeInstanceOf(UnauthorizedError);
    expect(this.receivedCommands).toHaveLength(0);
    return this;
  }

  thenForbiddenErrorWasRaisedWithoutInvokingDecoratee(): this {
    expect(this.actualError).toBeInstanceOf(ForbiddenError);
    expect(this.receivedCommands).toHaveLength(0);
    return this;
  }
}
