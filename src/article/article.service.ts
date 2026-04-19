import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
  Inject,
} from '@nestjs/common';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { UserRole } from '../common/enums/user-role.enum';
import { randomUUID } from 'crypto';
import { Article } from './article.entity';
import { CreateArticleDto } from './dto/create-article.dto';
import { UpdateArticleDto } from './dto/update-article.dto';
import { ArticleStatus } from '../common/enums/article-status.enum';
import {
  IArticleRepository,
  ARTICLE_REPOSITORY,
} from './repositories/article-repository.interface';
import { ListQuery, PaginatedResult } from '../common/dto/list-query';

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
  ) {}

  async findAll(
    filter: ArticleFilter = {},
    query: ListQuery = {},
  ): Promise<Article[] | PaginatedResult<Article>> {
    return this.articleRepository.findAll(filter, query);
  }

  async findOne(id: string): Promise<Article> {
    const article = await this.articleRepository.findById(id);
    if (!article) throw new NotFoundException(`Article ${id} not found`);
    return article;
  }

  async create(dto: CreateArticleDto): Promise<Article> {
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

  async update(
    id: string,
    dto: UpdateArticleDto,
    actor?: JwtPayload,
  ): Promise<Article> {
    const article = await this.findOne(id);
    if (actor?.role === UserRole.EDITOR && article.authorId !== actor.userId) {
      throw new ForbiddenException('You can only update your own articles');
    }
    if (dto.title !== undefined) article.title = dto.title;
    if (dto.content !== undefined) article.content = dto.content;
    if (dto.status !== undefined) article.status = dto.status;
    if (dto.authorId !== undefined) article.authorId = dto.authorId;
    if (dto.categoryId !== undefined) article.categoryId = dto.categoryId;
    if (dto.tags !== undefined) article.tags = dto.tags;
    article.updatedAt = Date.now();
    return this.articleRepository.save(article);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.articleRepository.delete(id);
  }

  async validateExists(id: string): Promise<void> {
    const found = await this.articleRepository.findById(id);
    if (!found) {
      throw new UnprocessableEntityException(`Article ${id} does not exist`);
    }
  }
}
