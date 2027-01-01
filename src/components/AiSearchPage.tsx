import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Clock,
  Globe,
  LayoutTemplate,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { GrowthProgressStepper } from './growth-engine/GrowthProgressStepper';
import { GrowthReportView } from './growth-engine/GrowthReportView';
import type { GrowthReport, RecentGrowthReportSummary } from '../types/growthEngine';
import {
  fetchGrowthJob,
  fetchRecentGrowthReports,
  submitGrowthAnalysis,
} from '../utils/growthEngineClient';
import '../styles/growthEngine.css';

interface AiSearchPageProps {
  initialQuery?: string;
  onBackHome: () => void;
  onOpenContact: (topic?: string) => void;
}

const SAMPLE_SITES = [
  'https://www.lapicasso.in/',
  'https://digitalzenx.com/',
  'https://example.com/',
];

export function AiSearchPage({ initialQuery = '', onBackHome, onOpenContact }: AiSearchPageProps) {
  const [urlInput, setUrlInput] = useState(
    initialQuery && initialQuery.includes('.') ? initialQuery : '',
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<GrowthReport | null>(null);
  const [recentReports, setRecentReports] = useState<RecentGrowthReportSummary[]>([]);

  const pollTimerRef = useRef<number | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const requestSeqRef = useRef(0);

  const stopPolling = () => {
    requestSeqRef.current += 1;
    if (pollTimerRef.current !== null) {
      window.clearTimeout(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (initialQuery && initialQuery.includes('.')) {
      setUrlInput(initialQuery);
    }
  }, [initialQuery]);

  useEffect(() => {
    void fetchRecentGrowthReports().then(setRecentReports);
    return () => stopPolling();
  }, []);

  const pollJob = async (jobId: string) => {
    stopPolling();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const data = await fetchGrowthJob(jobId, controller.signal);
      setActiveReport(data);

      if (data.status === 'Completed') {
        void fetchRecentGrowthReports().then(setRecentReports);
        return;
      }
      if (data.status === 'Failed') {
        setError(data.errorMessage || 'Analysis failed for this website.');
        return;
      }

      pollTimerRef.current = window.setTimeout(() => {
        void pollJob(jobId);
      }, 1800);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Lost connection while checking analysis status.');
    }
  };

  const handleAnalyze = async (rawUrl: string) => {
    const trimmed = rawUrl.trim();
    if (!trimmed || submitting) return;

    stopPolling();
    const seq = requestSeqRef.current;
    setError(null);
    setSubmitting(true);
    setUrlInput(trimmed);

    try {
      const started = await submitGrowthAnalysis(trimmed);
      if (seq !== requestSeqRef.current) return;
      setActiveReport({
        id: started.jobId,
        submittedUrl: trimmed,
        normalizedUrl: started.normalizedUrl,
        status: started.cached ? 'Completed' : 'Submitted',
        progressPct: started.cached ? 100 : 5,
        currentStepMessage: started.cached
          ? 'Loaded recent verified report from cache.'
          : 'Queued homepage inspection.',
      });
      await pollJob(started.jobId);
    } catch (err) {
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Unable to start website analysis.');
      setActiveReport(null);
    } finally {
      if (seq === requestSeqRef.current) {
        setSubmitting(false);
      }
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void handleAnalyze(urlInput);
  };

  const handleOpenRecent = async (reportId: string) => {
    stopPolling();
    const seq = requestSeqRef.current;
    const controller = new AbortController();
    abortRef.current = controller;
    setError(null);
    try {
      const data = await fetchGrowthJob(reportId, controller.signal);
      if (seq !== requestSeqRef.current) return;
      setActiveReport(data);
      setUrlInput(data.normalizedUrl);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (seq !== requestSeqRef.current) return;
      setError(err instanceof Error ? err.message : 'Could not open saved report.');
    }
  };

  const handleNewAudit = () => {
    stopPolling();
    setActiveReport(null);
    setError(null);
    setUrlInput('');
  };

  const isRunning =
    Boolean(activeReport) &&
    activeReport?.status !== 'Completed' &&
    activeReport?.status !== 'Failed';

  return (
    <section className="ge-page" aria-labelledby="growth-engine-heading">
      <div className="ge-ambient" aria-hidden="true" />
      <div className="container ge-inner">
        <button type="button" className="ge-back-btn no-print" onClick={onBackHome}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Homepage</span>
        </button>

        {!activeReport || activeReport.status !== 'Completed' ? (
          <>
            <header className="ge-hero">
              <p className="ge-eyebrow">
                <span className="ge-eyebrow-line" aria-hidden="true" />
                DigitalZenX Growth Engine
              </p>
              <h1 id="growth-engine-heading" className="ge-title">
                Website Intelligence, Security &amp; Redesign{' '}
                <span className="title-accent">Preview</span>
              </h1>
              <p className="ge-subtitle">
                Enter any website URL to audit its homepage—SEO, Mobile &amp; Desktop performance,
                security headers and threat indicators, Before &amp; After redesign preview, and a
                personalized 60-day improvement plan.
              </p>
            </header>

            <form className="ge-url-form" onSubmit={handleSubmit} role="search">
              <span className="ge-url-icon" aria-hidden="true">
                <Globe size={20} strokeWidth={1.9} />
              </span>
              <input
                type="text"
                inputMode="url"
                className="ge-url-input"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="Enter your website URL (e.g., https://yourbusiness.com)"
                aria-label="Website URL to analyze"
                maxLength={400}
              />
              <button
                type="submit"
                className="ge-url-submit"
                disabled={submitting || isRunning || urlInput.trim().length < 4}
              >
                <span>{submitting || isRunning ? 'Analyzing…' : 'Analyze Website'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </form>

            <div className="ge-samples">
              <span className="ge-samples-label">Try a public website:</span>
              {SAMPLE_SITES.map((site) => (
                <button
                  key={site}
                  type="button"
                  className="ge-sample-chip"
                  disabled={submitting || isRunning}
                  onClick={() => void handleAnalyze(site)}
                >
                  {site.replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/$/, '')}
                </button>
              ))}
            </div>

            {error && (
              <div className="ge-error-banner" role="alert">
                <AlertTriangle size={18} aria-hidden="true" />
                <div>
                  <strong>Unable to complete analysis</strong>
                  <p>{error}</p>
                </div>
              </div>
            )}

            {isRunning && activeReport && (
              <GrowthProgressStepper
                status={activeReport.status}
                progressPct={activeReport.progressPct}
                message={activeReport.currentStepMessage}
                url={activeReport.normalizedUrl}
              />
            )}

            {!isRunning && (
              <>
                <div className="ge-feature-strip">
                  <div className="ge-feature-card">
                    <TrendingUp size={20} aria-hidden="true" />
                    <h3>Homepage SEO &amp; Speed</h3>
                    <p>
                      Homepage-only crawl, transparent Technical SEO scoring, and separate Mobile
                      &amp; Desktop Lighthouse audits.
                    </p>
                  </div>
                  <div className="ge-feature-card">
                    <ShieldCheck size={20} aria-hidden="true" />
                    <h3>Security &amp; Threat Checks</h3>
                    <p>
                      HTTPS, HTTP security headers, mixed content, obfuscated scripts, DNS, and
                      public malware reputation checks.
                    </p>
                  </div>
                  <div className="ge-feature-card">
                    <LayoutTemplate size={20} aria-hidden="true" />
                    <h3>Redesign &amp; 60-Day Plan</h3>
                    <p>
                      Interactive Mobile &amp; Desktop Before-and-After preview plus a prioritized
                      60-day execution roadmap.
                    </p>
                  </div>
                </div>

                {recentReports.length > 0 && (
                  <section className="ge-recent-wrap">
                    <h2 className="ge-recent-title">
                      <Clock size={16} aria-hidden="true" />
                      <span>Recent Completed Audits</span>
                    </h2>
                    <div className="ge-recent-grid">
                      {recentReports.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className="ge-recent-card"
                          onClick={() => void handleOpenRecent(item.id)}
                        >
                          <div className="ge-recent-top">
                            <strong>
                              {item.url.replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/$/, '')}
                            </strong>
                            <span className="ge-recent-score">
                              {item.overallScore !== null ? `${item.overallScore}/100` : 'N/A'}
                            </span>
                          </div>
                          <span className="ge-recent-sec">{item.securityStatus ?? 'Checked'}</span>
                        </button>
                      ))}
                    </div>
                  </section>
                )}
              </>
            )}
          </>
        ) : (
          <GrowthReportView
            report={activeReport}
            onOpenContact={onOpenContact}
            onNewAudit={handleNewAudit}
          />
        )}
      </div>
    </section>
  );
}
