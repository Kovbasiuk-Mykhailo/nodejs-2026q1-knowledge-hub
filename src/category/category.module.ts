import { Module, forwardRef } from '@nestjs/common';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { ArticleModule } from '../article/article.module';
import { CATEGORY_REPOSITORY } from './repositories/category-repository.interface';
import { InMemoryCategoryRepository } from './repositories/in-memory-category.repository';

@Module({
  imports: [forwardRef(() => ArticleModule)],
  controllers: [CategoryController],
  providers: [
    CategoryService,
    { provide: CATEGORY_REPOSITORY, useClass: InMemoryCategoryRepository },
  ],
  exports: [CategoryService],
})
export class CategoryModule {}
