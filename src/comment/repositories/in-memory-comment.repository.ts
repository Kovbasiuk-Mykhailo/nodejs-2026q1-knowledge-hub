import { Injectable } from '@nestjs/common';
import { Comment } from '../comment.entity';
import { ICommentRepository } from './comment-repository.interface';

@Injectable()
export class InMemoryCommentRepository implements ICommentRepository {
  private comments: Comment[] = [];

  findAll(filter?: { articleId?: string }): Comment[] {
    if (filter?.articleId) {
      return this.comments.filter((c) => c.articleId === filter.articleId);
    }
    return this.comments;
  }

  findById(id: string): Comment | undefined {
    return this.comments.find((c) => c.id === id);
  }

  save(comment: Comment): Comment {
    const idx = this.comments.findIndex((c) => c.id === comment.id);
    if (idx === -1) {
      this.comments.push(comment);
    } else {
      this.comments[idx] = comment;
    }
    return comment;
  }

  delete(id: string): void {
    this.comments = this.comments.filter((c) => c.id !== id);
  }

  deleteByArticleId(articleId: string): void {
    this.comments = this.comments.filter((c) => c.articleId !== articleId);
  }

  deleteByAuthorId(authorId: string): void {
    this.comments = this.comments.filter((c) => c.authorId !== authorId);
  }
}
