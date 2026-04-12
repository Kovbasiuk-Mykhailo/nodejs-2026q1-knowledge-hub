import { Injectable } from '@nestjs/common';
import { Comment } from '../comment.entity';
import { ICommentRepository } from './comment-repository.interface';

@Injectable()
export class InMemoryCommentRepository implements ICommentRepository {
  private comments: Comment[] = [];

  findAll(filter?: { articleId?: string }): Promise<Comment[]> {
    if (filter?.articleId) {
      return Promise.resolve(
        this.comments.filter((c) => c.articleId === filter.articleId),
      );
    }
    return Promise.resolve(this.comments);
  }

  findById(id: string): Promise<Comment | undefined> {
    return Promise.resolve(this.comments.find((c) => c.id === id));
  }

  save(comment: Comment): Promise<Comment> {
    const idx = this.comments.findIndex((c) => c.id === comment.id);
    if (idx === -1) {
      this.comments.push(comment);
    } else {
      this.comments[idx] = comment;
    }
    return Promise.resolve(comment);
  }

  delete(id: string): Promise<void> {
    this.comments = this.comments.filter((c) => c.id !== id);
    return Promise.resolve();
  }

  deleteByArticleId(articleId: string): Promise<void> {
    this.comments = this.comments.filter((c) => c.articleId !== articleId);
    return Promise.resolve();
  }

  deleteByAuthorId(authorId: string): Promise<void> {
    this.comments = this.comments.filter((c) => c.authorId !== authorId);
    return Promise.resolve();
  }
}
