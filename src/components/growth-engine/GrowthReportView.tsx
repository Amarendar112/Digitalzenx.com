import { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Gauge,
  LayoutTemplate,
  Printer,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
} from 'lucide-react';
import type { FindingItem, GrowthReport, PageSpeedData } from '../../types/growthEngine';
import { RedesignPreview } from './RedesignPreview';
import { ScoreRing } from './ScoreRing';

type ReportTab = 'overview' | 'seo' | 'performance' | 'security' | 'redesign' | 'plan';

interface GrowthReportViewProps {
  report: GrowthReport;
  onOpenContact: (topic?: string) => void;
  onNewAudit: () => void;
}

function FindingCard({ item }: { item: FindingItem }) {
  const sevClass = `ge-sev ge-sev--${item.severity.toLowerCase()}`;
  const labelClass =
    item.label === 'Verified'
      ? 'is-verified'
      : item.label === 'AI Recommendation'
        ? 'is-ai'
        : item.label === 'Estimated'
          ? 'is-est'
          : 'is-na';

  return (
    <article className="ge-finding-card">
      <div className="ge-finding-top">
        <div className="ge-finding-badges">
          <span className={sevClass}>{item.severity}</span>
          <span className={`ge-evidence ${labelClass}`}>{item.label}</span>
          <span className="ge-finding-cat">{item.category}</span>
        </div>
      </div>
      <h4 className="ge-finding-title">{item.issue}</h4>
      <p className="ge-finding-evidence">
        <strong>Evidence:</strong> {item.evidence}
      </p>
      <p className="ge-finding-solution">
        <strong>Recommended fix:</strong> {item.solution}
      </p>
      {item.expectedBenefit && (
        <p className="ge-finding-benefit">
          <strong>Expected benefit:</strong> {item.expectedBenefit}
        </p>
      )}
    </article>
  );
}

