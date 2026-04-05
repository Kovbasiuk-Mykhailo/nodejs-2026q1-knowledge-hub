import { Comment } from '../comment.entity';

export const COMMENT_REPOSITORY = 'COMMENT_REPOSITORY';

export interface ICommentRepository {
  findAll(filter?: { articleId?: string }): Comment[];
  findById(id: string): Comment | undefined;
  save(comment: Comment): Comment;
  delete(id: string): void;
  deleteByArticleId(articleId: string): void;
  deleteByAuthorId(authorId: string): void;
}
