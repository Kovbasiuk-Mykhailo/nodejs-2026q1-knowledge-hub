import { ConsoleLogger, LogLevel } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

const VALID_LOG_LEVELS: LogLevel[] = [
  'log',
  'debug',
  'warn',
  'error',
  'verbose',
];
const DEFAULT_LOG_LEVEL: LogLevel = 'log';
const LOG_DIR = 'logs';
const LOG_FILE = 'app.log';
const DEFAULT_MAX_SIZE_KB = 1024;

export class AppLoggerService extends ConsoleLogger {
  private readonly isProduction: boolean;
  private readonly logFilePath: string;
  private readonly maxFileSizeBytes: number;

  constructor() {
    super();

    this.isProduction = process.env.NODE_ENV === 'production';

    const rawLevel = (process.env.LOG_LEVEL ?? DEFAULT_LOG_LEVEL) as LogLevel;
    const level = VALID_LOG_LEVELS.includes(rawLevel)
      ? rawLevel
      : DEFAULT_LOG_LEVEL;
    this.setLogLevels([level]);

    const maxKb = parseInt(
      process.env.LOG_MAX_FILE_SIZE ?? String(DEFAULT_MAX_SIZE_KB),
      10,
    );
    this.maxFileSizeBytes = (isNaN(maxKb) ? DEFAULT_MAX_SIZE_KB : maxKb) * 1024;

    if (!fs.existsSync(LOG_DIR)) {
      fs.mkdirSync(LOG_DIR, { recursive: true });
    }
    this.logFilePath = path.join(LOG_DIR, LOG_FILE);
  }

  protected formatMessage(
    level: string,
    message: string,
    ...rest: unknown[]
  ): string {
    if (this.isProduction) {
      const context = rest[0] as string | undefined;
      return (
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level,
          context: context ?? this.context,
          message,
        }) + '\n'
      );
    }
    // In development, delegate to ConsoleLogger's formatting
    return (super.formatMessage as (...args: unknown[]) => string)(
      level,
      message,
      ...rest,
    );
  }

  private writeToFile(level: string, message: string, context?: string): void {
    try {
      this.rotateIfNeeded();
      const line =
        JSON.stringify({
          timestamp: new Date().toISOString(),
          level,
          context: context ?? this.context ?? '',
          message,
        }) + '\n';
      fs.appendFileSync(this.logFilePath, line, 'utf8');
    } catch {
      // Silently ignore file write errors to avoid recursive logging
    }
  }

  private rotateIfNeeded(): void {
    if (!fs.existsSync(this.logFilePath)) return;
    const stat = fs.statSync(this.logFilePath);
    if (stat.size >= this.maxFileSizeBytes) {
      const timestamp = new Date()
        .toISOString()
        .replace(/:/g, '-')
        .replace(/\..+/, '');
      const rotated = path.join(LOG_DIR, `app-${timestamp}.log`);
      fs.renameSync(this.logFilePath, rotated);
    }
  }

  log(message: string, context?: string): void {
    this.writeToFile('log', message, context);
    if (this.isProduction) {
      process.stdout.write(this.formatMessage('log', message, context));
    } else {
      super.log(message, context);
    }
  }

  error(message: string, stackOrContext?: string, context?: string): void {
    this.writeToFile('error', message, context ?? stackOrContext);
    if (this.isProduction) {
      process.stdout.write(this.formatMessage('error', message, context));
    } else {
      super.error(message, stackOrContext, context);
    }
  }

  warn(message: string, context?: string): void {
    this.writeToFile('warn', message, context);
    if (this.isProduction) {
      process.stdout.write(this.formatMessage('warn', message, context));
    } else {
      super.warn(message, context);
    }
  }

  debug(message: string, context?: string): void {
    this.writeToFile('debug', message, context);
    if (this.isProduction) {
      process.stdout.write(this.formatMessage('debug', message, context));
    } else {
      super.debug(message, context);
    }
  }

  verbose(message: string, context?: string): void {
    this.writeToFile('verbose', message, context);
    if (this.isProduction) {
      process.stdout.write(this.formatMessage('verbose', message, context));
    } else {
      super.verbose(message, context);
    }
  }
}
