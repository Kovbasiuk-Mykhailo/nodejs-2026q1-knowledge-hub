import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Category } from '../category.entity';
import { ICategoryRepository } from './category-repository.interface';
import { ListQuery, PaginatedResult } from '../../common/dto/list-query';

@Injectable()
export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(
    query: ListQuery = {},
  ): Promise<Category[] | PaginatedResult<Category>> {
    const orderBy = query.sortBy
      ? ({
          [query.sortBy]: query.order ?? 'asc',
        } as Prisma.CategoryOrderByWithRelationInput)
      : undefined;

    if (query.page !== undefined || query.limit !== undefined) {
      const page = query.page ?? 1;
      const limit = query.limit ?? 10;
      const skip = (page - 1) * limit;

      const [rows, total] = await Promise.all([
        this.prisma.category.findMany({ orderBy, skip, take: limit }),
        this.prisma.category.count(),
      ]);
      return { data: rows, total, page, limit };
    }

    return this.prisma.category.findMany({ orderBy });
  }

  async findById(id: string): Promise<Category | undefined> {
    const category = await this.prisma.category.findUnique({ where: { id } });
    return category ?? undefined;
  }

  async save(category: Category): Promise<Category> {
    return this.prisma.category.upsert({
      where: { id: category.id },
      create: {
        id: category.id,
        name: category.name,
        description: category.description,
      },
      update: {
        name: category.name,
        description: category.description,
      },
    });
  }

  async delete(id: string): Promise<void> {
    await this.prisma.category.delete({ where: { id } });
  }
}
