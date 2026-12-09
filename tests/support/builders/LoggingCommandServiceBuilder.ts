import { expect, vi } from 'vitest';
import type { ICommandService } from '../../../src/application/ports/ICommandService.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { LoggingCommandServiceDecorator } from '../../../src/application/aspects/LoggingCommandServiceDecorator.js';
import type { DomainError } from '../../../src/domain/errors/DomainError.js';
import { AuthPrincipalMother } from '../mothers/AuthPrincipalMother.js';
import { DomainErrorMother } from '../mothers/DomainErrorMother.js';
import { HealthStatusMother } from '../mothers/HealthStatusMother.js';

export class LoggingCommandServiceBuilder<TCommand = unknown, TResult = unknown> {
  private readonly execute = vi.fn<(command: TCommand) => Promise<TResult>>();
  private readonly decoratee: ICommandService<TCommand, TResult> = {
    execute: (command) => this.execute(command),
  };
  private readonly logger: ILoggerPort & {
    info: ReturnType<typeof vi.fn<ILoggerPort['info']>>;
    warn: ReturnType<typeof vi.fn<ILoggerPort['warn']>>;
    error: ReturnType<typeof vi.fn<ILoggerPort['error']>>;
  } = {
    info: vi.fn<ILoggerPort['info']>(),
    warn: vi.fn<ILoggerPort['warn']>(),
    error: vi.fn<ILoggerPort['error']>(),
  };

  private commandName = 'HealthCheck';
  private slowThresholdMs: number | undefined;
  private clock: (() => number) | undefined;
  private executionIdGenerator: (() => string) | undefined;
  private preparedCommand: TCommand | undefined;
  private expectedResult: TResult | undefined;
  private expectedError: unknown;
  private actualResult: TResult | undefined;
  private actualError: unknown;

  givenCommandName(commandName: string): this {
    this.commandName = commandName;
    return this;
  }

  givenSlowThreshold(slowThresholdMs: number): this {
    this.slowThresholdMs = slowThresholdMs;
    return this;
  }

  givenExecutionId(executionId: string): this {
    this.executionIdGenerator = () => executionId;
    return this;
  }

  givenClockReturns(...times: number[]): this {
    let index = 0;
    this.clock = () => {
      const time = times[index];
      if (time === undefined) {
        throw new Error('The logging command service requested an unexpected clock value.');
      }
      index += 1;
      return time;
    };
    return this;
  }

  givenHealthyStatus(): this {
    const result = HealthStatusMother.healthy() as TResult;
    return this.givenResult(result);
  }

  givenResult(result: TResult): this {
    this.expectedResult = result;
    this.execute.mockImplementation(() => new Promise<TResult>((resolve) => resolve(result)));
    return this;
  }

  givenSensitiveAuthScenario(): this {
    this.commandName = 'Login';
    this.preparedCommand = {
      username: 'player_one',
      password: 'SuperSecretPassword!123',
      authContext: AuthPrincipalMother.player(),
      headers: {
        Authorization: 'Bearer raw-header-token',
      },
    } as TCommand;

    const result = {
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.sensitive-jwt',
      refreshToken: 'refresh-secret-value',
      user: {
        id: 'user-1',
        username: 'player_one',
        passwordHash: '$2a$10$sensitiveBcryptHash',
      },
    } as TResult;

    return this.givenResult(result);
  }

  givenLargeArrayResult(totalItems: number): this {
    this.commandName = 'GetLeaderboard';
    const items = Array.from({ length: totalItems }, (_, index) => ({
      rank: index + 1,
      username: `player_${index + 1}`,
      bestScore: 1000 - index * 10,
    }));
    const result = {
      gameId: 'lines',
      total: totalItems,
      items,
      description: 'x'.repeat(250),
    } as TResult;
    return this.givenResult(result);
  }

  givenInvalidCredentialsDomainError(): this {
    this.commandName = 'Login';
    const error = DomainErrorMother.invalidCredentials();
    return this.givenCommandServiceRejects(error);
  }

  givenUnexpectedError(message = 'Database connection lost.'): this {
    const error = new Error(message);
    return this.givenCommandServiceRejects(error);
  }

  givenCommandServiceRejects(error: unknown): this {
    this.expectedError = error;
    this.execute.mockRejectedValue(error);
    return this;
  }

  buildDecorator(): LoggingCommandServiceDecorator<TCommand, TResult> {
    return new LoggingCommandServiceDecorator(
      this.decoratee,
      this.logger,
      this.commandName,
      this.slowThresholdMs,
      this.clock,
      this.executionIdGenerator,
    );
  }

  async whenCommandExecutes(command?: TCommand): Promise<TResult | undefined> {
    const commandToRun = (command === undefined ? this.preparedCommand : command) as TCommand;
    try {
      this.actualResult = await this.buildDecorator().execute(commandToRun);
    } catch (error) {
      this.actualError = error;
    }
    return this.actualResult;
  }

  thenReturnsExpectedResult(): this {
    expect(this.actualResult).toEqual(this.expectedResult);
    return this;
  }

  thenCommandWasReceived(command: TCommand): this {
    expect(this.execute).toHaveBeenCalledWith(command);
    return this;
  }

