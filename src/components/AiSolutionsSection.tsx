import { ArrowRight } from 'lucide-react';
import { AI_SOLUTIONS } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

interface AiSolutionsSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function AiSolutionsSection({ onOpenContact }: AiSolutionsSectionProps) {
  return (
    <section id="ai-solutions" className="section ai-section-clean">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">AI &amp; Automation</p>
              <h2 className="section-title">
                Intelligent AI Solutions Built for Real Business{' '}
                <span className="title-accent">Needs.</span>
              </h2>
            </div>
            <p className="section-lead">
              We focus on practical, reliable automation systems that shorten lead response times,
              eliminate repetitive admin work, and integrate cleanly with the tools your team uses.
            </p>
          </div>
        </MotionReveal>

        <div className="ai-layout">
          <div className="ai-visual-card">
            <img
              src="/images/ai-solutions-core.jpg"
              alt="Macro photograph of a precision microchip and dark circuit board powering modern AI and automation hardware"
              loading="lazy"
            />
            <div className="ai-visual-caption">
              <h3>Built for Operational Reliability</h3>
              <p>
                Every agent, WhatsApp workflow, and CRM integration is architected with clear
                business rules, structured data flows, and human oversight where judgment matters.
              </p>
              <ul className="ai-visual-points">
                <li>Clear business rules &amp; fallback handling</li>
                <li>Human oversight for critical decisions</li>
                <li>Direct sync with CRM, email &amp; WhatsApp</li>
              </ul>
            </div>
          </div>

          <div className="ai-list">
            {AI_SOLUTIONS.map((solution, idx) => (
              <MotionReveal key={solution.number} delay={idx * 50}>
                <article className="ai-row">
                  <span className="num-index ai-row-num">{solution.number}</span>
                  <div>
                    <span className="ai-row-tag">{solution.tag}</span>
                    <h3>{solution.title}</h3>
                    <p>{solution.description}</p>
                  </div>
                  <div className="ai-row-action">
                    <button
                      type="button"
                      className="text-link text-link--light"
                      aria-label={`Learn more about ${solution.title}`}
                      onClick={() => onOpenContact(solution.title)}
                    >
                      <span>Learn More</span>
                      <ArrowRight aria-hidden="true" />
                    </button>
                  </div>
                </article>
              </MotionReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
