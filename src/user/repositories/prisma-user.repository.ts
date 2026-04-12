import { Injectable } from '@nestjs/common';
import { UserRole as PrismaUserRole } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { User } from '../user.entity';
import { IUserRepository } from './user-repository.interface';
import { UserRole } from '../../common/enums/user-role.enum';

@Injectable()
export class PrismaUserRepository implements IUserRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toEntity(prismaUser: {
    id: string;
    login: string;
    password: string;
    role: PrismaUserRole;
    createdAt: Date;
    updatedAt: Date;
  }): User {
    return {
      id: prismaUser.id,
      login: prismaUser.login,
      password: prismaUser.password,
      role: prismaUser.role as unknown as UserRole,
      createdAt: prismaUser.createdAt.getTime(),
      updatedAt: prismaUser.updatedAt.getTime(),
    };
  }

  async findAll(): Promise<User[]> {
    const users = await this.prisma.user.findMany();
    return users.map((u) => this.toEntity(u));
  }

  async findById(id: string): Promise<User | undefined> {
    const user = await this.prisma.user.findUnique({ where: { id } });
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
