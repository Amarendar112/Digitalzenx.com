import { Plus } from 'lucide-react';
import { FAQ_ITEMS } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

interface FaqSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function FaqSection({ onOpenContact }: FaqSectionProps) {
  return (
    <section id="faq" className="section section-light" aria-labelledby="faq-heading">
      <div className="container">
        <div className="faq-layout">
          <MotionReveal>
            <p className="eyebrow">Frequently Asked Questions</p>
            <h2 id="faq-heading" className="section-title">
              Everything You Need to Know About{' '}
              <span className="title-accent">DigitalZenX.</span>
            </h2>
            <p className="section-lead">
              Direct answers on how we work across digital marketing, software engineering, and AI
              automation for India and international clients.
            </p>
            <div style={{ marginTop: '1.75rem' }}>
              <button
                type="button"
                className="btn btn-outline-light"
                onClick={() => onOpenContact('General Question')}
              >
                Ask a Specific Question
              </button>
            </div>
          </MotionReveal>

          <div className="faq-list">
            {FAQ_ITEMS.map((item, idx) => (
              <details key={item.id} className="faq-item" open={idx === 0}>
                <summary className="faq-summary">
                  <span className="faq-marker" aria-hidden="true">
                    <Plus size={18} strokeWidth={2} />
                  </span>
                  <span>{item.question}</span>
                </summary>
                <div className="faq-answer">
                  <p>{item.answer}</p>
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
