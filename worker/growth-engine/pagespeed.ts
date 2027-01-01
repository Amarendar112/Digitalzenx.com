import type { MetricReading, PageSpeedResult, PerfOpportunity } from './types';

interface PsiAudit {
  id?: string;
  title?: string;
  description?: string;
  score?: number | null;
  displayValue?: string;
  numericValue?: number;
  details?: {
    overallSavingsMs?: number;
    overallSavingsBytes?: number;
    data?: string;
  };
}

interface PsiResponse {
  lighthouseResult?: {
    categories?: {
      performance?: { score?: number | null };
      accessibility?: { score?: number | null };
      'best-practices'?: { score?: number | null };
      seo?: { score?: number | null };
    };
    audits?: Record<string, PsiAudit>;
  };
  loadingExperience?: {
    metrics?: Record<
      string,
      {
        percentile?: number;
        category?: string;
      }
    >;
  };
  error?: { message?: string; code?: number };
}

function toPct(val: number | null | undefined): number | null {
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  return Math.round(val * 100);
}

function rateFromAuditScore(score: number | null | undefined): MetricReading['rating'] {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'unavailable';
  if (score >= 0.9) return 'good';
  if (score >= 0.5) return 'needs-improvement';
  return 'poor';
}

function rateFromCruxCategory(cat: string | undefined): MetricReading['rating'] {
  if (!cat) return 'unavailable';
  const upper = cat.toUpperCase();
  if (upper === 'FAST' || upper === 'GOOD') return 'good';
  if (upper === 'AVERAGE' || upper === 'NEEDS_IMPROVEMENT') return 'needs-improvement';
  if (upper === 'SLOW' || upper === 'POOR') return 'poor';
  return 'unavailable';
}

function unavailableResult(strategy: 'mobile' | 'desktop', errorMessage: string): PageSpeedResult {
  return {
    strategy,
    available: false,
    performanceScore: null,
    accessibilityScore: null,
    bestPracticesScore: null,
    seoScore: null,
    labMetrics: [],
    fieldMetrics: [],
    fieldDataAvailable: false,
    opportunities: [],
    screenshotDataUrl: null,
    errorMessage,
  };
}

