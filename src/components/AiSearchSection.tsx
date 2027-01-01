import { MotionReveal } from './MotionReveal';
import { UnifiedAiSearch } from './UnifiedAiSearch';

interface AiSearchSectionProps {
  onOpenFullPage: (query?: string) => void;
  onOpenContact: (topic?: string) => void;
}

export function AiSearchSection({ onOpenFullPage, onOpenContact }: AiSearchSectionProps) {
  return (
    <section id="ai-search" className="ais-section" aria-labelledby="ai-search-heading">
      <div className="ais-section-ambient" aria-hidden="true" />
      <div className="container ais-section-inner">
        <MotionReveal>
          <div className="ais-section-header">
            <div>
              <p className="ais-eyebrow">
                <span className="ais-eyebrow-line" aria-hidden="true" />
                Unified AI Search
              </p>
              <h2 id="ai-search-heading" className="ais-heading">
                DigitalZenX AI <span className="title-accent">Search</span>
              </h2>
            </div>
            <p className="ais-lead">
              Powerful search for digital marketing, software and AI automations.
            </p>
          </div>
        </MotionReveal>

        <UnifiedAiSearch
          variant="section"
          onOpenFullPage={onOpenFullPage}
          onOpenContact={onOpenContact}
        />
      </div>
    </section>
  );
}
