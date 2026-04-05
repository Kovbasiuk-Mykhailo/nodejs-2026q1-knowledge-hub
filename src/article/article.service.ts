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

export interface ArticleFilter {
  status?: ArticleStatus;
  categoryId?: string;
  tag?: string;
}

@Injectable()
export class ArticleService {
  private articles: Article[] = [];

  constructor(
    @Inject(forwardRef(() => CommentService))
    private readonly commentService: CommentService,
  ) {}

  findAll(filter: ArticleFilter = {}): Article[] {
    let result = this.articles;
    if (filter.status) {
      result = result.filter((a) => a.status === filter.status);
    }
    if (filter.categoryId) {
      result = result.filter((a) => a.categoryId === filter.categoryId);
    }
    if (filter.tag) {
      result = result.filter((a) => a.tags.includes(filter.tag));
    }
    return result;
  }

  findOne(id: string): Article {
    const article = this.articles.find((a) => a.id === id);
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
    this.articles.push(article);
    return article;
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
    return article;
  }

  remove(id: string): void {
    const idx = this.articles.findIndex((a) => a.id === id);
    if (idx === -1) throw new NotFoundException(`Article ${id} not found`);
    this.commentService.deleteByArticle(id);
    this.articles.splice(idx, 1);
  }

  nullifyAuthor(authorId: string): void {
    this.articles
      .filter((a) => a.authorId === authorId)
      .forEach((a) => {
        a.authorId = null;
        a.updatedAt = Date.now();
      });
  }

  nullifyCategoryId(categoryId: string): void {
    this.articles
      .filter((a) => a.categoryId === categoryId)
      .forEach((a) => {
        a.categoryId = null;
        a.updatedAt = Date.now();
      });
  }

  validateExists(id: string): void {
    if (!this.articles.some((a) => a.id === id)) {
      throw new UnprocessableEntityException(
        `Article ${id} does not exist`,
      );
    }
  }
}
