import { Injectable } from '@nestjs/common';
import { Category } from '../category.entity';
import { ICategoryRepository } from './category-repository.interface';

@Injectable()
export class InMemoryCategoryRepository implements ICategoryRepository {
  private categories: Category[] = [];

  findAll(): Promise<Category[]> {
    return Promise.resolve(this.categories);
  }

  findById(id: string): Promise<Category | undefined> {
    return Promise.resolve(this.categories.find((c) => c.id === id));
  }

  save(category: Category): Promise<Category> {
    const idx = this.categories.findIndex((c) => c.id === category.id);
    if (idx === -1) {
      this.categories.push(category);
    } else {
      this.categories[idx] = category;
    }
    return Promise.resolve(category);
  }

  delete(id: string): Promise<void> {
    this.categories = this.categories.filter((c) => c.id !== id);
    return Promise.resolve();
  }
}
