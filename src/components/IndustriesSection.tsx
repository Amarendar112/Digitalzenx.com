import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { INDUSTRIES } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

interface IndustriesSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function IndustriesSection({ onOpenContact }: IndustriesSectionProps) {
  const [selectedId, setSelectedId] = useState(INDUSTRIES[0].id);
  const activeIndustry = INDUSTRIES.find((ind) => ind.id === selectedId) ?? INDUSTRIES[0];

  return (
    <section id="industries" className="section section-dark">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">Industries We Serve</p>
              <h2 className="section-title">
                Technology and Growth Solutions Across{' '}
                <span className="title-accent">Industries.</span>
              </h2>
            </div>
            <p className="section-lead">
              From regulated service businesses to high-velocity commerce and SaaS startups, we
              adapt acquisition channels, software architecture, and automation to how each sector
              actually operates.
            </p>
          </div>
        </MotionReveal>

        <div className="industries-layout">
          <div className="industries-grid" role="tablist" aria-label="Industries served">
            {INDUSTRIES.map((industry) => (
              <button
                key={industry.id}
                type="button"
                role="tab"
                id={`industry-tab-${industry.id}`}
                aria-selected={industry.id === selectedId}
                className="industry-btn"
                onClick={() => setSelectedId(industry.id)}
              >
                <span className="industry-btn-name">{industry.name}</span>
                <ArrowRight aria-hidden="true" />
              </button>
            ))}
          </div>

          <div
            role="tabpanel"
            aria-labelledby={`industry-tab-${activeIndustry.id}`}
            className="industry-spotlight"
          >
            <div className="industry-spotlight-media">
              <img
                key={activeIndustry.id}
                src={activeIndustry.image}
                alt={activeIndustry.imageAlt}
                width={1200}
                height={675}
                loading="lazy"
                decoding="async"
                className="industry-spotlight-img"
              />
            </div>

            <div className="industry-spotlight-body">
              <p className="industry-spotlight-eyebrow">{activeIndustry.focus}</p>
              <h3>{activeIndustry.name}</h3>
              <p>{activeIndustry.description}</p>

              <ul className="industry-caps" aria-label={`Key focus areas for ${activeIndustry.name}`}>
                {activeIndustry.capabilities.map((cap) => (
                  <li key={cap} className="industry-cap-chip">
                    {cap}
                  </li>
                ))}
              </ul>

              <button
                type="button"
                className="text-link text-link--dark"
                onClick={() => onOpenContact(`${activeIndustry.name} Solutions`)}
              >
                <span>Discuss {activeIndustry.name} Strategy</span>
                <ArrowRight aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
