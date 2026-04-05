import { IsEnum, IsIn, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ListQueryDto } from '../../common/dto/list-query.dto';
import { ArticleStatus } from '../../common/enums/article-status.enum';

const ARTICLE_SORT_FIELDS = [
  'id',
  'title',
  'status',
  'createdAt',
  'updatedAt',
] as const;

export class ArticleQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ArticleStatus })
  @IsOptional()
  @IsEnum(ArticleStatus)
  status?: ArticleStatus;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  tag?: string;

  @ApiPropertyOptional({ enum: ARTICLE_SORT_FIELDS })
  @IsOptional()
  @IsIn(ARTICLE_SORT_FIELDS)
  sortBy?: string;
}
