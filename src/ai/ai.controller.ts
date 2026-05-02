import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../auth/decorators/public.decorator';
import { AiThrottlerGuard } from './ai-throttler.guard';
import { AiService } from './ai.service';
import { AiUsageService } from './ai-usage.service';
import { SummarizeArticleDto } from './dto/summarize-article.dto';
import { TranslateArticleDto } from './dto/translate-article.dto';
import { AnalyzeArticleDto } from './dto/analyze-article.dto';
import { GenerateDto } from './dto/generate.dto';

@ApiTags('AI')
@Public()
@UseGuards(AiThrottlerGuard)
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
    private readonly usageService: AiUsageService,
  ) {}

  @Post('articles/:articleId/summarize')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Summarize an article using AI' })
  @ApiResponse({ status: 200, description: 'Summary generated' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  summarize(
    @Param('articleId', ParseUUIDPipe) articleId: string,
    @Body() dto: SummarizeArticleDto,
  ) {
    return this.aiService.summarize(articleId, dto.maxLength);
  }

  @Post('articles/:articleId/translate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Translate an article using AI' })
  @ApiResponse({ status: 200, description: 'Translation generated' })
  @ApiResponse({
    status: 400,
    description: 'Validation error or missing targetLanguage',
  })
  @ApiResponse({ status: 404, description: 'Article not found' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  translate(
    @Param('articleId', ParseUUIDPipe) articleId: string,
    @Body() dto: TranslateArticleDto,
  ) {
    return this.aiService.translate(
      articleId,
      dto.targetLanguage,
      dto.sourceLanguage,
    );
  }

  @Post('articles/:articleId/analyze')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Analyze article content using AI' })
  @ApiResponse({ status: 200, description: 'Analysis generated' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 404, description: 'Article not found' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  analyze(
    @Param('articleId', ParseUUIDPipe) articleId: string,
    @Body() dto: AnalyzeArticleDto,
  ) {
    return this.aiService.analyze(articleId, dto.task);
  }

  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generic AI generation with optional conversation context',
  })
  @ApiResponse({ status: 200, description: 'Text generated' })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 429, description: 'Rate limit exceeded' })
  generate(@Body() dto: GenerateDto) {
    return this.aiService.generate(dto.prompt, dto.sessionId);
  }

  @Get('usage')
  @ApiOperation({ summary: 'Get AI usage statistics' })
  @ApiResponse({ status: 200, description: 'Usage statistics' })
  getUsage() {
    return this.usageService.getSnapshot();
  }
}
