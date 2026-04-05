import { Article } from '../article.entity';

export const ARTICLE_REPOSITORY = 'ARTICLE_REPOSITORY';

export interface IArticleRepository {
  findAll(): Article[];
  findById(id: string): Article | undefined;
  save(article: Article): Article;
  delete(id: string): void;
  findByAuthorId(authorId: string): Article[];
  findByCategoryId(categoryId: string): Article[];
}
