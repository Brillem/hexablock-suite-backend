import type { ICommandService } from '../ports/ICommandService.js';
import type { ILoggerPort } from '../ports/ILoggerPort.js';

export class LoggingCommandServiceDecorator<TCommand, TResult>
  implements ICommandService<TCommand, TResult>
{
  constructor(
    private readonly decoratee: ICommandService<TCommand, TResult>,
    private readonly logger: ILoggerPort,
  ) {}

  async execute(command: TCommand): Promise<TResult> {
    const startedAt = Date.now();
    this.logger.info('command_service.started', { command });

    try {
      const result = await this.decoratee.execute(command);
      this.logger.info('command_service.completed', {
        result,
        durationMs: Date.now() - startedAt,
      });
      return result;
    } catch (error) {
      this.logger.error('command_service.failed', {
        error,
        durationMs: Date.now() - startedAt,
      });
      throw error;
    }
  }
}
