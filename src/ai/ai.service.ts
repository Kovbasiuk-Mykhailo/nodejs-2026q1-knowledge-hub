import { Injectable, Logger } from '@nestjs/common';
import { ArticleService } from '../article/article.service';
import { GeminiService } from './gemini.service';
import { AiCacheService } from './ai-cache.service';
import { AiUsageService } from './ai-usage.service';
import { NotFoundError } from '../common/errors/app-errors';
import {
  buildSummarizePrompt,
  buildTranslatePrompt,
  buildAnalyzePrompt,
  buildGeneratePrompt,
} from './prompts/ai-prompts';
import { SummarizeMaxLength } from './dto/summarize-article.dto';
import { AnalyzeTask } from './dto/analyze-article.dto';

export interface SummarizeResult {
  articleId: string;
  summary: string;
  originalLength: number;
  summaryLength: number;
}

export interface TranslateResult {
  articleId: string;
  translatedText: string;
  detectedLanguage: string;
}

export interface AnalyzeResult {
  articleId: string;
  analysis: string;
  suggestions: string[];
  severity: 'info' | 'warning' | 'error';
}

export interface GenerateResult {
  text: string;
  sessionId: string;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly articleService: ArticleService,
    private readonly geminiService: GeminiService,
    private readonly cacheService: AiCacheService,
    private readonly usageService: AiUsageService,
  ) {}

  async summarize(
    articleId: string,
    maxLength: SummarizeMaxLength = 'medium',
  ): Promise<SummarizeResult> {
    const article = await this.articleService.findOne(articleId);
    if (!article) throw new NotFoundError(`Article ${articleId} not found`);

    const cacheKey = this.cacheService.buildKey(
      'summarize',
      articleId,
      article.updatedAt,
      {
        maxLength,
      },
    );
    const cached = this.cacheService.get<SummarizeResult>(cacheKey);
    if (cached) {
      this.usageService.recordCacheHit();
      this.usageService.recordRequest('summarize');
      return cached;
    }
    this.usageService.recordCacheMiss();

    const prompt = buildSummarizePrompt(article, maxLength);
    const start = Date.now();
    const { text, totalTokens } = await this.geminiService.generate([
      { role: 'user', parts: [{ text: prompt }] },
    ]);
    const latencyMs = Date.now() - start;

    this.usageService.recordRequest('summarize');
    this.usageService.recordLatency('summarize', latencyMs);
    this.usageService.recordTokens(totalTokens);

    const result: SummarizeResult = {
      articleId,
      summary: text.trim(),
      originalLength: article.content.length,
      summaryLength: text.trim().length,
    };

    this.cacheService.set(cacheKey, result);
    return result;
  }

  async translate(
    articleId: string,
    targetLanguage: string,
    sourceLanguage?: string,
  ): Promise<TranslateResult> {
    const article = await this.articleService.findOne(articleId);
    if (!article) throw new NotFoundError(`Article ${articleId} not found`);

    const cacheKey = this.cacheService.buildKey(
      'translate',
      articleId,
      article.updatedAt,
      {
        targetLanguage,
        sourceLanguage,
      },
    );
    const cached = this.cacheService.get<TranslateResult>(cacheKey);
    if (cached) {
      this.usageService.recordCacheHit();
      this.usageService.recordRequest('translate');
      return cached;
    }
    this.usageService.recordCacheMiss();

    const prompt = buildTranslatePrompt(
      article,
      targetLanguage,
      sourceLanguage,
    );
    const start = Date.now();
    const { text, totalTokens } = await this.geminiService.generate([
      { role: 'user', parts: [{ text: prompt }] },
    ]);
    const latencyMs = Date.now() - start;

    this.usageService.recordRequest('translate');
    this.usageService.recordLatency('translate', latencyMs);
    this.usageService.recordTokens(totalTokens);

    const parsed = this.parseJsonSafe<{
      translatedText?: string;
      detectedLanguage?: string;
    }>(text);
    const result: TranslateResult = {
      articleId,
      translatedText: parsed?.translatedText ?? text.trim(),
      detectedLanguage: parsed?.detectedLanguage ?? sourceLanguage ?? 'unknown',
    };

    this.cacheService.set(cacheKey, result);
    return result;
  }

  async analyze(
    articleId: string,
    task: AnalyzeTask = 'review',
  ): Promise<AnalyzeResult> {
    const article = await this.articleService.findOne(articleId);
    if (!article) throw new NotFoundError(`Article ${articleId} not found`);

    const prompt = buildAnalyzePrompt(article, task);
    const start = Date.now();
    const { text, totalTokens } = await this.geminiService.generate([
      { role: 'user', parts: [{ text: prompt }] },
    ]);
    const latencyMs = Date.now() - start;

    this.usageService.recordRequest('analyze');
    this.usageService.recordLatency('analyze', latencyMs);
    this.usageService.recordTokens(totalTokens);

    const parsed = this.parseJsonSafe<{
      analysis?: string;
      suggestions?: unknown[];
      severity?: string;
    }>(text);

    const VALID_SEVERITIES = ['info', 'warning', 'error'] as const;
    type Severity = (typeof VALID_SEVERITIES)[number];

    const rawSeverity = parsed?.severity;
    const severity: Severity = VALID_SEVERITIES.includes(
      rawSeverity as Severity,
    )
      ? (rawSeverity as Severity)
      : 'info';

    const suggestions = Array.isArray(parsed?.suggestions)
      ? parsed.suggestions.filter((s): s is string => typeof s === 'string')
      : [];

    return {
      articleId,
      analysis:
        typeof parsed?.analysis === 'string' ? parsed.analysis : text.trim(),
      suggestions,
      severity,
    };
  }

  async generate(prompt: string, sessionId?: string): Promise<GenerateResult> {
    const session = this.usageService.getOrCreateSession(sessionId);

    const contents = [
      ...session.messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      { role: 'user' as const, parts: [{ text: buildGeneratePrompt(prompt) }] },
    ];

    const start = Date.now();
    const { text, totalTokens } = await this.geminiService.generate(contents);
    const latencyMs = Date.now() - start;

    this.usageService.recordRequest('generate');
    this.usageService.recordLatency('generate', latencyMs);
    this.usageService.recordTokens(totalTokens);
    this.usageService.appendSessionMessages(session.sessionId, prompt, text);

    return { text: text.trim(), sessionId: session.sessionId };
  }

  private parseJsonSafe<T>(raw: string): T | null {
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) return null;
      return JSON.parse(match[0]) as T;
    } catch {
      this.logger.warn('Failed to parse JSON from Gemini response');
      return null;
    }
  }
}
