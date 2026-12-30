export interface AiSearchSource {
  title: string;
  uri: string;
  domain: string;
}

export interface SearchUsageStats {
  model: string;
  dayKey: string;
  dayCount: number;
  dailyLimit: number;
  dailyRemaining: number;
  monthKey: string;
  monthCount: number;
  monthlyLimit: number;
  monthlyRemaining: number;
  totalTokensMonth: number;
  rateLimitPerMinute: number;
  rateLimitRemaining: number;
  persistence: 'kv' | 'memory';
  lastUpdated: string;
  costNote: string;
}

export interface AiSearchResult {
  query: string;
  answer: string;
  grounded: boolean;
  sources: AiSearchSource[];
  webSearchQueries: string[];
  followUps: string[];
  timestamp: string;
}

export interface SearchHistoryMessage {
  role: 'user' | 'assistant';
  text: string;
}

export interface SearchHistoryItem {
  id: string;
  query: string;
  grounded: boolean;
  sourceCount: number;
  timestamp: string;
}

// Public backend Worker endpoint — zero API keys ever exist in frontend JS.
const DEFAULT_API_BASE = 'https://digitalzenx-chat-proxy.jaalthariamarendar.workers.dev';
const API_BASE = ((import.meta.env.VITE_CHAT_API_URL ?? '').trim() || DEFAULT_API_BASE).replace(
  /\/+$/,
  '',
);

const HISTORY_STORAGE_KEY = 'digitalzenx_ai_search_history_v1';
const MAX_STORED_HISTORY = 15;

export class AiSearchError extends Error {
  status: number;
  code?: string;
  retryAfterSec?: number;
  usage?: SearchUsageStats;

  constructor(
    message: string,
    status: number,
    code?: string,
    retryAfterSec?: number,
    usage?: SearchUsageStats,
  ) {
    super(message);
    this.name = 'AiSearchError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
    this.usage = usage;
  }
}

export async function runAiSearch(
  query: string,
  history: SearchHistoryMessage[] = [],
): Promise<AiSearchResult> {
  const trimmed = query.trim();
  if (trimmed.length < 2) {
    throw new AiSearchError('Please enter at least 2 characters to search.', 400, 'INVALID_QUERY');
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 22000);

  try {
    const res = await fetch(`${API_BASE}/api/search`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        query: trimmed,
        history: history.slice(-6),
      }),
    });

    const data = (await res.json().catch(() => ({}))) as Partial<AiSearchResult> & {
      error?: string;
      code?: string;
      retryAfterSec?: number;
      usage?: SearchUsageStats;
    };

    if (!res.ok) {
      throw new AiSearchError(
        data.error || 'AI Search is temporarily unavailable. Please try again.',
        res.status,
        data.code,
        data.retryAfterSec,
        data.usage,
      );
    }

    if (!data.answer || typeof data.answer !== 'string') {
      throw new AiSearchError('Received an empty response from AI Search.', 502, 'EMPTY_RESPONSE');
    }

    return {
      query: data.query ?? trimmed,
      answer: data.answer,
      grounded: Boolean(data.grounded),
      sources: Array.isArray(data.sources) ? data.sources : [],
      webSearchQueries: Array.isArray(data.webSearchQueries) ? data.webSearchQueries : [],
      followUps: Array.isArray(data.followUps) ? data.followUps : [],
      timestamp: data.timestamp ?? new Date().toISOString(),
    };
  } catch (err) {
    if (err instanceof AiSearchError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new AiSearchError('Search timed out. Please try a shorter query or retry.', 504, 'TIMEOUT');
    }
    throw new AiSearchError(
      'Unable to reach the AI Search service. Please check your connection and try again.',
      0,
      'NETWORK_ERROR',
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

export async function fetchSearchUsage(): Promise<SearchUsageStats | null> {
  try {
    const res = await fetch(`${API_BASE}/api/search/usage`, { method: 'GET' });
    if (!res.ok) return null;
    return (await res.json()) as SearchUsageStats;
  } catch {
    return null;
  }
}

export function loadSearchHistory(): SearchHistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SearchHistoryItem =>
        Boolean(item) && typeof item.query === 'string' && typeof item.id === 'string',
    );
  } catch {
    return [];
  }
}

export function appendSearchHistory(result: AiSearchResult): SearchHistoryItem[] {
  const existing = loadSearchHistory().filter(
    (item) => item.query.toLowerCase() !== result.query.toLowerCase(),
  );
  const next: SearchHistoryItem[] = [
    {
      id: `${Date.now()}`,
      query: result.query,
      grounded: result.grounded,
      sourceCount: result.sources.length,
      timestamp: result.timestamp,
    },
    ...existing,
  ].slice(0, MAX_STORED_HISTORY);

  try {
    window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function clearSearchHistory(): void {
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // ignore
  }
}
