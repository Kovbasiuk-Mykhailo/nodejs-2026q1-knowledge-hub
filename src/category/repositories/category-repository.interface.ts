import { Category } from '../category.entity';
import { ListQuery, PaginatedResult } from '../../common/dto/list-query';

export const CATEGORY_REPOSITORY = 'CATEGORY_REPOSITORY';

export interface ICategoryRepository {
  findAll(query?: ListQuery): Promise<Category[] | PaginatedResult<Category>>;
  findById(id: string): Promise<Category | undefined>;
  save(category: Category): Promise<Category>;
  delete(id: string): Promise<void>;
}
