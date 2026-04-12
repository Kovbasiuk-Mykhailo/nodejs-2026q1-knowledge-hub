import { Module, forwardRef } from '@nestjs/common';
import { ArticleController } from './article.controller';
import { ArticleService } from './article.service';
import { CommentModule } from '../comment/comment.module';
import { ARTICLE_REPOSITORY } from './repositories/article-repository.interface';
import { PrismaArticleRepository } from './repositories/prisma-article.repository';

@Module({
  imports: [forwardRef(() => CommentModule)],
  controllers: [ArticleController],
  providers: [
    ArticleService,
    { provide: ARTICLE_REPOSITORY, useClass: PrismaArticleRepository },
  ],
  exports: [ArticleService],
})
export class ArticleModule {}
