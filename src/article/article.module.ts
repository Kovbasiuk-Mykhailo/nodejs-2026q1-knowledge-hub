import { Module } from '@nestjs/common';
import { ArticleController } from './article.controller';
import { ArticleService } from './article.service';
import { ARTICLE_REPOSITORY } from './repositories/article-repository.interface';
import { PrismaArticleRepository } from './repositories/prisma-article.repository';

@Module({
  imports: [],
  controllers: [ArticleController],
  providers: [
    ArticleService,
    { provide: ARTICLE_REPOSITORY, useClass: PrismaArticleRepository },
  ],
  exports: [ArticleService],
})
export class ArticleModule {}
