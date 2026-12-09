import { DomainError } from '../../domain/errors/DomainError.js';
import type { ICommandService } from '../ports/ICommandService.js';
import type { ILoggerPort } from '../ports/ILoggerPort.js';

const DEFAULT_SLOW_THRESHOLD_MS = 500;
const MAX_STRING_LENGTH = 200;
const MAX_ARRAY_ITEMS = 5;
const MAX_SANITIZE_DEPTH = 8;
const REDACTED_VALUE = '[REDACTED]';

const SENSITIVE_KEYS = new Set([
  'password',
  'passwordhash',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'authorization',
  'authcontext',
]);

let executionSequence = 0;

function createExecutionId(): string {
  executionSequence = (executionSequence + 1) % 0xffff;
  const timePart = Date.now().toString(36).slice(-4);
  const seqPart = executionSequence.toString(36).padStart(2, '0');
  const randomPart = Math.floor(Math.random() * 0xffff)
    .toString(36)
    .padStart(2, '0')
    .slice(0, 2);
  return `${timePart}${seqPart}${randomPart}`;
}

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEYS.has(key.toLowerCase().replace(/[_-]/g, ''));
}

function truncateString(value: string): string {
  if (value.length <= MAX_STRING_LENGTH) {
    return value;
  }
  return `${value.slice(0, MAX_STRING_LENGTH)}... [truncated ${value.length} chars]`;
}

function sanitizeForLog(
  value: unknown,
  seen: WeakSet<object> = new WeakSet<object>(),
  depth = 0,
): unknown {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    typeof value === 'number'
  ) {
    return value;
  }

  if (typeof value === 'string') {
    return truncateString(value);
  }

  if (typeof value === 'bigint' || typeof value === 'symbol') {
    return value.toString();
  }

  if (typeof value === 'function') {
    return '[Function]';
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
  }

  if (value instanceof RegExp) {
    return value.toString();
  }

  if (value instanceof Error) {
    return {
      name: value.name,
      message: truncateString(value.message),
    };
  }

  if (typeof value !== 'object') {
    return String(value);
  }

  if (seen.has(value)) {
    return '[Circular]';
  }

  if (depth >= MAX_SANITIZE_DEPTH) {
    return '[MaxDepth]';
  }

  seen.add(value);
  try {
    if (Array.isArray(value)) {
      if (value.length > MAX_ARRAY_ITEMS) {
        return {
          count: value.length,
          sample: value
            .slice(0, MAX_ARRAY_ITEMS)
            .map((item) => sanitizeForLog(item, seen, depth + 1)),
        };
      }
      return value.map((item) => sanitizeForLog(item, seen, depth + 1));
    }

    if (value instanceof Set) {
      return sanitizeForLog(Array.from(value), seen, depth);
    }

    if (value instanceof Map) {
      const sanitizedEntries: Record<string, unknown> = {};
      for (const [entryKey, entryValue] of value.entries()) {
        const keyString = String(entryKey);
        sanitizedEntries[keyString] = isSensitiveKey(keyString)
          ? REDACTED_VALUE
          : sanitizeForLog(entryValue, seen, depth + 1);
      }
      return sanitizedEntries;
    }

    const sanitizedObject: Record<string, unknown> = {};
    for (const [key, entryValue] of Object.entries(value)) {
      sanitizedObject[key] = isSensitiveKey(key)
        ? REDACTED_VALUE
        : sanitizeForLog(entryValue, seen, depth + 1);
    }
    return sanitizedObject;
  } finally {
    seen.delete(value);
  }
}

export class LoggingCommandServiceDecorator<TCommand, TResult>
  implements ICommandService<TCommand, TResult>
{
  constructor(
    private readonly decoratee: ICommandService<TCommand, TResult>,
    private readonly logger: ILoggerPort,
    private readonly commandName: string,
    private readonly slowThresholdMs = DEFAULT_SLOW_THRESHOLD_MS,
    private readonly now: () => number = () => performance.now(),
    private readonly generateExecutionId: () => string = createExecutionId,
  ) {}

  async execute(command: TCommand): Promise<TResult> {
    const executionId = this.generateExecutionId();
    const startedAt = this.now();

    this.logger.info('Command execution started', {
      event: 'command.start',
      executionId,
      command: this.commandName,
      input: sanitizeForLog(command),
    });

    try {
      const result = await this.decoratee.execute(command);
      const durationMs = Math.max(0, Math.round(this.now() - startedAt));
      const output = sanitizeForLog(result);

      if (durationMs >= this.slowThresholdMs) {
        this.logger.warn('Command execution completed (slow)', {
          event: 'command.success',
          executionId,
          command: this.commandName,
          durationMs,
          slow: true,
          output,
        });
      } else {
        this.logger.info('Command execution succeeded', {
          event: 'command.success',
          executionId,
          command: this.commandName,
          durationMs,
          output,
        });
      }

      return result;
    } catch (error) {
      const durationMs = Math.max(0, Math.round(this.now() - startedAt));

      if (error instanceof DomainError) {
        this.logger.warn('Command execution rejected', {
          event: 'command.domain_error',
          executionId,
          command: this.commandName,
          durationMs,
          errorCode: error.code,
          errorMessage: error.message,
        });
      } else {
        const errorName = error instanceof Error ? error.name : 'UnknownError';
        const errorMessage = error instanceof Error ? error.message : String(error);
        const stack = error instanceof Error ? error.stack : undefined;

        this.logger.error('Command execution failed', {
          event: 'command.unexpected_error',
          executionId,
          command: this.commandName,
          durationMs,
          errorName,
          errorMessage,
          ...(stack === undefined ? {} : { stack }),
        });
      }

      throw error;
    }
  }
}
