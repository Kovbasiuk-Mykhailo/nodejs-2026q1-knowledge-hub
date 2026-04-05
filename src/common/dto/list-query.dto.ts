import { IntersectionType } from '@nestjs/swagger';
import { PaginationDto } from './pagination.dto';
import { SortingDto } from './sorting.dto';

export class ListQueryDto extends IntersectionType(PaginationDto, SortingDto) {}
