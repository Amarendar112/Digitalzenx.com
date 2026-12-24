import { ArrowRight, Code2, Cpu, TrendingUp } from 'lucide-react';
import { CAPABILITIES } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

const CAPABILITY_ICONS = [TrendingUp, Code2, Cpu];

interface CapabilitiesSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function CapabilitiesSection({ onOpenContact }: CapabilitiesSectionProps) {
  return (
    <section id="capabilities" className="section section-dark">
      <div className="capabilities-bg" aria-hidden="true">
        <img
          src="/images/hero-bg-marketing.jpg"
          alt=""
          className="capabilities-bg-img"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </div>
      <div className="capabilities-scrim" aria-hidden="true" />

      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">Core Capabilities</p>
              <h2 className="section-title">
                Everything You Need to Grow, Build and Automate.
              </h2>
            </div>
            <p className="section-lead">
              DigitalZenX operates as one integrated team—connecting customer acquisition, modern
              software engineering, and intelligent automation so digital execution compounds rather
              than fragments.
            </p>
          </div>
        </MotionReveal>

        <div className="capabilities-grid">
          {CAPABILITIES.map((cap, idx) => {
            const Icon = CAPABILITY_ICONS[idx] ?? Cpu;
            return (
              <MotionReveal key={cap.id} delay={idx * 80} className="capability-reveal">
                <article id={cap.id} className="capability-card">
                  <div className="capability-meta">
                    <span className="capability-icon" aria-hidden="true">
                      <Icon size={20} strokeWidth={1.75} />
                    </span>
                    <span className="num-index">{cap.number}</span>
                  </div>

                  <p className="capability-subtitle">{cap.subtitle}</p>
                  <h3>{cap.title}</h3>
                  <p className="capability-desc">{cap.description}</p>

                  <ul className="capability-list">
                    {cap.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>

                  {cap.ctaHref === '#contact' ? (
                    <button
                      type="button"
                      className="text-link text-link--light"
                      onClick={() => onOpenContact(cap.title)}
                    >
                      <span>{cap.ctaLabel}</span>
                      <ArrowRight aria-hidden="true" />
                    </button>
                  ) : (
                    <a href={cap.ctaHref} className="text-link text-link--light">
                      <span>{cap.ctaLabel}</span>
                      <ArrowRight aria-hidden="true" />
                    </a>
                  )}
                </article>
              </MotionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
