import type { ILoggerPort } from '../../application/ports/ILoggerPort.js';

type LogLevel = 'info' | 'warn' | 'error';

function normalizeForJson(
  value: unknown,
  ancestors: WeakSet<object> = new WeakSet<object>(),
): unknown {
  if (
    value === null ||
    value === undefined ||
    typeof value === 'boolean' ||
    typeof value === 'number' ||
    typeof value === 'string'
  ) {
    return value;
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

  if (typeof value !== 'object') {
    return String(value);
  }

  if (ancestors.has(value)) {
    return '[Circular]';
  }

  ancestors.add(value);
  try {
    if (value instanceof Error) {
      const normalizedError: Record<string, unknown> = {
        name: value.name,
        message: value.message,
      };
      if (value.stack !== undefined) {
        normalizedError.stack = value.stack;
      }
      for (const [key, propValue] of Object.entries(value)) {
        normalizedError[key] = normalizeForJson(propValue, ancestors);
      }
      return normalizedError;
    }

    if (Array.isArray(value)) {
      return value.map((item) => normalizeForJson(item, ancestors));
    }

    if (value instanceof Set) {
      return Array.from(value, (item) => normalizeForJson(item, ancestors));
    }

    if (value instanceof Map) {
      const normalizedMap: Record<string, unknown> = {};
      for (const [entryKey, entryValue] of value.entries()) {
        normalizedMap[String(entryKey)] = normalizeForJson(entryValue, ancestors);
      }
      return normalizedMap;
    }

    const normalizedObject: Record<string, unknown> = {};
    for (const [key, propValue] of Object.entries(value)) {
      normalizedObject[key] = normalizeForJson(propValue, ancestors);
    }
    return normalizedObject;
  } finally {
    ancestors.delete(value);
  }
}

function serializeLogEntry(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>,
): string {
  const timestamp = new Date().toISOString();
  try {
    const entry =
      meta === undefined
        ? { timestamp, level, message }
        : { timestamp, level, message, meta: normalizeForJson(meta) };
    return JSON.stringify(entry);
  } catch (serializationError) {
    return JSON.stringify({
      timestamp,
      level,
      message,
      meta: {
        serializationError:
          serializationError instanceof Error
            ? serializationError.message
            : String(serializationError),
      },
    });
  }
}

export class ConsoleLogger implements ILoggerPort {
  info(message: string, meta?: Record<string, unknown>): void {
    console.info(serializeLogEntry('info', message, meta));
  }

  warn(message: string, meta?: Record<string, unknown>): void {
    console.warn(serializeLogEntry('warn', message, meta));
  }

  error(message: string, meta?: Record<string, unknown>): void {
    console.error(serializeLogEntry('error', message, meta));
  }
}
