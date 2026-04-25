import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

const SENSITIVE_FIELDS = ['password', 'token', 'accessToken', 'refreshToken'];

function sanitizeBody(body: unknown): unknown {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return body;
  const sanitized: Record<string, unknown> = {
    ...(body as Record<string, unknown>),
  };
  for (const field of SENSITIVE_FIELDS) {
    if (field in sanitized) {
      sanitized[field] = '[REDACTED]';
    }
  }
  return sanitized;
}

@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction): void {
    const { method, originalUrl, query, body } = req;
    const start = Date.now();

    const sanitizedBody = sanitizeBody(body);

    this.logger.log(
      `Incoming request: ${method} ${originalUrl} | query: ${JSON.stringify(query)} | body: ${JSON.stringify(sanitizedBody)}`,
    );

    res.on('finish', () => {
      const { statusCode } = res;
      const duration = Date.now() - start;
      this.logger.log(
        `Outgoing response: ${method} ${originalUrl} ${statusCode} +${duration}ms`,
      );
    });

    next();
  }
}
