import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  Cpu,
  Eye,
  LayoutTemplate,
  ShoppingBag,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  PORTFOLIO_CATEGORIES,
  PORTFOLIO_ITEMS,
  type PortfolioCategory,
  type PortfolioItem,
} from '../data/siteData';
import { MotionReveal } from './MotionReveal';

interface PortfolioSectionProps {
  onOpenContact: (topic?: string) => void;
}

const ITEM_ICONS: Record<string, typeof Code2> = {
  'websites-corporate': Code2,
  'digital-marketing-analytics': TrendingUp,
  'software-crm-platforms': Cpu,
  'ecommerce-storefronts': ShoppingBag,
  'ai-workflow-automation': Cpu,
  'uiux-design-systems': LayoutTemplate,
};

export function PortfolioSection({ onOpenContact }: PortfolioSectionProps) {
  const [activeCategory, setActiveCategory] = useState<PortfolioCategory>('All');
  const [selectedItem, setSelectedItem] = useState<PortfolioItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const visibleItems =
    activeCategory === 'All'
      ? PORTFOLIO_ITEMS
      : PORTFOLIO_ITEMS.filter((item) => item.category === activeCategory);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (selectedItem) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [selectedItem]);

  const handleCloseModal = () => {
    setSelectedItem(null);
  };

  const handleRequestWork = (item: PortfolioItem) => {
    setSelectedItem(null);
    onOpenContact(`Case Study Request: ${item.title}`);
  };

  return (
    <section id="portfolio" className="portfolio-section">
      {/* Crisp architectural glass-office backdrop matching CapabilitiesSection depth */}
      <div className="portfolio-bg" aria-hidden="true">
        <img
          src="/images/challenges-bg.jpg"
          alt=""
          className="portfolio-bg-img"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </div>
      <div className="portfolio-scrim" aria-hidden="true" />
      <div className="portfolio-grid-lines" aria-hidden="true" />

      <div className="container portfolio-container">
        <MotionReveal>
          <div className="portfolio-header">
            <div>
              <p className="portfolio-eyebrow">
                <span className="portfolio-eyebrow-line" aria-hidden="true" />
                Portfolio &amp; Capabilities
              </p>
              <h2 className="portfolio-title">
                Turning Ideas Into Digital{' '}
                <span className="title-accent">Impact.</span>
              </h2>
            </div>

            <div className="portfolio-header-right">
              <p className="portfolio-lead">
                Explore the craft behind our websites, growth campaigns, custom software, and
                automation workflows. Verified client case studies and live walkthroughs are shared
                directly upon request.
              </p>
              <button
                type="button"
                className="portfolio-header-cta"
                onClick={() => onOpenContact('Portfolio & Case Study Walkthrough')}
              >
                <span className="portfolio-header-cta-icon" aria-hidden="true">
                  <ArrowUpRight size={13} strokeWidth={2.2} />
                </span>
                <span>Request Full Deck</span>
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </div>
        </MotionReveal>

        <div
          className="portfolio-filters"
          role="tablist"
          aria-label="Filter portfolio categories"
        >
          {PORTFOLIO_CATEGORIES.map((category) => {
            const count =
              category === 'All'
                ? PORTFOLIO_ITEMS.length
                : PORTFOLIO_ITEMS.filter((i) => i.category === category).length;

            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={activeCategory === category}
                className="filter-tab"
                onClick={() => setActiveCategory(category)}
              >
                <span>{category}</span>
                <span className="filter-tab-count">{count}</span>
              </button>
            );
          })}
        </div>

        <div className="portfolio-grid" role="tabpanel">
          {visibleItems.map((item, idx) => {
            const Icon = ITEM_ICONS[item.id] ?? Code2;

            return (
              <MotionReveal key={item.id} delay={(idx % 3) * 60} className="portfolio-reveal">
                <article className="portfolio-card">
                  <button
                    type="button"
                    className="portfolio-media-btn"
                    onClick={() => setSelectedItem(item)}
                    aria-label={`Preview ${item.title}`}
                  >
                    <img
                      src={item.image}
                      alt={item.imageAlt}
                      loading="lazy"
                      decoding="async"
                      width={1200}
                      height={800}
                    />
                    <span className="portfolio-media-sheen" aria-hidden="true" />
                    <span className="portfolio-hover-pill" aria-hidden="true">
                      <Eye size={13} />
                      <span>Preview Work</span>
                    </span>
                  </button>

                  <div className="portfolio-body">
                    <div className="portfolio-meta-row">
                      <div className="portfolio-meta">
                        <span className="portfolio-cat">{item.category}</span>
                        <span className="portfolio-dot" aria-hidden="true" />
                        <span className="portfolio-industry">{item.industry}</span>
                      </div>
                      <span className="portfolio-num" aria-hidden="true">
                        {item.index}
                      </span>
                    </div>

                    <h3 className="portfolio-card-title">
                      <button
                        type="button"
                        className="portfolio-title-btn"
                        onClick={() => setSelectedItem(item)}
                      >
                        {item.title}
                      </button>
                    </h3>

                    <p className="portfolio-summary">{item.summary}</p>

                    <div className="portfolio-card-footer">
                      <button
                        type="button"
                        className="portfolio-pill-cta"
                        onClick={() => setSelectedItem(item)}
                      >
                        <span className="portfolio-pill-icon" aria-hidden="true">
                          <Icon size={13} strokeWidth={2} />
                        </span>
                        <span>View Project Scope</span>
                        <ArrowRight
                          className="portfolio-pill-arrow"
                          size={15}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>

                      <button
                        type="button"
                        className="portfolio-icon-action"
                        onClick={() => handleRequestWork(item)}
                        aria-label={`Request case study for ${item.title}`}
                        title="Request Relevant Work"
                      >
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              </MotionReveal>
            );
          })}
        </div>
      </div>

      <dialog
        ref={dialogRef}
        className="portfolio-modal"
        aria-labelledby="portfolio-modal-title"
        onCancel={(event) => {
          event.preventDefault();
          handleCloseModal();
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            handleCloseModal();
          }
        }}
      >
        {selectedItem && (
          <div className="portfolio-modal-inner">
            <button
              type="button"
              className="portfolio-modal-close"
              onClick={handleCloseModal}
              aria-label="Close preview"
            >
              <X size={20} aria-hidden="true" />
            </button>

            <div className="portfolio-modal-media">
              <img
                src={selectedItem.image}
                alt={selectedItem.imageAlt}
                width={1200}
                height={800}
              />
              <span className="portfolio-modal-scrim" aria-hidden="true" />
              <div className="portfolio-modal-media-meta">
                <span className="portfolio-modal-cat">{selectedItem.category}</span>
                <span className="portfolio-modal-ind">{selectedItem.industry}</span>
              </div>
            </div>

            <div className="portfolio-modal-body">
              <h3 id="portfolio-modal-title">{selectedItem.title}</h3>
              <p className="portfolio-modal-scope">{selectedItem.scopeLabel}</p>
              <p className="portfolio-modal-summary">{selectedItem.summary}</p>

              <ul className="portfolio-modal-deliverables">
                {selectedItem.deliverables.map((deliverable) => (
                  <li key={deliverable}>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{deliverable}</span>
                  </li>
                ))}
              </ul>

              <div className="portfolio-modal-actions">
                <button
                  type="button"
                  className="portfolio-modal-primary"
                  onClick={() => handleRequestWork(selectedItem)}
                >
                  <span>Request Relevant Work</span>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="portfolio-modal-secondary"
                  onClick={handleCloseModal}
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
