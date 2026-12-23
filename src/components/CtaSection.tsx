import { ArrowRight } from 'lucide-react';
import { MotionReveal } from './MotionReveal';

interface CtaSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function CtaSection({ onOpenContact }: CtaSectionProps) {
  return (
    <section id="contact" className="cta-section" aria-labelledby="cta-heading">
      <img
        src="/images/cta-horizon.jpg"
        alt=""
        className="cta-bg"
        aria-hidden="true"
        loading="lazy"
      />
      <div className="cta-scrim" aria-hidden="true" />

      <div className="container cta-inner">
        <MotionReveal>
          <p className="eyebrow" style={{ color: 'var(--accent-soft)' }}>
            Next Step
          </p>
          <h2 id="cta-heading" className="cta-title">
            Ready to Transform Your Business?
          </h2>
          <p className="cta-desc">
            Let&apos;s combine strategy, technology and intelligent automation to build what&apos;s
            next for your business.
          </p>
          <div className="cta-actions">
            <button
              type="button"
              className="btn btn-light"
              onClick={() => onOpenContact('Start a Project')}
            >
              <span>Start a Project</span>
              <ArrowRight aria-hidden="true" />
            </button>
            <button
              type="button"
              className="btn btn-outline-dark"
              onClick={() => onOpenContact('Contact Our Team')}
            >
              <span>Contact Our Team</span>
              <ArrowRight aria-hidden="true" />
            </button>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
