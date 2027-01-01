import { crawlHomepageOnly } from './crawler';
import { generateGrowthRecommendations } from './gemini-engine';
import { runPageSpeedAudit } from './pagespeed';
import { runSecurityAssessment } from './security-engine';
import { sha256Hex, type NormalizedTarget } from './security-utils';
import { runSeoAudit } from './seo-engine';
import type {
  GrowthEnv,
  HomepageExtract,
  JobStatus,
  PageSpeedResult,
  SecurityAssessmentResult,
  SeoAuditResult,
} from './types';

function computeOverallScore(
  seoScore: number,
  mobilePerf: number | null,
  desktopPerf: number | null,
  securityStatus: string,
): number {
  const secScore =
    securityStatus === 'No known indicators detected'
      ? 92
      : securityStatus === 'Security issues identified'
        ? 64
        : securityStatus === 'Suspicious activity detected'
          ? 38
          : securityStatus === 'Possible compromise indicators detected'
            ? 15
            : 55;

  const components: { val: number; weight: number }[] = [
    { val: seoScore, weight: 0.35 },
    { val: secScore, weight: 0.25 },
  ];
  if (mobilePerf !== null) components.push({ val: mobilePerf, weight: 0.22 });
  if (desktopPerf !== null) components.push({ val: desktopPerf, weight: 0.18 });

  const totalWeight = components.reduce((sum, c) => sum + c.weight, 0);
  const weighted = components.reduce((sum, c) => sum + c.val * c.weight, 0);
  return Math.round(weighted / totalWeight);
}

async function setJobStatus(
  env: GrowthEnv,
  jobId: string,
  status: JobStatus,
  progressPct: number,
  message: string,
): Promise<void> {
  if (!env.GROWTH_DB) return;
  await env.GROWTH_DB.prepare(
    `UPDATE analysis_requests SET status = ?, progress_pct = ?, current_step_message = ?, updated_at = datetime('now') WHERE id = ?`,
  )
    .bind(status, progressPct, message, jobId)
    .run();
}

export async function createGrowthJob(
  env: GrowthEnv,
  target: NormalizedTarget,
  clientIp: string,
): Promise<{ jobId: string; cached: boolean } | { error: string; status: number }> {
  const db = env.GROWTH_DB;
  if (!db) {
    return { error: 'Database binding (GROWTH_DB) is not configured.', status: 503 };
  }

  const ipHash = await sha256Hex(`${clientIp}:digitalzenx-salt-v1`);
  const rateLimitHour = Number.parseInt(env.GROWTH_RATE_LIMIT_PER_HOUR ?? '12', 10) || 12;
  const cacheMinutes = Number.parseInt(env.GROWTH_CACHE_MINUTES ?? '20', 10) || 20;

  // Enforce per-client hourly rate limit using D1
  const recentCount = await db
    .prepare(
      `SELECT COUNT(*) AS cnt FROM analysis_requests WHERE client_ip_hash = ? AND created_at >= datetime('now', '-1 hour')`,
    )
    .bind(ipHash)
    .first<{ cnt: number }>();

  if ((recentCount?.cnt ?? 0) >= rateLimitHour) {
    return {
      error: `Rate limit reached (${rateLimitHour} website analyses per hour). Please wait and try again.`,
      status: 429,
    };
  }

  // Return recent cached completed report for duplicate URLs within cache window
  const cachedRow = await db
    .prepare(
      `SELECT id FROM analysis_requests WHERE normalized_url = ? AND status = 'Completed' AND completed_at >= datetime('now', ?) ORDER BY completed_at DESC LIMIT 1`,
    )
    .bind(target.normalizedUrl, `-${cacheMinutes} minutes`)
    .first<{ id: string }>();

  if (cachedRow?.id) {
    return { jobId: cachedRow.id, cached: true };
  }

  // Upsert website record
  await db
    .prepare(
      `INSERT INTO websites (origin, normalized_url, hostname) VALUES (?, ?, ?)
       ON CONFLICT(origin) DO UPDATE SET normalized_url = excluded.normalized_url`,
    )
    .bind(target.origin, target.normalizedUrl, target.hostname)
    .run();

  const websiteRow = await db
    .prepare(`SELECT id FROM websites WHERE origin = ?`)
    .bind(target.origin)
    .first<{ id: number }>();

  const jobId = crypto.randomUUID();
  await db
    .prepare(
      `INSERT INTO analysis_requests (id, website_id, submitted_url, normalized_url, status, progress_pct, current_step_message, client_ip_hash)
       VALUES (?, ?, ?, ?, 'Submitted', 5, 'Analysis request queued.', ?)`,
    )
    .bind(jobId, websiteRow?.id ?? null, target.submittedUrl, target.normalizedUrl, ipHash)
    .run();

  return { jobId, cached: false };
}

