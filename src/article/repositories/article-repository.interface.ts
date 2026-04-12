import { Article } from '../article.entity';
import { ArticleFilter } from '../article.service';
import { ListQuery, PaginatedResult } from '../../common/dto/list-query';

export const ARTICLE_REPOSITORY = 'ARTICLE_REPOSITORY';

export interface IArticleRepository {
  findAll(
    filter?: ArticleFilter,
    query?: ListQuery,
  ): Promise<Article[] | PaginatedResult<Article>>;
  findById(id: string): Promise<Article | undefined>;
  save(article: Article): Promise<Article>;
  delete(id: string): Promise<void>;
}
