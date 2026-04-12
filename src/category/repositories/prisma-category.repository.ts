import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Category } from '../category.entity';
import { ICategoryRepository } from './category-repository.interface';

@Injectable()
export class PrismaCategoryRepository implements ICategoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<Category[]> {
    return this.prisma.category.findMany();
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
