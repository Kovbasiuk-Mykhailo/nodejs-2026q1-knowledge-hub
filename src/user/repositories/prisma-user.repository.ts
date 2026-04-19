import { Injectable } from '@nestjs/common';
import { UserRole as PrismaUserRole, Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { User } from '../user.entity';
import { IUserRepository } from './user-repository.interface';
import { UserRole } from '../../common/enums/user-role.enum';
import { ListQuery, PaginatedResult } from '../../common/dto/list-query';

@Injectable()
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toEntity(row: {
    id: string;
    login: string;
    password: string;
    role: PrismaUserRole;
    createdAt: Date;
    updatedAt: Date;
  }): User {
    return {
      id: row.id,
      login: row.login,
      password: row.password,
      role: row.role as unknown as UserRole,
      createdAt: row.createdAt.getTime(),
      updatedAt: row.updatedAt.getTime(),
    };
  }

  async findAll(
    query: ListQuery = {},
  ): Promise<User[] | PaginatedResult<User>> {
    const orderBy = query.sortBy
      ? ({
          [query.sortBy]: query.order ?? 'asc',
        } as Prisma.UserOrderByWithRelationInput)
      : undefined;

    if (query.page !== undefined || query.limit !== undefined) {
      const page = query.page ?? 1;
      const limit = query.limit ?? 10;
      const skip = (page - 1) * limit;

      const [rows, total] = await Promise.all([
        this.prisma.user.findMany({ orderBy, skip, take: limit }),
        this.prisma.user.count(),
      ]);
      return { data: rows.map((r) => this.toEntity(r)), total, page, limit };
    }

    const rows = await this.prisma.user.findMany({ orderBy });
    return rows.map((r) => this.toEntity(r));
  }

  async findById(id: string): Promise<User | undefined> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? this.toEntity(user) : undefined;
  }

  async findByLogin(login: string): Promise<User | undefined> {
    const user = await this.prisma.user.findUnique({ where: { login } });
    return user ? this.toEntity(user) : undefined;
  }

  async save(user: User): Promise<User> {
    const saved = await this.prisma.user.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        login: user.login,
        password: user.password,
        role: user.role as unknown as PrismaUserRole,
      },
      update: {
        login: user.login,
        password: user.password,
        role: user.role as unknown as PrismaUserRole,
      },
    });
    return this.toEntity(saved);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.user.delete({ where: { id } });
  }
}
