import { Article } from '../article.entity';
import { ArticleFilter } from '../article.service';

export const ARTICLE_REPOSITORY = 'ARTICLE_REPOSITORY';

export interface IArticleRepository {
  findAll(filter?: ArticleFilter): Promise<Article[]>;
  findById(id: string): Promise<Article | undefined>;
  save(article: Article): Promise<Article>;
  delete(id: string): Promise<void>;
}
