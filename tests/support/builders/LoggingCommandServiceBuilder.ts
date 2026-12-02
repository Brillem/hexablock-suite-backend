import { expect, vi } from 'vitest';
import type { ICommandService } from '../../../src/application/ports/ICommandService.js';
import type { ILoggerPort } from '../../../src/application/ports/ILoggerPort.js';
import { LoggingCommandServiceDecorator } from '../../../src/application/aspects/LoggingCommandServiceDecorator.js';
import type { HealthStatus } from '../../../src/domain/health/HealthStatus.js';
import { HealthStatusMother } from '../mothers/HealthStatusMother.js';

export class LoggingCommandServiceBuilder<TCommand> {
  private readonly execute = vi.fn<(command: TCommand) => Promise<HealthStatus>>();
  private actualResult: HealthStatus | undefined;
  private actualError: unknown;
  private expectedStatus: HealthStatus | undefined;
  private readonly decoratee: ICommandService<TCommand, HealthStatus> = {
    execute: (command) => this.execute(command),
  };
  readonly logger: ILoggerPort & {
    info: ReturnType<typeof vi.fn<ILoggerPort['info']>>;
    error: ReturnType<typeof vi.fn<ILoggerPort['error']>>;
  } = {
    info: vi.fn<ILoggerPort['info']>(),
    error: vi.fn<ILoggerPort['error']>(),
  };

  givenHealthyStatus(): this {
    const result = HealthStatusMother.healthy();
    this.expectedStatus = result;
    this.execute.mockImplementation(
      () => new Promise<HealthStatus>((resolve) => resolve(result)),
    );
    return this;
  }

  givenCommandServiceRejects(error: unknown): this {
    this.execute.mockRejectedValue(error);
    return this;
  }

  givenClockReturns(...times: number[]): this {
    let index = 0;
    vi.spyOn(Date, 'now').mockImplementation(() => {
      const time = times[index];
      if (time === undefined) {
        throw new Error('The logging command service requested an unexpected clock value.');
      }
      index += 1;
      return time;
    });
    return this;
  }

  buildDecorator(): LoggingCommandServiceDecorator<TCommand, HealthStatus> {
    return new LoggingCommandServiceDecorator(this.decoratee, this.logger);
  }

  async whenCommandExecutes(command: TCommand): Promise<HealthStatus | undefined> {
    try {
      this.actualResult = await this.buildDecorator().execute(command);
    } catch (error) {
      this.actualError = error;
    }
    return this.actualResult;
  }

  thenReturnsHealthyStatus(): this {
    expect(this.actualResult).toEqual(this.expectedStatus);
    return this;
  }

  thenCommandWasReceived(command: TCommand): this {
    expect(this.execute).toHaveBeenCalledWith(command);
    return this;
  }

  thenExecutionWasLogged(command: TCommand, durationMs: number): this {
    expect(this.logger.info).toHaveBeenNthCalledWith(1, 'command_service.started', { command });
    expect(this.logger.info).toHaveBeenNthCalledWith(2, 'command_service.completed', {
      result: this.expectedStatus,
      durationMs,
    });
    return this;
  }

  thenErrorWasRethrown(error: unknown): this {
    expect(this.actualError).toBe(error);
    return this;
  }

  thenExecutionFailureWasLogged(error: unknown, durationMs: number): this {
    expect(this.logger.error).toHaveBeenCalledWith('command_service.failed', {
      error,
      durationMs,
    });
    return this;
  }
}
