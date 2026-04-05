import {
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
  forwardRef,
  Inject,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Article } from './article.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ArticleStatus } from '../common/enums/article-status.enum';
import { CommentService } from '../comment/comment.service';
import {
  IArticleRepository,
  ARTICLE_REPOSITORY,
} from './repositories/article-repository.interface';
import {
  ListQuery,
  PaginatedResult,
  applyListQuery,
} from '../common/dto/list-query';

export interface ArticleFilter {
  status?: ArticleStatus;
  categoryId?: string;
  tag?: string;
}

@Injectable()
export class ArticleService {
  constructor(
    @Inject(ARTICLE_REPOSITORY)
    private readonly articleRepository: IArticleRepository,
    @Inject(forwardRef(() => CommentService))
    private readonly commentService: CommentService,
  ) {}

  findAll(
    filter: ArticleFilter = {},
    query: ListQuery = {},
  ): Article[] | PaginatedResult<Article> {
    let articles = this.articleRepository.findAll();

    if (filter.status) {
      articles = articles.filter((a) => a.status === filter.status);
    }
    if (filter.categoryId) {
      articles = articles.filter((a) => a.categoryId === filter.categoryId);
    }
    if (filter.tag) {
      articles = articles.filter((a) => a.tags.includes(filter.tag));
    }

    return applyListQuery(articles, query);
  }

  findOne(id: string): Article {
    const article = this.articleRepository.findById(id);
    if (!article) throw new NotFoundException(`Article ${id} not found`);
    return article;
  }

  create(dto: CreateArticleDto): Article {
    const now = Date.now();
    const article: Article = {
      id: randomUUID(),
      title: dto.title,
      content: dto.content,
      status: dto.status ?? ArticleStatus.DRAFT,
      authorId: dto.authorId ?? null,
      categoryId: dto.categoryId ?? null,
      tags: dto.tags ?? [],
      createdAt: now,
      updatedAt: now,
    };
    return this.articleRepository.save(article);
  }

  update(id: string, dto: UpdateArticleDto): Article {
    const article = this.findOne(id);
    if (dto.title !== undefined) article.title = dto.title;
    if (dto.content !== undefined) article.content = dto.content;
    if (dto.status !== undefined) article.status = dto.status;
    if (dto.authorId !== undefined) article.authorId = dto.authorId;
    if (dto.categoryId !== undefined) article.categoryId = dto.categoryId;
    if (dto.tags !== undefined) article.tags = dto.tags;
    article.updatedAt = Date.now();
    return this.articleRepository.save(article);
  }

  remove(id: string): void {
    const article = this.articleRepository.findById(id);
    if (!article) throw new NotFoundException(`Article ${id} not found`);
    this.commentService.deleteByArticle(id);
    this.articleRepository.delete(id);
  }

  nullifyAuthor(authorId: string): void {
    const now = Date.now();
    this.articleRepository.findByAuthorId(authorId).forEach((a) => {
      a.authorId = null;
      a.updatedAt = now;
      this.articleRepository.save(a);
    });
  }

  nullifyCategoryId(categoryId: string): void {
    const now = Date.now();
    this.articleRepository.findByCategoryId(categoryId).forEach((a) => {
      a.categoryId = null;
      a.updatedAt = now;
      this.articleRepository.save(a);
    });
  }

  validateExists(id: string): void {
    if (!this.articleRepository.findById(id)) {
      throw new UnprocessableEntityException(`Article ${id} does not exist`);
    }
  }
}
