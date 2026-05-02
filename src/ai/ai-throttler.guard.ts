import { ExecutionContext, Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { RateLimitError } from '../common/errors/app-errors';

@Injectable()
export class AiThrottlerGuard extends ThrottlerGuard {
  protected async throwThrottlingException(
    context: ExecutionContext,
    throttlerLimitDetail: {
      ttl: number;
      limit: number;
      totalHits: number;
      timeToExpire: number;
      isBlocked: boolean;
      timeToBlockExpire: number;
    },
  ): Promise<void> {
    const retryAfter = Math.ceil(throttlerLimitDetail.timeToExpire / 1_000);
    throw new RateLimitError(
      `Rate limit exceeded. Maximum ${throttlerLimitDetail.limit} requests per minute.`,
      retryAfter > 0 ? retryAfter : 60,
    );
  }
}
