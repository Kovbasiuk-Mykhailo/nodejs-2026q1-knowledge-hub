import { IsIn, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ListQueryDto } from '../../common/dto/list-query.dto';

const USER_SORT_FIELDS = [
  'id',
  'login',
  'role',
  'createdAt',
  'updatedAt',
] as const;

export class UserQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: USER_SORT_FIELDS })
  @IsOptional()
  @IsIn(USER_SORT_FIELDS)
  sortBy?: string;
}
