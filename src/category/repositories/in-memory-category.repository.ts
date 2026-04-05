import { Injectable } from '@nestjs/common';
import { Category } from '../category.entity';
import { ICategoryRepository } from './category-repository.interface';

@Injectable()
export class InMemoryCategoryRepository implements ICategoryRepository {
  private categories: Category[] = [];

  findAll(): Category[] {
    return this.categories;
  }

  findById(id: string): Category | undefined {
    return this.categories.find((c) => c.id === id);
  }

  save(category: Category): Category {
    const idx = this.categories.findIndex((c) => c.id === category.id);
    if (idx === -1) {
      this.categories.push(category);
    } else {
      this.categories[idx] = category;
    }
    return category;
  }

  delete(id: string): void {
    this.categories = this.categories.filter((c) => c.id !== id);
  }
}
