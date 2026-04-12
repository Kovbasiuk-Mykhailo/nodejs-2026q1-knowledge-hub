import { Injectable } from '@nestjs/common';
import { ArticleStatus as PrismaArticleStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Article } from '../article.entity';
import { ArticleFilter } from '../article.service';
import { IArticleRepository } from './article-repository.interface';
import { ListQuery, PaginatedResult } from '../../common/dto/list-query';
import { ArticleStatus } from '../../common/enums/article-status.enum';

type ArticleWithTags = Prisma.ArticleGetPayload<{ include: { tags: true } }>;

@Injectable()
export class PrismaArticleRepository implements IArticleRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toEntity(row: ArticleWithTags): Article {
    return {
      id: row.id,
      title: row.title,
      content: row.content,
      status: row.status as unknown as ArticleStatus,
      authorId: row.authorId,
      categoryId: row.categoryId,
      tags: row.tags.map((t) => t.name),
      createdAt: row.createdAt.getTime(),
      updatedAt: row.updatedAt.getTime(),
    };
  }

  private buildWhere(filter: ArticleFilter = {}): Prisma.ArticleWhereInput {
    const where: Prisma.ArticleWhereInput = {};
    if (filter.status)
      where.status = filter.status as unknown as PrismaArticleStatus;
    if (filter.categoryId) where.categoryId = filter.categoryId;
    if (filter.tag) where.tags = { some: { name: filter.tag } };
    return where;
  }

  async findAll(
    filter: ArticleFilter = {},
    query: ListQuery = {},
  ): Promise<Article[] | PaginatedResult<Article>> {
    const where = this.buildWhere(filter);
    const orderBy = query.sortBy
      ? ({
          [query.sortBy]: query.order ?? 'asc',
        } as Prisma.ArticleOrderByWithRelationInput)
      : undefined;

    if (query.page !== undefined || query.limit !== undefined) {
      const page = query.page ?? 1;
      const limit = query.limit ?? 10;
      const skip = (page - 1) * limit;

      const [rows, total] = await Promise.all([
        this.prisma.article.findMany({
          where,
          orderBy,
          skip,
          take: limit,
          include: { tags: true },
        }),
        this.prisma.article.count({ where }),
      ]);

      return { data: rows.map((r) => this.toEntity(r)), total, page, limit };
    }

    const rows = await this.prisma.article.findMany({
      where,
      orderBy,
      include: { tags: true },
    });
    return rows.map((r) => this.toEntity(r));
  }

  async findById(id: string): Promise<Article | undefined> {
    const row = await this.prisma.article.findUnique({
      where: { id },
      include: { tags: true },
    });
    return row ? this.toEntity(row) : undefined;
  }

  async save(article: Article): Promise<Article> {
    const tagConnectOrCreate = article.tags.map((name) => ({
      where: { name },
      create: { name },
    }));

    const row = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.article.findUnique({
        where: { id: article.id },
      });

      if (existing) {
        return tx.article.update({
          where: { id: article.id },
          data: {
            title: article.title,
            content: article.content,
            status: article.status as unknown as PrismaArticleStatus,
            authorId: article.authorId,
            categoryId: article.categoryId,
            tags: {
              set: [],
              connectOrCreate: tagConnectOrCreate,
            },
          },
          include: { tags: true },
        });
      }

      return tx.article.create({
        data: {
          id: article.id,
          title: article.title,
          content: article.content,
          status: article.status as unknown as PrismaArticleStatus,
          authorId: article.authorId,
          categoryId: article.categoryId,
          tags: { connectOrCreate: tagConnectOrCreate },
        },
        include: { tags: true },
      });
    });

    return this.toEntity(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.article.delete({ where: { id } });
  }
}
