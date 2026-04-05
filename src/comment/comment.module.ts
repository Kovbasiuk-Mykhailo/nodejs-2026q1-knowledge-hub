import { Module, forwardRef } from '@nestjs/common';
import { CommentController } from './comment.controller';
import { CommentService } from './comment.service';
import { ArticleModule } from '../article/article.module';
import { COMMENT_REPOSITORY } from './repositories/comment-repository.interface';
import { InMemoryCommentRepository } from './repositories/in-memory-comment.repository';

@Module({
  imports: [forwardRef(() => ArticleModule)],
  controllers: [CommentController],
  providers: [
    CommentService,
    { provide: COMMENT_REPOSITORY, useClass: InMemoryCommentRepository },
  ],
  exports: [CommentService],
})
export class CommentModule {}
