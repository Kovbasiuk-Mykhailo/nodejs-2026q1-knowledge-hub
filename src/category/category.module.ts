import { Module } from '@nestjs/common';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';
import { CATEGORY_REPOSITORY } from './repositories/category-repository.interface';
import { PrismaCategoryRepository } from './repositories/prisma-category.repository';

@Module({
  controllers: [CategoryController],
  providers: [
    CategoryService,
    { provide: CATEGORY_REPOSITORY, useClass: PrismaCategoryRepository },
  ],
  exports: [CategoryService],
})
export class CategoryModule {}
