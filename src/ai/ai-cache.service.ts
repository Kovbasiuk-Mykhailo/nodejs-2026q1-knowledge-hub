import { Injectable } from '@nestjs/common';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

@Injectable()
export class AiCacheService {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly ttlMs: number;

  constructor() {
    const ttlSec = parseInt(process.env.AI_CACHE_TTL_SEC ?? '300', 10);
    this.ttlMs = ttlSec * 1_000;
  }

  buildKey(
    endpoint: string,
    articleId: string,
    updatedAt: number,
    params: Record<string, string | undefined>,
  ): string {
    const stableParams = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k] ?? ''}`)
      .join('&');
    return `${endpoint}:${articleId}:${updatedAt}:${stableParams}`;
  }

  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value as T;
  }

  set<T>(key: string, value: T): void {
    this.store.set(key, { value, expiresAt: Date.now() + this.ttlMs });
  }
}
