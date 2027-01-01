import type { GrowthReport, RecentGrowthReportSummary } from '../types/growthEngine';

const DEFAULT_API_BASE = 'https://digitalzenx-chat-proxy.jaalthariamarendar.workers.dev';
const API_BASE = ((import.meta.env.VITE_CHAT_API_URL ?? '').trim() || DEFAULT_API_BASE).replace(
  /\/+$/,
  '',
);

export async function submitGrowthAnalysis(
  url: string,
): Promise<{ jobId: string; cached: boolean; normalizedUrl: string; status: string }> {
  const res = await fetch(`${API_BASE}/api/growth/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: url.trim() }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    jobId?: string;
    cached?: boolean;
    normalizedUrl?: string;
    status?: string;
    error?: string;
  };

  if (!res.ok || !data.jobId) {
    throw new Error(data.error || `Unable to start website analysis (HTTP ${res.status}).`);
  }

  return {
    jobId: data.jobId,
    cached: Boolean(data.cached),
    normalizedUrl: data.normalizedUrl ?? url.trim(),
    status: data.status ?? 'Submitted',
  };
}

export async function fetchGrowthJob(jobId: string, signal?: AbortSignal): Promise<GrowthReport> {
  const res = await fetch(`${API_BASE}/api/growth/jobs/${encodeURIComponent(jobId)}`, {
    method: 'GET',
    signal,
  });
  const data = (await res.json().catch(() => ({}))) as GrowthReport & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Unable to load analysis report (HTTP ${res.status}).`);
  }
  return data;
}

export async function fetchRecentGrowthReports(): Promise<RecentGrowthReportSummary[]> {
  try {
    const res = await fetch(`${API_BASE}/api/growth/reports`, { method: 'GET' });
    if (!res.ok) return [];
    const data = (await res.json()) as { reports?: RecentGrowthReportSummary[] };
    return Array.isArray(data.reports) ? data.reports : [];
  } catch {
    return [];
  }
}
