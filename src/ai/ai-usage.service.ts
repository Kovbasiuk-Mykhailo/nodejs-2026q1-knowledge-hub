import { Injectable } from '@nestjs/common';

export interface UsageSnapshot {
  total: number;
  byEndpoint: Record<string, number>;
  tokens: { total: number };
  latency: Record<string, { avgMs: number; count: number }>;
  cache: { hits: number; misses: number; hitRatio: number };
}

interface LatencyAccumulator {
  sumMs: number;
  count: number;
}

const SESSION_TTL_MS = 30 * 60 * 1_000; // 30 minutes

export interface ConversationMessage {
  role: 'user' | 'model';
  text: string;
}

interface SessionEntry {
  messages: ConversationMessage[];
  lastAccess: number;
}

@Injectable()
export class AiUsageService {
  private total = 0;
  private readonly byEndpoint: Record<string, number> = {};
  private totalTokens = 0;
  private readonly latencyMap: Record<string, LatencyAccumulator> = {};
  private cacheHits = 0;
  private cacheMisses = 0;
  private readonly sessions = new Map<string, SessionEntry>();

  recordRequest(endpoint: string): void {
    this.total++;
    this.byEndpoint[endpoint] = (this.byEndpoint[endpoint] ?? 0) + 1;
  }

  recordTokens(count: number): void {
    this.totalTokens += count;
  }

  recordLatency(endpoint: string, ms: number): void {
    if (!this.latencyMap[endpoint]) {
      this.latencyMap[endpoint] = { sumMs: 0, count: 0 };
    }
    this.latencyMap[endpoint].sumMs += ms;
    this.latencyMap[endpoint].count++;
  }

  recordCacheHit(): void {
    this.cacheHits++;
  }

  recordCacheMiss(): void {
    this.cacheMisses++;
  }

  getSnapshot(): UsageSnapshot {
    const latency: Record<string, { avgMs: number; count: number }> = {};
    for (const [ep, acc] of Object.entries(this.latencyMap)) {
      latency[ep] = {
        avgMs: acc.count > 0 ? Math.round(acc.sumMs / acc.count) : 0,
        count: acc.count,
      };
    }
    const totalCacheRequests = this.cacheHits + this.cacheMisses;
    const hitRatio =
      totalCacheRequests > 0
        ? Math.round((this.cacheHits / totalCacheRequests) * 100) / 100
        : 0;

    return {
      total: this.total,
      byEndpoint: { ...this.byEndpoint },
      tokens: { total: this.totalTokens },
      latency,
      cache: {
        hits: this.cacheHits,
        misses: this.cacheMisses,
        hitRatio,
      },
    };
  }

  getOrCreateSession(sessionId?: string): {
    sessionId: string;
    messages: ConversationMessage[];
  } {
    this.pruneExpiredSessions();

    if (sessionId) {
      const entry = this.sessions.get(sessionId);
      if (entry) {
        entry.lastAccess = Date.now();
        return { sessionId, messages: entry.messages };
      }
    }

    const newId = sessionId ?? this.generateId();
    this.sessions.set(newId, { messages: [], lastAccess: Date.now() });
    return { sessionId: newId, messages: [] };
  }

  appendSessionMessages(
    sessionId: string,
    userText: string,
    modelText: string,
  ): void {
    const entry = this.sessions.get(sessionId);
    if (!entry) return;
    entry.messages.push({ role: 'user', text: userText });
    entry.messages.push({ role: 'model', text: modelText });
    entry.lastAccess = Date.now();
  }

  private pruneExpiredSessions(): void {
    const now = Date.now();
    for (const [id, entry] of this.sessions.entries()) {
      if (now - entry.lastAccess > SESSION_TTL_MS) {
        this.sessions.delete(id);
      }
    }
  }

  private generateId(): string {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  }
}