export async function runPageSpeedAudit(
  homepageUrl: string,
  strategy: 'mobile' | 'desktop',
  apiKey?: string,
): Promise<PageSpeedResult> {
  const params = new URLSearchParams();
  params.set('url', homepageUrl);
  params.set('strategy', strategy);
  params.append('category', 'performance');
  params.append('category', 'accessibility');
  params.append('category', 'best-practices');
  params.append('category', 'seo');
  if (apiKey?.trim()) {
    params.set('key', apiKey.trim());
  }

  const endpoint = `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`;

  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      signal: AbortSignal.timeout(23_000),
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      let msg = `PageSpeed Insights returned HTTP ${res.status}.`;
      try {
        const err = (await res.json()) as PsiResponse;
        if (res.status === 429) {
          msg = 'PageSpeed Insights free quota temporarily reached. Add PAGESPEED_API_KEY secret for higher quota.';
        } else if (err.error?.message) {
          msg = err.error.message.slice(0, 140);
        }
      } catch {
        // ignore
      }
      return unavailableResult(strategy, msg);
    }

    const data = (await res.json()) as PsiResponse;
    const cats = data.lighthouseResult?.categories;
    const audits = data.lighthouseResult?.audits ?? {};

    const labMetrics: MetricReading[] = [
      {
        key: 'lcp',
        label: 'Largest Contentful Paint (LCP)',
        value: audits['largest-contentful-paint']?.displayValue ?? null,
        numericValue: audits['largest-contentful-paint']?.numericValue ?? null,
        rating: rateFromAuditScore(audits['largest-contentful-paint']?.score),
        source: 'Lab (Lighthouse)',
      },
      {
        key: 'fcp',
        label: 'First Contentful Paint (FCP)',
        value: audits['first-contentful-paint']?.displayValue ?? null,
        numericValue: audits['first-contentful-paint']?.numericValue ?? null,
        rating: rateFromAuditScore(audits['first-contentful-paint']?.score),
        source: 'Lab (Lighthouse)',
      },
      {
        key: 'tbt',
        label: 'Total Blocking Time (TBT)',
        value: audits['total-blocking-time']?.displayValue ?? null,
        numericValue: audits['total-blocking-time']?.numericValue ?? null,
        rating: rateFromAuditScore(audits['total-blocking-time']?.score),
        source: 'Lab (Lighthouse)',
      },
      {
        key: 'cls',
        label: 'Cumulative Layout Shift (CLS)',
        value: audits['cumulative-layout-shift']?.displayValue ?? null,
        numericValue: audits['cumulative-layout-shift']?.numericValue ?? null,
        rating: rateFromAuditScore(audits['cumulative-layout-shift']?.score),
        source: 'Lab (Lighthouse)',
      },
    ];

    // Real-user CrUX field metrics (only shown when actually present)
    const crux = data.loadingExperience?.metrics ?? {};
    const fieldMetrics: MetricReading[] = [];
    if (crux.LARGEST_CONTENTFUL_PAINT_MS?.percentile !== undefined) {
      const ms = crux.LARGEST_CONTENTFUL_PAINT_MS.percentile;
      fieldMetrics.push({
        key: 'field_lcp',
        label: 'LCP (Real Users)',
        value: `${(ms / 1000).toFixed(2)} s`,
        numericValue: ms,
        rating: rateFromCruxCategory(crux.LARGEST_CONTENTFUL_PAINT_MS.category),
        source: 'Field (CrUX)',
      });
    }
    if (crux.INTERACTION_TO_NEXT_PAINT?.percentile !== undefined) {
      const ms = crux.INTERACTION_TO_NEXT_PAINT.percentile;
      fieldMetrics.push({
        key: 'field_inp',
        label: 'INP (Real Users)',
        value: `${ms} ms`,
        numericValue: ms,
        rating: rateFromCruxCategory(crux.INTERACTION_TO_NEXT_PAINT.category),
        source: 'Field (CrUX)',
      });
    }
    if (crux.CUMULATIVE_LAYOUT_SHIFT_SCORE?.percentile !== undefined) {
      const score = crux.CUMULATIVE_LAYOUT_SHIFT_SCORE.percentile / 100;
      fieldMetrics.push({
        key: 'field_cls',
        label: 'CLS (Real Users)',
        value: score.toFixed(2),
        numericValue: score,
        rating: rateFromCruxCategory(crux.CUMULATIVE_LAYOUT_SHIFT_SCORE.category),
        source: 'Field (CrUX)',
      });
    }
    if (crux.FIRST_CONTENTFUL_PAINT_MS?.percentile !== undefined) {
      const ms = crux.FIRST_CONTENTFUL_PAINT_MS.percentile;
      fieldMetrics.push({
        key: 'field_fcp',
        label: 'FCP (Real Users)',
        value: `${(ms / 1000).toFixed(2)} s`,
        numericValue: ms,
        rating: rateFromCruxCategory(crux.FIRST_CONTENTFUL_PAINT_MS.category),
        source: 'Field (CrUX)',
      });
    }

    // Top real optimization opportunities
    const opportunityKeys: { id: string; category: string }[] = [
      { id: 'render-blocking-resources', category: 'Render-Blocking' },
      { id: 'uses-optimized-images', category: 'Images' },
      { id: 'modern-image-formats', category: 'Images' },
      { id: 'offscreen-images', category: 'Images' },
      { id: 'unused-javascript', category: 'JavaScript' },
      { id: 'unused-css-rules', category: 'CSS' },
      { id: 'uses-long-cache-ttl', category: 'Caching' },
      { id: 'uses-text-compression', category: 'Compression' },
      { id: 'server-response-time', category: 'Server' },
    ];

    const opportunities: PerfOpportunity[] = [];
    for (const item of opportunityKeys) {
      const audit = audits[item.id];
      if (!audit || typeof audit.score !== 'number' || audit.score >= 0.9) continue;
      const ms = audit.details?.overallSavingsMs;
      const bytes = audit.details?.overallSavingsBytes;
      const savingsParts: string[] = [];
      if (typeof ms === 'number' && ms >= 50) savingsParts.push(`~${Math.round(ms)} ms`);
      if (typeof bytes === 'number' && bytes >= 10_240) {
        savingsParts.push(`~${Math.round(bytes / 1024)} KB`);
      }
      opportunities.push({
        title: audit.title ?? item.id,
        description: (audit.description ?? '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').slice(0, 180),
        savingsText: savingsParts.length > 0 ? savingsParts.join(' / ') : audit.displayValue ?? null,
        category: item.category,
      });
      if (opportunities.length >= 6) break;
    }

    // Real rendered homepage screenshot returned directly by Lighthouse (free!)
    const rawScreenshot = audits['final-screenshot']?.details?.data;
    const screenshotDataUrl =
      typeof rawScreenshot === 'string' && rawScreenshot.startsWith('data:image/')
        ? rawScreenshot
        : null;

    return {
      strategy,
      available: true,
      performanceScore: toPct(cats?.performance?.score),
      accessibilityScore: toPct(cats?.accessibility?.score),
      bestPracticesScore: toPct(cats?.['best-practices']?.score),
      seoScore: toPct(cats?.seo?.score),
      labMetrics,
      fieldMetrics,
      fieldDataAvailable: fieldMetrics.length > 0,
      opportunities,
      screenshotDataUrl,
      errorMessage: null,
    };
  } catch {
    return unavailableResult(
      strategy,
      'PageSpeed Insights request timed out or was unreachable. Try again in a moment.',
    );
  }
}
