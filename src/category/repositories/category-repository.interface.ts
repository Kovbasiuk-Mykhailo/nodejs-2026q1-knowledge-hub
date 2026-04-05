import { Category } from '../category.entity';

export const CATEGORY_REPOSITORY = 'CATEGORY_REPOSITORY';

export interface ICategoryRepository {
  findAll(): Category[];
  findById(id: string): Category | undefined;
  save(category: Category): Category;
  delete(id: string): void;
}
