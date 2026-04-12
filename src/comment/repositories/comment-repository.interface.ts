import { Comment } from '../comment.entity';

export const COMMENT_REPOSITORY = 'COMMENT_REPOSITORY';

export interface ICommentRepository {
  findAll(filter?: { articleId?: string }): Promise<Comment[]>;
  findById(id: string): Promise<Comment | undefined>;
  save(comment: Comment): Promise<Comment>;
  delete(id: string): Promise<void>;
  deleteByArticleId(articleId: string): Promise<void>;
  deleteByAuthorId(authorId: string): Promise<void>;
}