  thenSuccessExecutionWasLogged(expectedDurationMs: number): this {
    expect(this.logger.info).toHaveBeenCalledTimes(2);
    expect(this.logger.warn).not.toHaveBeenCalled();
    expect(this.logger.error).not.toHaveBeenCalled();

    const startCall = this.logger.info.mock.calls[0];
    const successCall = this.logger.info.mock.calls[1];

    expect(startCall?.[0]).toBe('Command execution started');
    expect(startCall?.[1]).toMatchObject({
      event: 'command.start',
      command: this.commandName,
      executionId: expect.any(String),
    });

    const startExecutionId = startCall?.[1]?.executionId;
    expect(typeof startExecutionId).toBe('string');
    expect((startExecutionId as string).length).toBeGreaterThan(0);

    expect(successCall?.[0]).toBe('Command execution succeeded');
    expect(successCall?.[1]).toEqual({
      event: 'command.success',
      executionId: startExecutionId,
      command: this.commandName,
      durationMs: expectedDurationMs,
      output: this.expectedResult,
    });
    return this;
  }

  thenSensitiveFieldsWereRedacted(): this {
    expect(this.logger.info).toHaveBeenCalledTimes(2);
    const startMeta = this.logger.info.mock.calls[0]?.[1];
    const successMeta = this.logger.info.mock.calls[1]?.[1];

    expect(startMeta?.input).toEqual({
      username: 'player_one',
      password: '[REDACTED]',
      authContext: '[REDACTED]',
      headers: {
        Authorization: '[REDACTED]',
      },
    });

    expect(successMeta?.output).toEqual({
      token: '[REDACTED]',
      refreshToken: '[REDACTED]',
      user: {
        id: 'user-1',
        username: 'player_one',
        passwordHash: '[REDACTED]',
      },
    });

    const serializedLogs = JSON.stringify([startMeta, successMeta]);
    expect(serializedLogs).not.toContain('SuperSecretPassword!123');
    expect(serializedLogs).not.toContain('sensitive-jwt');
    expect(serializedLogs).not.toContain('refresh-secret-value');
    expect(serializedLogs).not.toContain('raw-header-token');
    expect(serializedLogs).not.toContain('$2a$10$sensitiveBcryptHash');
    expect(serializedLogs).not.toContain('player-1');
    return this;
  }

  thenSlowExecutionWarningWasLogged(expectedDurationMs: number): this {
    expect(this.logger.info).toHaveBeenCalledTimes(1);
    expect(this.logger.warn).toHaveBeenCalledTimes(1);
    expect(this.logger.error).not.toHaveBeenCalled();

    const startExecutionId = this.logger.info.mock.calls[0]?.[1]?.executionId;
    const warnCall = this.logger.warn.mock.calls[0];

    expect(warnCall?.[0]).toBe('Command execution completed (slow)');
    expect(warnCall?.[1]).toEqual({
      event: 'command.success',
      executionId: startExecutionId,
      command: this.commandName,
      durationMs: expectedDurationMs,
      slow: true,
      output: this.expectedResult,
    });
    return this;
  }

  thenExpectedErrorWasRethrown(): this {
    expect(this.actualError).toBe(this.expectedError);
    return this;
  }

  thenDomainErrorWarningWasLogged(expectedDurationMs: number): this {
    const domainError = this.expectedError as DomainError;
    expect(this.logger.info).toHaveBeenCalledTimes(1);
    expect(this.logger.warn).toHaveBeenCalledTimes(1);
    expect(this.logger.error).not.toHaveBeenCalled();

    const startExecutionId = this.logger.info.mock.calls[0]?.[1]?.executionId;
    const warnCall = this.logger.warn.mock.calls[0];

    expect(warnCall?.[0]).toBe('Command execution rejected');
    expect(warnCall?.[1]).toEqual({
      event: 'command.domain_error',
      executionId: startExecutionId,
      command: this.commandName,
      durationMs: expectedDurationMs,
      errorCode: domainError.code,
      errorMessage: domainError.message,
    });
    expect(warnCall?.[1]).not.toHaveProperty('stack');
    return this;
  }

  thenUnexpectedErrorWasLoggedWithStack(expectedDurationMs: number): this {
    const error = this.expectedError as Error;
    expect(this.logger.info).toHaveBeenCalledTimes(1);
    expect(this.logger.warn).not.toHaveBeenCalled();
    expect(this.logger.error).toHaveBeenCalledTimes(1);

    const startExecutionId = this.logger.info.mock.calls[0]?.[1]?.executionId;
    const errorCall = this.logger.error.mock.calls[0];

    expect(errorCall?.[0]).toBe('Command execution failed');
    expect(errorCall?.[1]).toEqual({
      event: 'command.unexpected_error',
      executionId: startExecutionId,
      command: this.commandName,
      durationMs: expectedDurationMs,
      errorName: error.name,
      errorMessage: error.message,
      stack: expect.any(String),
    });
    return this;
  }

  thenLargeArrayWasSummarizedInLog(expectedTotalCount: number): this {
    expect(this.logger.info).toHaveBeenCalledTimes(2);
    const output = this.logger.info.mock.calls[1]?.[1]?.output as {
      gameId: string;
      total: number;
      items: { count: number; sample: unknown[] };
      description: string;
    };

    expect(output.gameId).toBe('lines');
    expect(output.total).toBe(expectedTotalCount);
    expect(output.items.count).toBe(expectedTotalCount);
    expect(output.items.sample).toHaveLength(5);
    expect(output.items.sample[0]).toEqual({ rank: 1, username: 'player_1', bestScore: 1000 });
    expect(output.items.sample[4]).toEqual({ rank: 5, username: 'player_5', bestScore: 960 });
    expect(output.description).toContain('... [truncated 250 chars]');
    return this;
  }
}
