import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import {
  NotFoundError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  RateLimitError,
  ServiceUnavailableError,
  GeminiAuthError,
} from '../errors/app-errors';

interface AppError extends Error {
  statusCode: number;
}

function isAppError(err: unknown): err is AppError {
  return (
    err instanceof NotFoundError ||
    err instanceof ValidationError ||
    err instanceof UnauthorizedError ||
    err instanceof ForbiddenError ||
    err instanceof RateLimitError ||
    err instanceof ServiceUnavailableError ||
    err instanceof GeminiAuthError
  );
}

function statusToText(statusCode: number): string {
  const map: Record<number, string> = {
    400: 'Bad Request',
    401: 'Unauthorized',
    403: 'Forbidden',
    404: 'Not Found',
    409: 'Conflict',
    422: 'Unprocessable Entity',
    429: 'Too Many Requests',
    500: 'Internal Server Error',
    503: 'Service Unavailable',
  };
  return map[statusCode] ?? 'Internal Server Error';
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('ExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let statusCode: number;
    let message: string;

    if (isAppError(exception)) {
      statusCode = exception.statusCode;
      message = exception.message;
      this.logger.error(
        `${exception.name}: ${exception.message}`,
        exception.stack,
      );
      if (exception instanceof RateLimitError) {
        response.setHeader('Retry-After', String(exception.retryAfter));
      }
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      message =
        typeof body === 'string'
          ? body
          : ((body as Record<string, unknown>).message?.toString() ??
            exception.message);
      this.logger.error(
        `HttpException [${statusCode}]: ${message}`,
        exception.stack,
      );
    } else {
      statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
      message = 'An unexpected error occurred';
      const err =
        exception instanceof Error ? exception : new Error(String(exception));
      this.logger.error(`Unhandled exception: ${err.message}`, err.stack);
    }

    response.status(statusCode).json({
      statusCode,
      error: statusToText(statusCode),
      message,
    });
  }
}
