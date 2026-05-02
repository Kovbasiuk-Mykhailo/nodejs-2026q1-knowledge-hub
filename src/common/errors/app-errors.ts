export class NotFoundError extends Error {
  readonly statusCode = 404;

  constructor(message = 'Not found') {
    super(message);
    this.name = 'NotFoundError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends Error {
  readonly statusCode = 400;

  constructor(message = 'Validation failed') {
    super(message);
    this.name = 'ValidationError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class UnauthorizedError extends Error {
  readonly statusCode = 401;

  constructor(message = 'Unauthorized') {
    super(message);
    this.name = 'UnauthorizedError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ForbiddenError extends Error {
  readonly statusCode = 403;

  constructor(message = 'Forbidden') {
    super(message);
    this.name = 'ForbiddenError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class RateLimitError extends Error {
  readonly statusCode = 429;

  constructor(
    message = 'Too Many Requests',
    public readonly retryAfter = 60,
  ) {
    super(message);
    this.name = 'RateLimitError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ServiceUnavailableError extends Error {
  readonly statusCode = 503;

  constructor(message = 'Service Unavailable') {
    super(message);
    this.name = 'ServiceUnavailableError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class GeminiAuthError extends Error {
  readonly statusCode = 500;

  constructor(message = 'AI service authentication error') {
    super(message);
    this.name = 'GeminiAuthError';
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
