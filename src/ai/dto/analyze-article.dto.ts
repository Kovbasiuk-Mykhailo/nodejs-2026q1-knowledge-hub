import { IsEnum, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export type AnalyzeTask = 'review' | 'bugs' | 'optimize' | 'explain';

export class AnalyzeArticleDto {
  @ApiPropertyOptional({
    enum: ['review', 'bugs', 'optimize', 'explain'],
    default: 'review',
    description: 'Analysis task type',
  })
  @IsOptional()
  @IsEnum(['review', 'bugs', 'optimize', 'explain'])
  task?: AnalyzeTask;
}
