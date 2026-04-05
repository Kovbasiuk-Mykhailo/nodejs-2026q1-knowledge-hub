import { IsIn, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ListQueryDto } from '../../common/dto/list-query.dto';

const CATEGORY_SORT_FIELDS = ['id', 'name', 'description'] as const;

export class CategoryQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: CATEGORY_SORT_FIELDS })
  @IsOptional()
  @IsIn(CATEGORY_SORT_FIELDS)
  sortBy?: string;
}
