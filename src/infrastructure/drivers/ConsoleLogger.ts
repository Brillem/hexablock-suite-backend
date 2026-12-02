import type { ILoggerPort } from '../../application/ports/ILoggerPort.js';

export class ConsoleLogger implements ILoggerPort {
  info(message: string, context?: Record<string, unknown>): void {
    console.info(message, context ?? {});
  }

  error(message: string, context?: Record<string, unknown>): void {
    console.error(message, context ?? {});
  }
}
