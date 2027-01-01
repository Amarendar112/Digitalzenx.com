import { useMemo, useState } from 'react';
import { Columns2, ExternalLink, Monitor, Smartphone } from 'lucide-react';
import type { RedesignSpec } from '../../types/growthEngine';

interface RedesignPreviewProps {
  homepageUrl: string;
  spec: RedesignSpec;
  rationale: string[];
  mobileBeforeScreenshot: string | null;
  desktopBeforeScreenshot: string | null;
}

function esc(raw: string | null | undefined): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHex(val: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(val.trim()) ? val.trim() : fallback;
}

function safeUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

function buildRedesignSrcDoc(spec: RedesignSpec, viewport: 'desktop' | 'mobile'): string {
  const isMobile = viewport === 'mobile';
  const dark = spec.surfaceMode !== 'light';
  const bg = dark ? '#080e1c' : '#f8fafc';
  const cardBg = dark ? '#101a2f' : '#ffffff';
  const border = dark ? 'rgba(148,163,184,0.22)' : '#e2e8f0';
  const ink = dark ? '#f8fafc' : '#0f172a';
  const muted = dark ? '#cbd5e1' : '#475569';
  const accent = safeHex(spec.accentColor, '#e50920');
  const heroImg = safeUrl(spec.heroImageUrl);

  const navLinksHtml = spec.navItems
    .slice(0, isMobile ? 2 : 5)
    .map((item) => `<a href="#services">${esc(item)}</a>`)
    .join('');

  const servicesHtml = spec.services
    .slice(0, 6)
    .map(
      (svc, idx) => `
      <div class="svc-card">
        <span class="svc-num">0${idx + 1}</span>
        <h3>${esc(svc.title)}</h3>
        <p>${esc(svc.description)}</p>
      </div>`,
    )
    .join('');

  const highlightsHtml = spec.highlights
    .slice(0, 4)
    .map((h) => `<li><span class="dot"></span><span>${esc(h)}</span></li>`)
    .join('');

  const contactBits = [
    spec.contactEmail ? `<span>${esc(spec.contactEmail)}</span>` : '',
    spec.contactPhone ? `<span>${esc(spec.contactPhone)}</span>` : '',
  ]
    .filter(Boolean)
    .join('');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(spec.businessName)} — Redesign Preview</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:${bg};color:${ink};line-height:1.55;-webkit-font-smoothing:antialiased}
  header{position:sticky;top:0;z-index:10;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:${isMobile ? '12px 16px' : '14px 36px'};background:${dark ? 'rgba(8,14,28,0.92)' : 'rgba(255,255,255,0.94)'};border-bottom:1px solid ${border};backdrop-filter:blur(10px)}
  .brand{font-weight:800;font-size:${isMobile ? '15px' : '17px'};letter-spacing:-0.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:${isMobile ? '170px' : '260px'}}
  nav{display:flex;gap:${isMobile ? '10px' : '22px'};align-items:center}
  nav a{color:${muted};text-decoration:none;font-size:13px;font-weight:500}
  .btn{display:inline-flex;align-items:center;justify-content:center;padding:${isMobile ? '9px 14px' : '11px 22px'};border-radius:999px;background:${accent};color:#fff;font-size:${isMobile ? '12px' : '14px'};font-weight:600;text-decoration:none;border:0;white-space:nowrap}
  .btn-ghost{background:transparent;border:1px solid ${border};color:${ink}}
  .hero{padding:${isMobile ? '36px 18px 28px' : '64px 36px 52px'};display:grid;grid-template-columns:${heroImg && !isMobile ? '1.15fr 0.85fr' : '1fr'};gap:${isMobile ? '22px' : '38px'};align-items:center;max-width:1180px;margin:0 auto}
  .badge{display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:${dark ? '#93c5fd' : accent};border:1px solid ${dark ? 'rgba(147,197,253,0.35)' : border};margin-bottom:14px}
  h1{font-size:${isMobile ? '28px' : '46px'};line-height:1.08;letter-spacing:-0.03em;margin-bottom:14px}
  .sub{font-size:${isMobile ? '14px' : '17px'};color:${muted};max-width:560px;margin-bottom:22px}
  .cta-row{display:flex;flex-wrap:wrap;gap:10px}
  .hero-media{border-radius:14px;overflow:hidden;border:1px solid ${border};aspect-ratio:16/10;background:${cardBg}}
  .hero-media img{width:100%;height:100%;object-fit:cover;display:block}
  section{padding:${isMobile ? '28px 18px' : '44px 36px'};max-width:1180px;margin:0 auto}
  .sec-title{font-size:${isMobile ? '21px' : '28px'};letter-spacing:-0.02em;margin-bottom:10px}
  .intro-p{color:${muted};font-size:${isMobile ? '14px' : '15px'};max-width:680px}
  .grid{display:grid;grid-template-columns:${isMobile ? '1fr' : 'repeat(3,1fr)'};gap:${isMobile ? '12px' : '18px'};margin-top:20px}
  .svc-card{background:${cardBg};border:1px solid ${border};border-radius:12px;padding:${isMobile ? '16px' : '22px'}}
  .svc-num{display:inline-block;font-size:11px;font-weight:700;color:${accent};margin-bottom:8px;letter-spacing:0.08em}
  .svc-card h3{font-size:${isMobile ? '15px' : '17px'};margin-bottom:6px}
  .svc-card p{font-size:13px;color:${muted}}
  .highlights{list-style:none;display:grid;gap:10px;margin-top:16px}
  .highlights li{display:flex;align-items:flex-start;gap:10px;font-size:${isMobile ? '13px' : '14px'};color:${muted};background:${cardBg};border:1px solid ${border};padding:12px 14px;border-radius:10px}
  .dot{width:8px;height:8px;border-radius:50%;background:${accent};margin-top:6px;flex-shrink:0}
  .contact-box{margin-top:12px;padding:${isMobile ? '24px 18px' : '38px 36px'};border-radius:16px;background:linear-gradient(135deg,${cardBg},${dark ? '#0f172a' : '#f1f5f9'});border:1px solid ${border};text-align:center}
  .contact-bits{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;margin:14px 0 18px;font-size:13px;color:${muted}}
  footer{padding:20px;text-align:center;font-size:12px;color:${muted};border-top:1px solid ${border};margin-top:24px}
</style>
</head>
<body>
  <header>
    <div class="brand">${esc(spec.businessName)}</div>
    ${!isMobile ? `<nav>${navLinksHtml}</nav>` : ''}
    <a class="btn" href="#contact">${esc(spec.primaryCta)}</a>
  </header>

  <main>
    <div class="hero">
      <div>
        <span class="badge">${esc(spec.heroBadge)}</span>
        <h1>${esc(spec.heroTitle)}</h1>
        <p class="sub">${esc(spec.heroSubtitle)}</p>
        <div class="cta-row">
          <a class="btn" href="#contact">${esc(spec.primaryCta)}</a>
          <a class="btn btn-ghost" href="#services">${esc(spec.secondaryCta)}</a>
        </div>
      </div>
      ${heroImg ? `<div class="hero-media"><img src="${esc(heroImg)}" alt="${esc(spec.businessName)}" /></div>` : ''}
    </div>

    <section>
      <h2 class="sec-title">${esc(spec.introHeading)}</h2>
      <p class="intro-p">${esc(spec.introBody)}</p>
    </section>

    <section id="services">
      <h2 class="sec-title">${esc(spec.servicesHeading)}</h2>
      <div class="grid">${servicesHtml}</div>
    </section>

    <section>
      <h2 class="sec-title">${esc(spec.highlightsHeading)}</h2>
      <ul class="highlights">${highlightsHtml}</ul>
    </section>

    <section id="contact">
      <div class="contact-box">
        <h2 class="sec-title">${esc(spec.contactHeading)}</h2>
        <p class="intro-p" style="margin:0 auto">${esc(spec.contactBody)}</p>
        ${contactBits ? `<div class="contact-bits">${contactBits}</div>` : '<div style="height:14px"></div>'}
        <a class="btn" href="#contact">${esc(spec.primaryCta)}</a>
      </div>
    </section>
  </main>

  <footer>Redesigned preview for ${esc(spec.businessName)} · Non-destructive isolated mockup (original website untouched)</footer>
</body>
</html>`;
}

export function RedesignPreview({
  homepageUrl,
  spec,
  rationale,
  mobileBeforeScreenshot,
  desktopBeforeScreenshot,
}: RedesignPreviewProps) {
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [viewMode, setViewMode] = useState<'side-by-side' | 'after-only'>('side-by-side');

  const srcDoc = useMemo(() => buildRedesignSrcDoc(spec, viewport), [spec, viewport]);
  const beforeShot = viewport === 'mobile' ? mobileBeforeScreenshot : desktopBeforeScreenshot;

  return (
    <div className="ge-redesign-wrap">
      <div className="ge-redesign-toolbar">
        <div className="ge-toggle-group" role="tablist" aria-label="Preview device viewport">
          <button
            type="button"
            role="tab"
            aria-selected={viewport === 'desktop'}
            className={`ge-toggle-btn${viewport === 'desktop' ? ' is-active' : ''}`}
            onClick={() => setViewport('desktop')}
          >
            <Monitor size={15} aria-hidden="true" />
            <span>Desktop</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewport === 'mobile'}
            className={`ge-toggle-btn${viewport === 'mobile' ? ' is-active' : ''}`}
            onClick={() => setViewport('mobile')}
          >
            <Smartphone size={15} aria-hidden="true" />
            <span>Mobile</span>
          </button>
        </div>

        <div className="ge-toggle-group">
          <button
            type="button"
            className={`ge-toggle-btn${viewMode === 'side-by-side' ? ' is-active' : ''}`}
            onClick={() => setViewMode('side-by-side')}
          >
            <Columns2 size={15} aria-hidden="true" />
            <span>Before &amp; After</span>
          </button>
          <button
            type="button"
            className={`ge-toggle-btn${viewMode === 'after-only' ? ' is-active' : ''}`}
            onClick={() => setViewMode('after-only')}
          >
            <span>Full Redesign</span>
          </button>
        </div>
      </div>

      <div
        className={`ge-preview-grid${viewMode === 'after-only' ? ' is-single' : ''}${
          viewport === 'mobile' ? ' is-mobile' : ''
        }`}
      >
        {viewMode === 'side-by-side' && (
          <div className="ge-preview-pane">
            <div className="ge-pane-head">
              <span className="ge-pane-badge is-before">Before · Original</span>
              <a
                href={homepageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ge-pane-link"
              >
                <span>Open live site</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            </div>
            <div className={`ge-frame-shell${viewport === 'mobile' ? ' is-mobile' : ''}`}>
              {beforeShot ? (
                <img
                  src={beforeShot}
                  alt={`Original ${viewport} homepage screenshot of ${homepageUrl}`}
                  className="ge-before-img"
                />
              ) : (
                <div className="ge-before-empty">
                  <p>
                    Original {viewport} screenshot was not available from PageSpeed Insights for
                    this run.
                  </p>
                  <a
                    href={homepageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ge-btn-outline"
                  >
                    <span>View Live Homepage</span>
                    <ExternalLink size={14} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="ge-preview-pane">
          <div className="ge-pane-head">
            <span className="ge-pane-badge is-after">After · Redesigned Preview</span>
            <span className="ge-pane-meta">
              {viewport === 'mobile' ? '390 × 760 preview' : 'Isolated interactive preview'}
            </span>
          </div>
          <div className={`ge-frame-shell${viewport === 'mobile' ? ' is-mobile' : ''}`}>
            <iframe
              title={`${spec.businessName} ${viewport} redesign preview`}
              className="ge-redesign-iframe"
              sandbox=""
              srcDoc={srcDoc}
            />
          </div>
        </div>
      </div>

      {rationale.length > 0 && (
        <div className="ge-rationale-card">
          <h4>Design &amp; Conversion Improvements Applied</h4>
          <ul>
            {rationale.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="ge-rationale-note">
            Interactive sandboxed preview only — does not modify or publish anything to the
            customer&apos;s domain.
          </p>
        </div>
      )}
    </div>
  );
}