function PerformancePanel({ data }: { data: PageSpeedData | null }) {
  if (!data) {
    return (
      <div className="ge-empty-box">
        <p>Performance data is not available for this device profile.</p>
      </div>
    );
  }

  return (
    <div className="ge-perf-panel">
      <div className="ge-perf-head">
        <h3>{data.strategy === 'mobile' ? 'Mobile Performance' : 'Desktop Performance'}</h3>
        <span className={`ge-pill-status ${data.available ? 'is-good' : 'is-na'}`}>
          {data.available ? 'Lighthouse Live Audit' : 'Not Available'}
        </span>
      </div>

      {!data.available ? (
        <div className="ge-warn-box">
          <AlertTriangle size={16} aria-hidden="true" />
          <p>{data.errorMessage || 'PageSpeed Insights results were unavailable for this run.'}</p>
        </div>
      ) : (
        <>
          <div className="ge-perf-rings">
            <ScoreRing label="Performance" score={data.performanceScore} size={84} />
            <ScoreRing label="Accessibility" score={data.accessibilityScore} size={84} />
            <ScoreRing label="Best Practices" score={data.bestPracticesScore} size={84} />
            <ScoreRing label="Lighthouse SEO" score={data.seoScore} size={84} />
          </div>

          <div className="ge-metrics-block">
            <h4>Lab Measurements (Lighthouse)</h4>
            <div className="ge-metrics-grid">
              {data.labMetrics.map((m) => (
                <div key={m.key} className={`ge-metric-cell is-${m.rating}`}>
                  <span className="ge-metric-name">{m.label}</span>
                  <span className="ge-metric-val">{m.value ?? 'Not Available'}</span>
                  <span className="ge-metric-src">{m.source}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="ge-metrics-block">
            <h4>Real-User Field Data (CrUX)</h4>
            {data.fieldDataAvailable ? (
              <div className="ge-metrics-grid">
                {data.fieldMetrics.map((m) => (
                  <div key={m.key} className={`ge-metric-cell is-${m.rating}`}>
                    <span className="ge-metric-name">{m.label}</span>
                    <span className="ge-metric-val">{m.value ?? 'Not Available'}</span>
                    <span className="ge-metric-src">{m.source}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="ge-muted-note">
                Real-user field data (CrUX) is <strong>Not Available</strong> for this homepage
                (typically because Google has insufficient recent Chrome traffic volume).
              </p>
            )}
          </div>

          {data.opportunities.length > 0 && (
            <div className="ge-metrics-block">
              <h4>Optimization Opportunities</h4>
              <ul className="ge-opp-list">
                {data.opportunities.map((opp) => (
                  <li key={opp.title}>
                    <div className="ge-opp-top">
                      <strong>{opp.title}</strong>
                      <span className="ge-opp-tag">{opp.category}</span>
                    </div>
                    {opp.savingsText && (
                      <span className="ge-opp-savings">Estimated savings: {opp.savingsText}</span>
                    )}
                    {opp.description && <p>{opp.description}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function GrowthReportView({
  report,
  onOpenContact,
  onNewAudit,
}: GrowthReportViewProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');

  const secStatus = report.security?.statusCategory ?? 'Unable to verify';
  const secIcon =
    secStatus === 'No known indicators detected' ? (
      <ShieldCheck size={20} className="ge-sec-good" aria-hidden="true" />
    ) : secStatus === 'Unable to verify' ? (
      <ShieldQuestion size={20} className="ge-sec-na" aria-hidden="true" />
    ) : (
      <ShieldAlert size={20} className="ge-sec-warn" aria-hidden="true" />
    );

  const tabs: { id: ReportTab; label: string; icon: typeof Gauge }[] = [
    { id: 'overview', label: 'Overview', icon: Gauge },
    { id: 'seo', label: 'SEO & Content', icon: SearchCheck },
    { id: 'performance', label: 'Performance', icon: Gauge },
    { id: 'security', label: 'Security', icon: ShieldCheck },
    { id: 'redesign', label: 'Before & After', icon: LayoutTemplate },
    { id: 'plan', label: '60-Day Plan', icon: CalendarDays },
  ];

  const businessName =
    report.recommendations?.contentAnalysis.businessName ||
    report.crawl?.hostname ||
    report.normalizedUrl;

  return (
    <div className="ge-report">
      {/* Executive Summary Banner */}
      <div className="ge-report-header">
        <div className="ge-report-title-col">
          <div className="ge-report-meta">
            <span className="ge-meta-chip">Homepage-Only Audit</span>
            {report.recommendations?.contentAnalysis.businessCategory && (
              <span className="ge-meta-chip is-soft">
                {report.recommendations.contentAnalysis.businessCategory}
              </span>
            )}
            <span className="ge-meta-chip is-soft">HTTP {report.crawl?.httpStatus ?? '—'}</span>
          </div>
          <h2 className="ge-report-title">{businessName}</h2>
          <a
            href={report.normalizedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ge-report-url"
          >
            <span>{report.normalizedUrl}</span>
            <ExternalLink size={13} aria-hidden="true" />
          </a>
        </div>

        <div className="ge-report-actions no-print">
          <button type="button" className="ge-btn-outline" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            <span>Print / PDF</span>
          </button>
          <button type="button" className="ge-btn-outline" onClick={onNewAudit}>
            <span>New Audit</span>
          </button>
          <button
            type="button"
            className="ge-btn-primary"
            onClick={() => onOpenContact(`Growth Plan Discussion: ${report.normalizedUrl}`)}
          >
            <span>Discuss Roadmap</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Top Health Rings */}
      <div className="ge-health-strip">
        <ScoreRing label="Overall Health" score={report.scores?.overall} sublabel="Weighted composite" />
        <ScoreRing label="Technical SEO" score={report.scores?.seo} sublabel="Custom homepage score" />
        <ScoreRing
          label="Mobile Speed"
          score={report.scores?.mobilePerformance}
          sublabel={report.performance?.mobile?.available ? 'Lighthouse Lab' : 'Not Available'}
        />
        <ScoreRing
          label="Desktop Speed"
          score={report.scores?.desktopPerformance}
          sublabel={report.performance?.desktop?.available ? 'Lighthouse Lab' : 'Not Available'}
        />
        <div className="ge-sec-summary-tile">
          <div className="ge-sec-tile-icon">{secIcon}</div>
          <span className="ge-sec-tile-label">Security Status</span>
          <strong className="ge-sec-tile-val">{secStatus}</strong>
          <span className="ge-score-sub">Passive public checks</span>
        </div>
      </div>

      {/* Report Navigation Tabs */}
      <div className="ge-tabs no-print" role="tablist" aria-label="Website Growth Report sections">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`ge-tab${activeTab === tab.id ? ' is-active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="ge-tab-body">
          <section className="ge-panel">
            <h3>Top 3 Quick Wins</h3>
            <div className="ge-findings-grid">
              {(report.recommendations?.quickWins ?? []).map((item) => (
                <FindingCard key={item.id} item={item} />
              ))}
            </div>
          </section>

          <div className="ge-two-col">
            <section className="ge-panel">
              <h3>Homepage Snapshot</h3>
              <dl className="ge-kv-list">
                <div>
                  <dt>Page Title</dt>
                  <dd>{report.crawl?.title || 'Missing'}</dd>
                </div>
                <div>
                  <dt>Response Time</dt>
                  <dd>{report.crawl?.responseTimeMs ? `${report.crawl.responseTimeMs} ms` : 'Not Available'}</dd>
                </div>
                <div>
                  <dt>HTML Payload</dt>
                  <dd>{report.crawl?.htmlBytes ? `${Math.round(report.crawl.htmlBytes / 1024)} KB` : 'Not Available'}</dd>
                </div>
                <div>
                  <dt>Headings</dt>
                  <dd>
                    H1: {report.crawl?.h1Count ?? 0} · H2: {report.crawl?.h2Count ?? 0} · H3:{' '}
                    {report.crawl?.h3Count ?? 0}
                  </dd>
                </div>
                <div>
                  <dt>Images / Missing Alt</dt>
                  <dd>
                    {report.crawl?.images?.length ?? 0} total · {report.crawl?.missingAltCount ?? 0} missing alt
                  </dd>
                </div>
                <div>
                  <dt>Links (not crawled)</dt>
                  <dd>
                    {report.crawl?.internalLinksCount ?? 0} internal · {report.crawl?.externalLinksCount ?? 0} external
                  </dd>
                </div>
                <div>
                  <dt>robots.txt / sitemap.xml</dt>
                  <dd>
                    {report.crawl?.robotsTxtAvailable ? 'Present' : 'Not detected'} ·{' '}
                    {report.crawl?.sitemapXmlAvailable ? 'Present' : 'Not detected'}
                  </dd>
                </div>
                <div>
                  <dt>Schema Types</dt>
                  <dd>
                    {report.crawl?.schemaTypes && report.crawl.schemaTypes.length > 0
                      ? report.crawl.schemaTypes.join(', ')
                      : 'None detected'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="ge-panel">
              <h3>Business &amp; Content Summary</h3>
              <p className="ge-body-text">
                {report.recommendations?.contentAnalysis.businessPurpose}
              </p>
              <dl className="ge-kv-list">
                <div>
                  <dt>Target Audience</dt>
                  <dd>{report.recommendations?.contentAnalysis.targetAudience || 'Not Available'}</dd>
                </div>
                <div>
                  <dt>Location Relevance</dt>
                  <dd>{report.recommendations?.contentAnalysis.locationRelevance || 'Not Available'}</dd>
                </div>
                <div>
                  <dt>Content Clarity</dt>
                  <dd>{report.recommendations?.contentAnalysis.contentClarity || 'Not Available'}</dd>
                </div>
                <div>
                  <dt>Security Summary</dt>
                  <dd>{report.recommendations?.securityInterpretation}</dd>
                </div>
              </dl>
            </section>
          </div>

          <div className="ge-two-col">
            <section className="ge-panel">
              <h3>Mobile Recommendations</h3>
              <div className="ge-findings-stack">
                {(report.recommendations?.mobileRecommendations ?? []).map((item) => (
                  <FindingCard key={item.id} item={item} />
                ))}
              </div>
            </section>
            <section className="ge-panel">
              <h3>Desktop Recommendations</h3>
              <div className="ge-findings-stack">
                {(report.recommendations?.desktopRecommendations ?? []).map((item) => (
                  <FindingCard key={item.id} item={item} />
                ))}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB: SEO & CONTENT */}
      {activeTab === 'seo' && report.seo && (
        <div className="ge-tab-body">
          <section className="ge-panel">
            <div className="ge-panel-head">
              <h3>Transparent Technical SEO Score Breakdown</h3>
              <span className="ge-pill-status is-info">{report.seo.score} / 100</span>
            </div>
            <p className="ge-muted-note">{report.seo.methodologyNote}</p>
            <div className="ge-breakdown-grid">
              {report.seo.breakdown.map((item) => (
                <div key={item.category} className="ge-breakdown-card">
                  <div className="ge-breakdown-top">
                    <strong>{item.category}</strong>
                    <span>
                      {item.earned} / {item.max}
                    </span>
                  </div>
                  <div className="ge-mini-bar">
                    <span style={{ width: `${Math.round((item.earned / Math.max(1, item.max)) * 100)}%` }} />
                  </div>
                  <p>{item.notes}</p>
                </div>
              ))}
            </div>
          </section>

          {report.recommendations?.contentAnalysis && (
            <section className="ge-panel">
              <h3>Homepage Content &amp; Opportunity Analysis</h3>
              <div className="ge-two-col">
                <div>
                  <h4 className="ge-sub-h">Identified Services / Products</h4>
                  <div className="ge-tag-list">
                    {report.recommendations.contentAnalysis.mainServices.map((s) => (
                      <span key={s} className="ge-tag">{s}</span>
                    ))}
                  </div>

                  <h4 className="ge-sub-h" style={{ marginTop: '1rem' }}>Keyword Opportunities</h4>
                  <div className="ge-tag-list">
                    {report.recommendations.contentAnalysis.keywordOpportunities.map((k) => (
                      <span key={k} className="ge-tag is-blue">{k}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="ge-sub-h">Missing Sections &amp; Weak Spots</h4>
                  <ul className="ge-simple-list">
                    {[
                      ...report.recommendations.contentAnalysis.missingSections,
                      ...report.recommendations.contentAnalysis.weakHeadings,
                      ...report.recommendations.contentAnalysis.weakCtas,
                    ].map((gap) => (
                      <li key={gap}>{gap}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          <section className="ge-panel">
            <h3>All Verified SEO Findings ({report.seo.findings.length})</h3>
            {report.seo.findings.length === 0 ? (
              <p className="ge-muted-note">No major homepage technical SEO issues detected.</p>
            ) : (
              <div className="ge-findings-grid">
                {report.seo.findings.map((item) => (
                  <FindingCard key={item.id} item={item} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB: PERFORMANCE */}
      {activeTab === 'performance' && (
        <div className="ge-tab-body">
          <div className="ge-two-col">
            <PerformancePanel data={report.performance?.mobile ?? null} />
            <PerformancePanel data={report.performance?.desktop ?? null} />
          </div>
        </div>
      )}

      {/* TAB: SECURITY */}
      {activeTab === 'security' && report.security && (
        <div className="ge-tab-body">
          <section className="ge-panel">
            <div className="ge-sec-banner">
              {secIcon}
              <div>
                <span className="ge-sec-kicker">Passive Security Assessment</span>
                <h3>{report.security.statusCategory}</h3>
                <p>{report.recommendations?.securityInterpretation}</p>
              </div>
            </div>
            <p className="ge-caveat-box">{report.security.caveat}</p>
          </section>

          <div className="ge-two-col">
            <section className="ge-panel">
              <h3>HTTP Security Headers</h3>
              <ul className="ge-header-list">
                {report.security.headers.map((hdr) => (
                  <li key={hdr.header} className={`ge-hdr-item is-${hdr.status}`}>
                    <div className="ge-hdr-top">
                      <strong>{hdr.header}</strong>
                      <span className="ge-hdr-status">
                        {hdr.status === 'pass' ? (
                          <>
                            <CheckCircle2 size={13} aria-hidden="true" /> Present
                          </>
                        ) : (
                          hdr.status === 'warning' ? 'Weak' : 'Missing'
                        )}
                      </span>
                    </div>
                    <p>{hdr.value || hdr.recommendation}</p>
                  </li>
                ))}
              </ul>
            </section>

            <section className="ge-panel">
              <h3>Malware &amp; Threat Intelligence</h3>
              <ul className="ge-ti-list">
                {report.security.threatIntel.map((ti) => (
                  <li key={ti.provider} className={`ge-ti-item is-${ti.status}`}>
                    <div className="ge-hdr-top">
                      <strong>{ti.provider}</strong>
                      <span className="ge-hdr-status">
                        {ti.status === 'clean'
                          ? 'No Match'
                          : ti.status === 'match'
                            ? 'Match Detected'
                            : 'Unable to verify'}
                      </span>
                    </div>
                    <p>{ti.details}</p>
                  </li>
                ))}
                <li className="ge-ti-item">
                  <div className="ge-hdr-top">
                    <strong>DNS Resolution ({report.security.dnsInfo?.provider ?? 'DoH'})</strong>
                    <span className="ge-hdr-status">
                      {report.security.dnsInfo?.resolved ? 'Resolved' : 'Unverified'}
                    </span>
                  </div>
                  <p>
                    {report.security.dnsInfo?.records && report.security.dnsInfo.records.length > 0
                      ? report.security.dnsInfo.records.join(', ')
                      : 'No A records returned.'}
                  </p>
                </li>
                <li className="ge-ti-item">
                  <div className="ge-hdr-top">
                    <strong>HTTP → HTTPS Redirect</strong>
                    <span className="ge-hdr-status">
                      {report.security.httpRedirectsHttps === true
                        ? 'Redirects'
                        : report.security.httpRedirectsHttps === false
                          ? 'No Redirect'
                          : 'Unable to verify'}
                    </span>
                  </div>
                  <p>HTTPS active on homepage: {report.security.httpsEnabled ? 'Yes' : 'No'}</p>
                </li>
              </ul>
            </section>
          </div>

          <section className="ge-panel">
            <h3>Observed Security Findings ({report.security.findings.length})</h3>
            <div className="ge-findings-grid">
              {report.security.findings.map((item) => (
                <FindingCard key={item.id} item={item} />
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB: REDESIGN */}
      {activeTab === 'redesign' && report.redesign && (
        <div className="ge-tab-body">
          <RedesignPreview
            homepageUrl={report.normalizedUrl}
            spec={report.redesign.spec}
            rationale={report.redesign.rationale}
            mobileBeforeScreenshot={report.performance?.mobile?.screenshotDataUrl ?? null}
            desktopBeforeScreenshot={report.performance?.desktop?.screenshotDataUrl ?? null}
          />
        </div>
      )}

      {/* TAB: 60-DAY PLAN */}
      {activeTab === 'plan' && (
        <div className="ge-tab-body">
          <p className="ge-caveat-box">
            Personalized execution roadmap based on this homepage&apos;s observed findings. No
            search rankings, traffic volumes, or lead counts are guaranteed.
          </p>
          <div className="ge-plan-grid">
            {(report.plan60Day ?? []).map((phase) => (
              <section key={phase.phase} className="ge-panel ge-phase-card">
                <span className="ge-phase-badge">{phase.phase}</span>
                <h3>{phase.title}</h3>
                <p className="ge-muted-note">{phase.focus}</p>
                <div className="ge-task-list">
                  {phase.tasks.map((task) => (
                    <article key={task.taskName} className="ge-task-item">
                      <div className="ge-task-top">
                        <strong>{task.taskName}</strong>
                        <span className={`ge-sev ge-sev--${task.priority.toLowerCase()}`}>
                          {task.priority}
                        </span>
                      </div>
                      <span className="ge-task-time">{task.timeline}</span>
                      <p>{task.explanation}</p>
                      <p className="ge-task-detail">
                        <strong>Dev work:</strong> {task.requiredWork}
                      </p>
                      <p className="ge-task-detail">
                        <strong>Expected outcome:</strong> {task.expectedOutcome}
                      </p>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
