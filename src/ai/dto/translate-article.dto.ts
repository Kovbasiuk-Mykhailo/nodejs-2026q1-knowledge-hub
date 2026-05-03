import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TranslateArticleDto {
  @ApiProperty({
    description: 'Target language for translation (e.g. "Spanish", "French")',
  })
  @IsString()
  @IsNotEmpty()
  targetLanguage: string;

  @ApiPropertyOptional({
    description: 'Source language (auto-detected if omitted)',
  })
  @IsOptional()
  @IsString()
  sourceLanguage?: string;
}
