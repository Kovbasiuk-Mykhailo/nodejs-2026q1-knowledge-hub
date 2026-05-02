import { Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { ArticleModule } from '../article/article.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { GeminiService } from './gemini.service';
import { AiCacheService } from './ai-cache.service';
import { AiUsageService } from './ai-usage.service';
import { AiThrottlerGuard } from './ai-throttler.guard';

@Module({
  imports: [
    ArticleModule,
    ThrottlerModule.forRoot([
      {
        name: 'ai',
        ttl: 60_000,
        limit: parseInt(process.env.AI_RATE_LIMIT_RPM ?? '20', 10),
      },
    ]),
  ],
  controllers: [AiController],
  providers: [
    AiService,
    GeminiService,
    AiCacheService,
    AiUsageService,
    AiThrottlerGuard,
  ],
})
export class AiModule {}
