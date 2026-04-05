import {
  forwardRef,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Category } from './category.entity';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { ArticleService } from '../article/article.service';
import {
  ICategoryRepository,
  CATEGORY_REPOSITORY,
} from './repositories/category-repository.interface';
import {
  ListQuery,
  PaginatedResult,
  applyListQuery,
} from '../common/dto/list-query';

@Injectable()
export class CategoryService {
  constructor(
    @Inject(CATEGORY_REPOSITORY)
    private readonly categoryRepository: ICategoryRepository,
    @Inject(forwardRef(() => ArticleService))
    private readonly articleService: ArticleService,
  ) {}

  findAll(query: ListQuery = {}): Category[] | PaginatedResult<Category> {
    return applyListQuery(this.categoryRepository.findAll(), query);
  }

  findOne(id: string): Category {
    const category = this.categoryRepository.findById(id);
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return category;
  }

  create(dto: CreateCategoryDto): Category {
    const category: Category = {
      id: randomUUID(),
      name: dto.name,
      description: dto.description,
    };
    return this.categoryRepository.save(category);
  }

  update(id: string, dto: UpdateCategoryDto): Category {
    const category = this.findOne(id);
    if (dto.name !== undefined) category.name = dto.name;
    if (dto.description !== undefined) category.description = dto.description;
    return this.categoryRepository.save(category);
  }

  remove(id: string): void {
    const category = this.categoryRepository.findById(id);
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    this.articleService.nullifyCategoryId(id);
    this.categoryRepository.delete(id);
  }
}
