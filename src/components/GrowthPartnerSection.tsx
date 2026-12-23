import { useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import { GROWTH_PILLARS } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

interface GrowthPartnerSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function GrowthPartnerSection({ onOpenContact }: GrowthPartnerSectionProps) {
  const [activeId, setActiveId] = useState(GROWTH_PILLARS[0].id);
  const activePillar = GROWTH_PILLARS.find((p) => p.id === activeId) ?? GROWTH_PILLARS[0];

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIdx = GROWTH_PILLARS.findIndex((p) => p.id === activeId);
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveId(GROWTH_PILLARS[(currentIdx + 1) % GROWTH_PILLARS.length].id);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveId(
        GROWTH_PILLARS[(currentIdx - 1 + GROWTH_PILLARS.length) % GROWTH_PILLARS.length].id,
      );
    }
  };

  return (
    <section id="growth-partner" className="section section-navy">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">Integrated Approach</p>
              <h2 className="section-title">Your Growth Partner in the Digital Era.</h2>
            </div>
            <p className="section-lead">
              We don&apos;t believe in disconnected services. We combine strategy, marketing and
              technology to create solutions that deliver meaningful business growth.
            </p>
          </div>
        </MotionReveal>

        <div className="partner-layout">
          <div
            className="partner-tabs"
            role="tablist"
            aria-label="Strategic partnership pillars"
            onKeyDown={handleKeyDown}
          >
            {GROWTH_PILLARS.map((pillar, idx) => (
              <button
                key={pillar.id}
                type="button"
                role="tab"
                id={`partner-tab-${pillar.id}`}
                aria-selected={pillar.id === activeId}
                className="partner-tab"
                onClick={() => setActiveId(pillar.id)}
              >
                <span className="partner-tab-left">
                  <span className="num-index partner-tab-num">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="partner-tab-label">{pillar.label}</span>
                </span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`partner-tab-${activePillar.id}`}
            className="partner-panel-card"
          >
            <div className="partner-media">
              <img
                src="/images/growth-partner.jpg"
                alt="Modern enterprise strategy studio environment"
                loading="lazy"
              />
            </div>

            <div className="partner-panel-body">
              <h3>{activePillar.heading}</h3>
              <p>{activePillar.description}</p>

              <ul className="partner-deliverables">
                {activePillar.deliverables.map((item) => (
                  <li key={item}>
                    <Check aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="partner-outcome">
                <span className="partner-outcome-label">{activePillar.outcomeFocus}</span>
                <button
                  type="button"
                  className="text-link text-link--dark"
                  onClick={() => onOpenContact(activePillar.label)}
                >
                  <span>Discuss This Pillar</span>
                  <ArrowRight aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
