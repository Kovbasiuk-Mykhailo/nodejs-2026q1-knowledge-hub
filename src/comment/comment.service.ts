import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { NotFoundError, ForbiddenError } from '../common/errors/app-errors';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { randomUUID } from 'crypto';
import { Comment } from './comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import {
  ICommentRepository,
  COMMENT_REPOSITORY,
} from './repositories/comment-repository.interface';
import { ArticleService } from '../article/article.service';

@Injectable()
export class CommentService {
  constructor(
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: ICommentRepository,
    @Inject(forwardRef(() => ArticleService))
    private readonly articleService: ArticleService,
  ) {}

  async findByArticle(articleId: string): Promise<Comment[]> {
    return this.commentRepository.findAll({ articleId });
  }

  async findOne(id: string): Promise<Comment> {
    const comment = await this.commentRepository.findById(id);
    if (!comment) throw new NotFoundError(`Comment ${id} not found`);
    return comment;
  }

  async create(dto: CreateCommentDto): Promise<Comment> {
    await this.articleService.validateExists(dto.articleId);
    const comment: Comment = {
      id: randomUUID(),
      content: dto.content,
      articleId: dto.articleId,
      authorId: dto.authorId ?? null,
      createdAt: Date.now(),
    };
    return this.commentRepository.save(comment);
  }

  async remove(id: string, actor?: JwtPayload): Promise<void> {
    const comment = await this.commentRepository.findById(id);
    if (!comment) throw new NotFoundError(`Comment ${id} not found`);
    if (actor?.role === UserRole.EDITOR && comment.authorId !== actor.userId) {
      throw new ForbiddenError('You can only delete your own comments');
    }
    await this.commentRepository.delete(id);
  }

  async deleteByArticle(articleId: string): Promise<void> {
    await this.commentRepository.deleteByArticleId(articleId);
  }

  async deleteByAuthor(authorId: string): Promise<void> {
    await this.commentRepository.deleteByAuthorId(authorId);
  }
}
