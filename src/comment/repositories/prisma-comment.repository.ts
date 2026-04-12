import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { Comment } from '../comment.entity';
import { ICommentRepository } from './comment-repository.interface';

@Injectable()
export class PrismaCommentRepository implements ICommentRepository {
  constructor(private readonly prisma: PrismaService) {}

  private toEntity(row: {
    id: string;
    content: string;
    articleId: string;
    authorId: string | null;
    createdAt: Date;
  }): Comment {
    return {
      id: row.id,
      content: row.content,
      articleId: row.articleId,
      authorId: row.authorId,
      createdAt: row.createdAt.getTime(),
    };
  }

  async findAll(filter?: { articleId?: string }): Promise<Comment[]> {
    const rows = await this.prisma.comment.findMany({
      where: filter?.articleId ? { articleId: filter.articleId } : undefined,
    });
    return rows.map((r) => this.toEntity(r));
  }

  async findById(id: string): Promise<Comment | undefined> {
    const row = await this.prisma.comment.findUnique({ where: { id } });
    return row ? this.toEntity(row) : undefined;
  }

  async save(comment: Comment): Promise<Comment> {
    const row = await this.prisma.comment.upsert({
      where: { id: comment.id },
      create: {
        id: comment.id,
        content: comment.content,
        articleId: comment.articleId,
        authorId: comment.authorId,
      },
      update: {
        content: comment.content,
        authorId: comment.authorId,
      },
    });
    return this.toEntity(row);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.comment.delete({ where: { id } });
  }

  async deleteByArticleId(articleId: string): Promise<void> {
    await this.prisma.comment.deleteMany({ where: { articleId } });
  }

  async deleteByAuthorId(authorId: string): Promise<void> {
    await this.prisma.comment.deleteMany({ where: { authorId } });
  }
}
