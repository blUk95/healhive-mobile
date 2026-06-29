// Lightweight centralized logger with environment-aware output
// In development: logs to console. In production: info/debug are no-ops; warn/error log.

type LogPayload = unknown | Record<string, unknown>;

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'event';

function shouldLog(level: LogLevel): boolean {
  // __DEV__ is provided by React Native bundler
  if (typeof __DEV__ !== 'undefined' && __DEV__) return true;
  // In release builds, only warn/error/event are emitted
  return level === 'warn' || level === 'error' || level === 'event';
}

function safeStringify(data: LogPayload): string {
  try {
    if (typeof data === 'string') return data;
    // Properly serialize Error objects which JSON.stringify turns into {}
    if (data instanceof Error) {
      const errorLike = {
        name: data.name,
        message: data.message,
        stack: data.stack,
        ...(typeof (data as any).code !== 'undefined' ? { code: (data as any).code } : {}),
      };
      return JSON.stringify(errorLike);
    }
    return JSON.stringify(data);
  } catch {
    return '[unserializable]';
  }
}

function emit(level: LogLevel, message: string, payload?: LogPayload) {
  if (!shouldLog(level)) return;
  try {
    const prefix = level === 'event' ? '[event]' : `[${level}]`;
    const line = payload !== undefined ? `${message} ${safeStringify(payload)}` : message;
    switch (level) {
      case 'debug':
      case 'info':
        console.log(`${prefix} ${line}`);
        break;
      case 'warn':
        console.warn(`${prefix} ${line}`);
        break;
      case 'error':
        console.error(`${prefix} ${line}`);
        break;
      case 'event':
        console.log(`${prefix} ${line}`);
        break;
      default:
        console.log(`[log] ${line}`);
    }
  } catch {
    // Swallow logging failures
  }
}

export const logger = {
  debug: (message: string, payload?: LogPayload) => emit('debug', message, payload),
  info: (message: string, payload?: LogPayload) => emit('info', message, payload),
  warn: (message: string, payload?: LogPayload) => emit('warn', message, payload),
  error: (message: string, payload?: LogPayload | Error) => emit('error', message, payload),
  event: (name: string, params?: LogPayload) => emit('event', name, params),
};

export type Logger = typeof logger;


