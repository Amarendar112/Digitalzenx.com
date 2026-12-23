import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_ITEMS,
  type PortfolioCategory,
} from '../data/siteData';
import { MotionReveal } from './MotionReveal';

interface PortfolioSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function PortfolioSection({ onOpenContact }: PortfolioSectionProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('All');

  const visibleItems =
    activeCategory === 'All'
      ? PORTFOLIO_ITEMS
      : PORTFOLIO_ITEMS.filter((item) => item.category === activeCategory);

  return (
    <section id="portfolio" className="section section-dark">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">Portfolio &amp; Case Studies</p>
              <h2 className="section-title">Turning Ideas Into Digital Impact.</h2>
            </div>
            <p className="section-lead">
              We publish only real projects and verified client engagements. Below are structured
              showcase slots across each service discipline ready for verified case study entries.
            </p>
          </div>
        </MotionReveal>

        <div
          className="portfolio-filters"
          role="tablist"
          aria-label="Filter portfolio categories"
        >
          {PORTFOLIO_CATEGORIES.map((category) => (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={activeCategory === category}
              className="filter-tab"
              onClick={() => setActiveCategory(category)}
            >
              {category}
            </button>
          ))}
        </div>

        <div className="portfolio-grid">
          {visibleItems.map((item, idx) => (
            <MotionReveal key={item.id} delay={(idx % 3) * 70}>
              <article className="portfolio-card">
                <div className="portfolio-media">
                  <img src={item.image} alt={`${item.category} showcase visual`} loading="lazy" />
                  {item.isPlaceholder && (
                    <span className="portfolio-slot-tag">Showcase Slot</span>
                  )}
                </div>

                <div className="portfolio-body">
                  <div className="portfolio-meta">
                    <span>{item.category}</span>
                    <span>{item.industry}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="portfolio-client">{item.clientLabel}</p>
                  <p className="portfolio-summary">{item.summary}</p>
                  <button
                    type="button"
                    className="text-link text-link--dark"
                    onClick={() => onOpenContact(`Case Study Request: ${item.category}`)}
                  >
                    <span>Request Relevant Work</span>
                    <ArrowRight aria-hidden="true" />
                  </button>
                </div>
              </article>
            </MotionReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
