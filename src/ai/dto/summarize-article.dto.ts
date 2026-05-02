import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export type SummarizeMaxLength = 'short' | 'medium' | 'detailed';

export class SummarizeArticleDto {
  @ApiPropertyOptional({
    enum: ['short', 'medium', 'detailed'],
    default: 'medium',
    description: 'Desired summary length',
  })
  @IsOptional()
  @IsEnum(['short', 'medium', 'detailed'])
  maxLength?: SummarizeMaxLength;
}
