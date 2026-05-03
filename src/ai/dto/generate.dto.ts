import { IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateDto {
  @ApiProperty({ description: 'Free-form prompt text' })
  @IsString()
  @IsNotEmpty()
  prompt: string;

  @ApiPropertyOptional({
    description:
      'Session ID for conversation context (auto-created if omitted)',
  })
  @IsOptional()
  @IsString()
  sessionId?: string;
}
