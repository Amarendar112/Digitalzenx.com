import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowRight, Globe2, MapPin } from 'lucide-react';
import { MotionReveal } from './MotionReveal';

interface AboutCompanySectionProps {
  onOpenContact: (topic?: string) => void;
}

const EXPERTISE_AREAS = [
  'Website Development',
  'UI/UX Design',
  'Creative Design',
  'Digital Marketing',
  'SEO',
  'GEO',
  'CRM Solutions',
  'AI-Powered Applications',
  'Business Process Automation',
];

const FOOTPRINT_ITEMS = [
  { label: 'Experience Gained', value: 'Bengaluru', icon: Globe2 },
  { label: 'Head Office', value: 'Warangal, Telangana', icon: MapPin },
  { label: 'Operations Hub', value: 'Hyderabad, Telangana', icon: MapPin },
  { label: 'Markets Served', value: 'India & International', icon: Globe2 },
];

export function AboutCompanySection({ onOpenContact }: AboutCompanySectionProps) {
  const quoteRef = useRef<HTMLQuoteElement>(null);
  const [quoteActive, setQuoteActive] = useState(false);

  useEffect(() => {
    const el = quoteRef.current;
    if (!el) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setQuoteActive(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setQuoteActive(true);
          } else {
            // Reset when scrolled away so it rolls out cleanly again when reopened
            setQuoteActive(false);
          }
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="about"
      className="about-section"
      aria-labelledby="about-company-heading"
    >
      <div className="about-grid-lines" aria-hidden="true" />

      <div className="container about-container">
        <div className="about-layout">
          {/* Left: Editorial Company Story */}
          <MotionReveal className="about-story-col">
            <p className="about-eyebrow">
              <span className="about-eyebrow-line" aria-hidden="true" />
              About DigitalZenX
            </p>

            <h2 id="about-company-heading" className="about-title">
              Built on Experience.
              <br />
              <span>Driven by Innovation.</span>
            </h2>

            <div className="about-prose">
              <p>
                DigitalZenX brings together creative thinking, technology and data to help
                businesses grow in an ever-evolving digital world. With experience gained in
                Bengaluru, we have expanded our operations to Warangal and Hyderabad, Telangana,
                India, with our office based in Warangal.
              </p>

              <p>
                We work with ambitious businesses, startups and growing brands across India and
                international markets to create meaningful digital experiences and intelligent
                business solutions.
              </p>

              <p>
                Our expertise spans website development, UI/UX design, creative design, digital
                marketing, SEO, GEO, CRM solutions, AI-powered applications and business process
                automation. We combine technology, creativity and strategic thinking to help
                businesses strengthen their online presence, streamline operations and unlock new
                growth opportunities.
              </p>

              <p>
                We believe digital growth is not about doing everything; it&apos;s about doing the
                right things with purpose. From understanding your business and developing the
                right strategy to implementation, performance analysis and continuous improvement,
                we focus on delivering solutions that create lasting value and measurable growth.
              </p>

              <p>
                At DigitalZenX, we combine creativity with data-driven thinking to turn insights
                into actionable strategies and strategies into business growth.
              </p>
            </div>

            <blockquote
              ref={quoteRef}
              className={`about-quote${quoteActive ? ' is-rolled' : ''}`}
            >
              <span className="about-quote-bar" aria-hidden="true" />
              <div className="about-quote-track">
                <p>
                  &ldquo;We don&apos;t just focus on numbers; we turn them into strategies that move
                  businesses forward.&rdquo;
                </p>
              </div>
            </blockquote>

            <div className="about-actions">
              <button
                type="button"
                className="about-cta-primary"
                onClick={() => onOpenContact('About DigitalZenX — Project Discussion')}
              >
                <span>Work With Us</span>
                <ArrowRight size={16} aria-hidden="true" />
              </button>

              <a href="#why-digitalzenx" className="about-cta-secondary">
                <span>Meet Leadership</span>
                <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
          </MotionReveal>

          {/* Right: Architectural Presence & Expertise Card */}
          <MotionReveal delay={100} className="about-side-col">
            <aside className="about-glass-card" aria-label="DigitalZenX footprint and expertise">
              <div className="about-media">
                <img
                  src="/images/growth-partner.jpg"
                  alt="Modern corporate strategy boardroom overlooking city skyline"
                  loading="lazy"
                  decoding="async"
                />
                <span className="about-media-scrim" aria-hidden="true" />
                <div className="about-media-caption">
                  <span className="about-caption-kicker">Company Profile</span>
                  <strong>DigitalZenX · Warangal &amp; Hyderabad</strong>
                </div>
              </div>

              <div className="about-glass-body">
                <div className="about-block">
                  <h3 className="about-block-heading">Geographic Footprint</h3>
                  <ul className="about-footprint-grid">
                    {FOOTPRINT_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item.label} className="about-footprint-item">
                          <span className="about-footprint-icon" aria-hidden="true">
                            <Icon size={15} strokeWidth={1.8} />
                          </span>
                          <div>
                            <span className="about-footprint-label">{item.label}</span>
                            <span className="about-footprint-value">{item.value}</span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="about-block about-block--divider">
                  <h3 className="about-block-heading">Core Expertise</h3>
                  <ul className="about-tags" aria-label="Core areas of expertise">
                    {EXPERTISE_AREAS.map((area) => (
                      <li key={area}>{area}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </aside>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
