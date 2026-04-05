import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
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

  findByArticle(articleId: string): Comment[] {
    return this.commentRepository.findAll({ articleId });
  }

  findOne(id: string): Comment {
    const comment = this.commentRepository.findById(id);
    if (!comment) throw new NotFoundException(`Comment ${id} not found`);
    return comment;
  }

  create(dto: CreateCommentDto): Comment {
    this.articleService.validateExists(dto.articleId);
    const comment: Comment = {
      id: randomUUID(),
      content: dto.content,
      articleId: dto.articleId,
      authorId: dto.authorId ?? null,
      createdAt: Date.now(),
    };
    return this.commentRepository.save(comment);
  }

  remove(id: string): void {
    const comment = this.commentRepository.findById(id);
    if (!comment) throw new NotFoundException(`Comment ${id} not found`);
    this.commentRepository.delete(id);
  }

  deleteByArticle(articleId: string): void {
    this.commentRepository.deleteByArticleId(articleId);
  }

  deleteByAuthor(authorId: string): void {
    this.commentRepository.deleteByAuthorId(authorId);
  }
}
