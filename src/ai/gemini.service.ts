import { Injectable, Logger } from '@nestjs/common';
import {
  GeminiContent,
  GeminiRequestBody,
  GeminiResponseBody,
} from './interfaces/gemini.interface';
import {
  ServiceUnavailableError,
  GeminiAuthError,
} from '../common/errors/app-errors';

const TIMEOUT_MS = 30_000;
const MAX_RETRIES = 3;
const RETRY_DELAYS_MS = [1_000, 2_000, 4_000];

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly model: string;

  constructor() {
    this.apiKey = process.env.GEMINI_API_KEY ?? '';
    this.baseUrl =
      process.env.GEMINI_API_BASE_URL ??
      'https://generativelanguage.googleapis.com';
    this.model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash';
  }

  async generate(
    contents: GeminiContent[],
  ): Promise<{ text: string; totalTokens: number }> {
    const url = `${this.baseUrl}/v1beta/models/${this.model}:generateContent?key=${this.apiKey}`;

    const body: GeminiRequestBody = { contents };

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      let responseData: GeminiResponseBody;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

        let response: Response;
        try {
          response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timer);
        }

        if (response.status === 401 || response.status === 403) {
          this.logger.error(`Gemini auth error: HTTP ${response.status}`);
          throw new GeminiAuthError('Gemini API authentication failed');
        }

        if (response.status === 429) {
          if (attempt < MAX_RETRIES) {
            const delay = RETRY_DELAYS_MS[attempt];
            this.logger.warn(
              `Gemini upstream rate limit (attempt ${attempt + 1}/${MAX_RETRIES}), retrying in ${delay}ms`,
            );
            await this.sleep(delay);
            continue;
          }
          throw new ServiceUnavailableError(
            'Gemini API rate limit exceeded, please try again later',
          );
        }

        if (!response.ok) {
          const errText = await response.text().catch(() => '');
          this.logger.error(
            `Gemini API error HTTP ${response.status}: ${errText.slice(0, 200)}`,
          );
          throw new ServiceUnavailableError(
            `Gemini API returned HTTP ${response.status}`,
          );
        }

        responseData = (await response.json()) as GeminiResponseBody;
      } catch (err) {
        if (
          err instanceof ServiceUnavailableError ||
          err instanceof GeminiAuthError
        ) {
          throw err;
        }
        const msg = err instanceof Error ? err.message : String(err);
        this.logger.error(`Gemini fetch error: ${msg}`);
        throw new ServiceUnavailableError(
          'Gemini API is temporarily unavailable',
        );
      }

      const text =
        responseData.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      const totalTokens = responseData.usageMetadata?.totalTokenCount ?? 0;

      return { text, totalTokens };
    }

    throw new ServiceUnavailableError('Gemini API is temporarily unavailable');
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