// ---------------------------------------------------------------------------
// PHASE 1: Crawl + SEO + Parallel(PageSpeed Mobile, PageSpeed Desktop, Security)
// Runs inside POST /api/growth/analyze's fresh 30s Worker budget!
// Stops cleanly at status='Generating Recommendations' (78%) so Phase 2 gets its OWN fresh 30s budget.
// ---------------------------------------------------------------------------
export async function runGrowthPhase1(
  env: GrowthEnv,
  jobId: string,
  target: NormalizedTarget,
): Promise<void> {
  const db = env.GROWTH_DB;
  if (!db) return;

  try {
    await setJobStatus(env, jobId, 'Inspecting Homepage', 15, `Fetching homepage ${target.normalizedUrl}`);
    const crawl = await crawlHomepageOnly(target);

    await db
      .prepare(
        `INSERT OR REPLACE INTO homepage_crawls (
          request_id, final_url, http_status, content_type, response_time_ms, html_bytes,
          title, meta_description, canonical_url, robots_meta, viewport, lang,
          robots_txt_available, sitemap_xml_available, internal_links_count, external_links_count,
          images_count, missing_alt_count, h1_count, word_count, raw_extract_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        jobId,
        crawl.finalUrl,
        crawl.httpStatus,
        crawl.contentType,
        crawl.responseTimeMs,
        crawl.htmlBytes,
        crawl.title,
        crawl.metaDescription,
        crawl.canonicalUrl,
        crawl.robotsMeta,
        crawl.viewport,
        crawl.lang,
        crawl.robotsTxtAvailable === null ? null : crawl.robotsTxtAvailable ? 1 : 0,
        crawl.sitemapXmlAvailable === null ? null : crawl.sitemapXmlAvailable ? 1 : 0,
        crawl.internalLinksCount,
        crawl.externalLinksCount,
        crawl.images.length,
        crawl.missingAltCount,
        crawl.h1Count,
        crawl.wordCount,
        JSON.stringify({ ...crawl, htmlSnippetForSecurity: undefined, inlineScripts: undefined }),
      )
      .run();

    await setJobStatus(env, jobId, 'Running SEO Analysis', 30, 'Evaluating metadata, headings, images, schema, and technical SEO.');
    const seo = runSeoAudit(crawl);
    await db
      .prepare(
        `DELETE FROM seo_findings WHERE request_id = ?`,
      )
      .bind(jobId)
      .run();
    await db
      .prepare(
        `INSERT INTO seo_findings (request_id, score, breakdown_json, findings_json) VALUES (?, ?, ?, ?)`,
      )
      .bind(jobId, seo.score, JSON.stringify(seo.breakdown), JSON.stringify(seo.findings))
      .run();

    // Run Mobile PageSpeed, Desktop PageSpeed, AND Security Assessment ALL IN PARALLEL to save 5-8s!
    await setJobStatus(
      env,
      jobId,
      'Running Performance Tests',
      50,
      'Running Mobile & Desktop Lighthouse audits and passive security checks in parallel.',
    );
    const [mobilePerf, desktopPerf, security] = await Promise.all([
      runPageSpeedAudit(crawl.finalUrl, 'mobile', env.PAGESPEED_API_KEY),
      runPageSpeedAudit(crawl.finalUrl, 'desktop', env.PAGESPEED_API_KEY),
      runSecurityAssessment(crawl, env.SAFE_BROWSING_API_KEY),
    ]);

    await db.prepare(`DELETE FROM performance_results WHERE request_id = ?`).bind(jobId).run();
    for (const perf of [mobilePerf, desktopPerf]) {
      await db
        .prepare(
          `INSERT INTO performance_results (
            request_id, strategy, available, performance_score, accessibility_score,
            best_practices_score, seo_score, lab_metrics_json, field_metrics_json,
            opportunities_json, screenshot_data_url, error_message
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(
          jobId,
          perf.strategy,
          perf.available ? 1 : 0,
          perf.performanceScore,
          perf.accessibilityScore,
          perf.bestPracticesScore,
          perf.seoScore,
          JSON.stringify(perf.labMetrics),
          JSON.stringify(perf.fieldMetrics),
          JSON.stringify(perf.opportunities),
          perf.screenshotDataUrl,
          perf.errorMessage,
        )
        .run();
    }

    await db
      .prepare(
        `INSERT OR REPLACE INTO security_assessments (
          request_id, status_category, https_enabled, http_redirects_https,
          headers_json, findings_json, threat_intel_json, dns_json, caveat
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        jobId,
        security.statusCategory,
        security.httpsEnabled ? 1 : 0,
        security.httpRedirectsHttps === null ? null : security.httpRedirectsHttps ? 1 : 0,
        JSON.stringify(security.headers),
        JSON.stringify(security.findings),
        JSON.stringify(security.threatIntel),
        JSON.stringify(security.dnsInfo),
        security.caveat,
      )
      .run();

    // Hand off cleanly to Phase 2 (triggered automatically on the very next poll GET with its own fresh 30s budget!)
    await setJobStatus(
      env,
      jobId,
      'Generating Recommendations',
      78,
      'Interpreting audit findings and building actionable priorities.',
    );

    console.log(JSON.stringify({ event: 'growth_phase1_done', jobId, hostname: target.hostname }));
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message.slice(0, 220) : 'Unable to analyze this website homepage.';
    await db
      .prepare(
        `UPDATE analysis_requests SET status = 'Failed', progress_pct = 100, error_message = ?, current_step_message = 'Analysis failed.', updated_at = datetime('now') WHERE id = ?`,
      )
      .bind(errMessage, jobId)
      .run();
    console.log(JSON.stringify({ event: 'growth_phase1_failed', jobId, error: errMessage }));
  }
}

// ---------------------------------------------------------------------------
// PHASE 2: Gemini Recommendations + Redesign Spec + 60-Day Plan
// Gets its OWN fresh 30s Worker budget via GET /api/growth/jobs/:id polling!
// Atomic claim prevents duplicate Gemini calls across concurrent polls.
// ---------------------------------------------------------------------------
export async function runGrowthPhase2IfReady(env: GrowthEnv, jobId: string): Promise<void> {
  const db = env.GROWTH_DB;
  if (!db) return;

  // Atomically claim the job from 'Generating Recommendations' (or recover a stale Phase 2 > 45s)
  const claim = await db
    .prepare(
      `UPDATE analysis_requests
       SET status = 'Building Redesign',
           progress_pct = 84,
           current_step_message = 'Generating recommendations, redesign preview, and 60-day plan…',
           updated_at = datetime('now')
       WHERE id = ?
         AND (
           status = 'Generating Recommendations'
           OR (status IN ('Building Redesign', 'Generating 60-Day Plan') AND updated_at <= datetime('now', '-45 seconds'))
         )`,
    )
    .bind(jobId)
    .run();

  // Check meta.changes (NOT just claim.success) so concurrent polls never duplicate Gemini calls!
  if (!claim.success || (claim.meta?.changes ?? 0) === 0) return;

  // Also ensure Phase 2 hasn't already written its tables (race guard)
  const existingPlan = await db
    .prepare(`SELECT id FROM development_plans WHERE request_id = ?`)
    .bind(jobId)
    .first<{ id: number }>();
  if (existingPlan) return;

  try {
    const [crawlRow, seoRow, perfRows, secRow] = await Promise.all([
      db.prepare(`SELECT raw_extract_json FROM homepage_crawls WHERE request_id = ?`).bind(jobId).first<{ raw_extract_json: string }>(),
      db.prepare(`SELECT score, breakdown_json, findings_json FROM seo_findings WHERE request_id = ?`).bind(jobId).first<{ score: number; breakdown_json: string; findings_json: string }>(),
      db.prepare(`SELECT strategy, available, performance_score, accessibility_score, best_practices_score, seo_score, lab_metrics_json, field_metrics_json, opportunities_json, screenshot_data_url, error_message FROM performance_results WHERE request_id = ?`).bind(jobId).all<Record<string, unknown>>(),
      db.prepare(`SELECT status_category, https_enabled, http_redirects_https, headers_json, findings_json, threat_intel_json, dns_json, caveat FROM security_assessments WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
    ]);

    if (!crawlRow || !seoRow || !secRow) {
      throw new Error('Phase 1 audit records missing.');
    }

    const crawl = JSON.parse(crawlRow.raw_extract_json) as HomepageExtract;
    // Restore empty arrays for fields omitted during D1 storage
    crawl.inlineScripts = crawl.inlineScripts ?? [];
    crawl.htmlSnippetForSecurity = crawl.htmlSnippetForSecurity ?? '';

    const seo: SeoAuditResult = {
      score: seoRow.score,
      isOfficialGoogleScore: false,
      methodologyNote:
        'Custom transparent Technical SEO score (0–100) based on observable homepage signals only.',
      breakdown: JSON.parse(seoRow.breakdown_json),
      findings: JSON.parse(seoRow.findings_json),
    };

    const parsePerf = (strategy: 'mobile' | 'desktop'): PageSpeedResult => {
      const row = (perfRows.results ?? []).find((p) => p.strategy === strategy);
      if (!row) {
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
          errorMessage: 'Not available.',
        };
      }
      const fieldMetrics = JSON.parse(String(row.field_metrics_json ?? '[]'));
      return {
        strategy,
        available: Boolean(row.available),
        performanceScore: (row.performance_score as number | null) ?? null,
        accessibilityScore: (row.accessibility_score as number | null) ?? null,
        bestPracticesScore: (row.best_practices_score as number | null) ?? null,
        seoScore: (row.seo_score as number | null) ?? null,
        labMetrics: JSON.parse(String(row.lab_metrics_json ?? '[]')),
        fieldMetrics,
        fieldDataAvailable: fieldMetrics.length > 0,
        opportunities: JSON.parse(String(row.opportunities_json ?? '[]')),
        screenshotDataUrl: (row.screenshot_data_url as string | null) ?? null,
        errorMessage: (row.error_message as string | null) ?? null,
      };
    };

    const mobilePerf = parsePerf('mobile');
    const desktopPerf = parsePerf('desktop');

    const security: SecurityAssessmentResult = {
      statusCategory: secRow.status_category as SecurityAssessmentResult['statusCategory'],
      httpsEnabled: Boolean(secRow.https_enabled),
      httpRedirectsHttps:
        secRow.http_redirects_https === null ? null : Boolean(secRow.http_redirects_https),
      headers: JSON.parse(String(secRow.headers_json ?? '[]')),
      findings: JSON.parse(String(secRow.findings_json ?? '[]')),
      threatIntel: JSON.parse(String(secRow.threat_intel_json ?? '[]')),
      dnsInfo: JSON.parse(String(secRow.dns_json ?? '{}')),
      caveat: String(secRow.caveat ?? ''),
    };

    const { result: recs, tokensUsed } = await generateGrowthRecommendations(
      env,
      crawl,
      seo,
      mobilePerf,
      desktopPerf,
      security,
    );

    await setJobStatus(env, jobId, 'Generating 60-Day Plan', 95, 'Finalizing your personalized 60-day roadmap.');

    await db.batch([
      db.prepare(`INSERT OR REPLACE INTO redesign_specs (request_id, spec_json, rationale_json) VALUES (?, ?, ?)`).bind(
        jobId,
        JSON.stringify(recs.redesignSpec),
        JSON.stringify(recs.redesignSpec.rationale),
      ),
      db.prepare(
        `INSERT OR REPLACE INTO gemini_recommendations (
          request_id, ai_available, model_used, content_analysis_json,
          quick_wins_json, mobile_recommendations_json, desktop_recommendations_json,
          security_interpretation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        jobId,
        recs.aiAvailable ? 1 : 0,
        recs.modelUsed,
        JSON.stringify(recs.contentAnalysis),
        JSON.stringify(recs.quickWins),
        JSON.stringify(recs.mobileRecommendations),
        JSON.stringify(recs.desktopRecommendations),
        recs.securityInterpretation,
      ),
      db.prepare(`INSERT OR REPLACE INTO development_plans (request_id, plan_json) VALUES (?, ?)`).bind(
        jobId,
        JSON.stringify(recs.plan60Day),
      ),
      db.prepare(`UPDATE websites SET business_name = ?, industry = ?, last_analyzed_at = datetime('now') WHERE origin = ?`).bind(
        recs.contentAnalysis.businessName,
        recs.contentAnalysis.businessCategory,
        crawl.origin,
      ),
    ]);

    const iso = new Date().toISOString();
    await db
      .prepare(`INSERT INTO usage_tracking (day_key, month_key, endpoint, status_code, tokens_used) VALUES (?, ?, ?, ?, ?)`)
      .bind(iso.slice(0, 10), iso.slice(0, 7), '/api/growth/analyze', 200, tokensUsed)
      .run();

    const overallScore = computeOverallScore(
      seo.score,
      mobilePerf.performanceScore,
      desktopPerf.performanceScore,
      security.statusCategory,
    );

    await db
      .prepare(
        `UPDATE analysis_requests SET
          status = 'Completed',
          progress_pct = 100,
          current_step_message = 'Analysis completed.',
          overall_score = ?,
          seo_score = ?,
          performance_mobile_score = ?,
          performance_desktop_score = ?,
          security_status = ?,
          updated_at = datetime('now'),
          completed_at = datetime('now')
        WHERE id = ?`,
      )
      .bind(
        overallScore,
        seo.score,
        mobilePerf.performanceScore,
        desktopPerf.performanceScore,
        security.statusCategory,
        jobId,
      )
      .run();

    console.log(
      JSON.stringify({
        event: 'growth_phase2_completed',
        jobId,
        overallScore,
        aiAvailable: recs.aiAvailable,
        tokensUsed,
      }),
    );
  } catch (err) {
    const errMessage =
      err instanceof Error ? err.message.slice(0, 220) : 'Failed to finalize recommendations.';
    await db
      .prepare(
        `UPDATE analysis_requests SET status = 'Failed', progress_pct = 100, error_message = ?, current_step_message = 'Analysis failed.', updated_at = datetime('now') WHERE id = ?`,
      )
      .bind(errMessage, jobId)
      .run();
    console.log(JSON.stringify({ event: 'growth_phase2_failed', jobId, error: errMessage }));
  }
}

export async function getGrowthJobReport(
  env: GrowthEnv,
  jobId: string,
): Promise<{ report: Record<string, unknown> | null; triggerPhase2: boolean }> {
  const db = env.GROWTH_DB;
  if (!db) return { report: null, triggerPhase2: false };

  const req = await db
    .prepare(
      `SELECT id, submitted_url, normalized_url, status, progress_pct, current_step_message,
              overall_score, seo_score, performance_mobile_score, performance_desktop_score,
              security_status, error_message, created_at, updated_at, completed_at
       FROM analysis_requests WHERE id = ?`,
    )
    .bind(jobId)
    .first<Record<string, unknown>>();

  if (!req) return { report: null, triggerPhase2: false };

  if (req.status !== 'Completed') {
    const updatedAtStr = typeof req.updated_at === 'string' ? req.updated_at : '';
    const updatedAtMs = updatedAtStr ? Date.parse(`${updatedAtStr.replace(' ', 'T')}Z`) : NaN;
    const isStalePhase2 =
      (req.status === 'Building Redesign' || req.status === 'Generating 60-Day Plan') &&
      Number.isFinite(updatedAtMs) &&
      Date.now() - updatedAtMs > 45_000;
    const triggerPhase2 = req.status === 'Generating Recommendations' || isStalePhase2;
    return {
      triggerPhase2,
      report: {
        id: req.id,
        submittedUrl: req.submitted_url,
        normalizedUrl: req.normalized_url,
        status: req.status,
        progressPct: req.progress_pct,
        currentStepMessage: req.current_step_message,
        errorMessage: req.error_message,
        createdAt: req.created_at,
        updatedAt: req.updated_at,
      },
    };
  }

  const [crawl, seo, perfRows, sec, recs, redesign, plan] = await Promise.all([
    db.prepare(`SELECT raw_extract_json FROM homepage_crawls WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
    db.prepare(`SELECT score, breakdown_json, findings_json FROM seo_findings WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
    db.prepare(`SELECT strategy, available, performance_score, accessibility_score, best_practices_score, seo_score, lab_metrics_json, field_metrics_json, opportunities_json, screenshot_data_url, error_message FROM performance_results WHERE request_id = ?`).bind(jobId).all<Record<string, unknown>>(),
    db.prepare(`SELECT status_category, https_enabled, http_redirects_https, headers_json, findings_json, threat_intel_json, dns_json, caveat FROM security_assessments WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
    db.prepare(`SELECT ai_available, content_analysis_json, quick_wins_json, mobile_recommendations_json, desktop_recommendations_json, security_interpretation FROM gemini_recommendations WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
    db.prepare(`SELECT spec_json, rationale_json FROM redesign_specs WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
    db.prepare(`SELECT plan_json FROM development_plans WHERE request_id = ?`).bind(jobId).first<Record<string, unknown>>(),
  ]);

  const perfResults = (perfRows.results ?? []).map((p) => ({
    strategy: p.strategy,
    available: Boolean(p.available),
    performanceScore: p.performance_score,
    accessibilityScore: p.accessibility_score,
    bestPracticesScore: p.best_practices_score,
    seoScore: p.seo_score,
    labMetrics: JSON.parse(String(p.lab_metrics_json ?? '[]')),
    fieldMetrics: JSON.parse(String(p.field_metrics_json ?? '[]')),
    fieldDataAvailable: JSON.parse(String(p.field_metrics_json ?? '[]')).length > 0,
    opportunities: JSON.parse(String(p.opportunities_json ?? '[]')),
    screenshotDataUrl: p.screenshot_data_url ?? null,
    errorMessage: p.error_message ?? null,
  }));

  const mobilePerf = perfResults.find((p) => p.strategy === 'mobile') ?? null;
  const desktopPerf = perfResults.find((p) => p.strategy === 'desktop') ?? null;

  return {
    triggerPhase2: false,
    report: {
      id: req.id,
      submittedUrl: req.submitted_url,
      normalizedUrl: req.normalized_url,
      status: req.status,
      progressPct: req.progress_pct,
      currentStepMessage: req.current_step_message,
      createdAt: req.created_at,
      completedAt: req.completed_at,
      scores: {
        overall: req.overall_score,
        seo: req.seo_score,
        mobilePerformance: req.performance_mobile_score,
        desktopPerformance: req.performance_desktop_score,
        securityStatus: req.security_status,
      },
      crawl: crawl ? JSON.parse(String(crawl.raw_extract_json ?? '{}')) : null,
      seo: seo
        ? {
            score: seo.score,
            isOfficialGoogleScore: false,
            methodologyNote:
              'Custom transparent Technical SEO score (0–100) based on observable homepage signals only (Metadata 25, Headings 15, Images 15, Technical 25, Content/Links 20). Not an official Google ranking score.',
            breakdown: JSON.parse(String(seo.breakdown_json ?? '[]')),
            findings: JSON.parse(String(seo.findings_json ?? '[]')),
          }
        : null,
      performance: {
        mobile: mobilePerf,
        desktop: desktopPerf,
      },
      security: sec
        ? {
            statusCategory: sec.status_category,
            httpsEnabled: Boolean(sec.https_enabled),
            httpRedirectsHttps:
              sec.http_redirects_https === null ? null : Boolean(sec.http_redirects_https),
            headers: JSON.parse(String(sec.headers_json ?? '[]')),
            findings: JSON.parse(String(sec.findings_json ?? '[]')),
            threatIntel: JSON.parse(String(sec.threat_intel_json ?? '[]')),
            dnsInfo: JSON.parse(String(sec.dns_json ?? '{}')),
            caveat: sec.caveat,
          }
        : null,
      recommendations: recs
        ? {
            aiAvailable: Boolean(recs.ai_available),
            contentAnalysis: JSON.parse(String(recs.content_analysis_json ?? '{}')),
            quickWins: JSON.parse(String(recs.quick_wins_json ?? '[]')),
            mobileRecommendations: JSON.parse(String(recs.mobile_recommendations_json ?? '[]')),
            desktopRecommendations: JSON.parse(String(recs.desktop_recommendations_json ?? '[]')),
            securityInterpretation: recs.security_interpretation,
          }
        : null,
      redesign: redesign
        ? {
            spec: JSON.parse(String(redesign.spec_json ?? '{}')),
            rationale: JSON.parse(String(redesign.rationale_json ?? '[]')),
          }
        : null,
      plan60Day: plan ? JSON.parse(String(plan.plan_json ?? '[]')) : [],
    },
  };
}

export async function listRecentGrowthReports(env: GrowthEnv): Promise<Record<string, unknown>[]> {
  const db = env.GROWTH_DB;
  if (!db) return [];
  const rows = await db
    .prepare(
      `SELECT id, normalized_url, status, overall_score, seo_score, performance_mobile_score,
              performance_desktop_score, security_status, created_at, completed_at
       FROM analysis_requests
       WHERE status = 'Completed'
       ORDER BY completed_at DESC
       LIMIT 8`,
    )
    .all<Record<string, unknown>>();
  return (rows.results ?? []).map((r) => ({
    id: r.id,
    url: r.normalized_url,
    status: r.status,
    overallScore: r.overall_score,
    seoScore: r.seo_score,
    mobileScore: r.performance_mobile_score,
    desktopScore: r.performance_desktop_score,
    securityStatus: r.security_status,
    completedAt: r.completed_at,
  }));
}
