import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  ThumbsUp,
  X,
} from 'lucide-react';
import { BUSINESS_CHALLENGES, type ChallengeItem } from '../data/siteData';

interface ChallengeMeta {
  image: string;
  tags: string[];
  detailLead: string;
}

const CHALLENGE_MEDIA: Record<string, ChallengeMeta> = {
  visibility: {
    image: '/images/challenge-1.jpg',
    tags: ['SEO', 'GEO', 'Search Visibility'],
    detailLead: 'Strengthen organic discovery across Google, local search, and AI answer engines.',
  },
  leads: {
    image: '/images/challenge-2.jpg',
    tags: ['Performance', 'CRO', 'Lead Funnels'],
    detailLead: 'Turn qualified visitor intent into consistent, measurable business inquiries.',
  },
  'manual-ops': {
    image: '/images/challenge-3.jpg',
    tags: ['Operations', 'Automation', 'Workflow'],
    detailLead: 'Replace repetitive manual follow-ups and spreadsheet work with reliable automation.',
  },
  'disconnected-systems': {
    image: '/images/challenge-4.jpg',
    tags: ['CRM', 'Integrations', 'Software'],
    detailLead: 'Connect marketing channels, WhatsApp conversations, and CRM data in one view.',
  },
  'outdated-websites': {
    image: '/images/challenge-5.jpg',
    tags: ['Web Engineering', 'UI/UX', 'Speed'],
    detailLead: 'Rebuild slow, dated websites into fast, credible, mobile-ready digital platforms.',
  },
  'inefficient-campaigns': {
    image: '/images/challenge-6.jpg',
    tags: ['Google Ads', 'Meta Ads', 'Analytics'],
    detailLead: 'Eliminate wasted ad spend with sharper targeting, tracking, and aligned landing pages.',
  },
};

interface ChallengesSectionProps {
  onOpenContact?: (topic?: string) => void;
}

function NetflixRankNumber({ rank }: { rank: number }) {
  return (
    <svg
      className="nf-rank-svg"
      viewBox="0 0 112 190"
      aria-hidden="true"
      focusable="false"
    >
      <text
        x="50%"
        y="94%"
        textAnchor="middle"
        className="nf-rank-text"
      >
        {rank}
      </text>
    </svg>
  );
}

const COUNT = BUSINESS_CHALLENGES.length;
const SLIDE_INTERVAL_MS = 1800; // ~700ms glide + ~1.1s preview hold in front

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function ChallengesSection({ onOpenContact }: ChallengesSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [selectedItem, setSelectedItem] = useState<ChallengeItem | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const modalRef = useRef<HTMLDialogElement>(null);

  const isPaused = userPaused || isHovering || Boolean(selectedItem) || reducedMotion;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % COUNT);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused]);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (selectedItem && !dialog.open) {
      dialog.showModal();
    } else if (!selectedItem && dialog.open) {
      dialog.close();
    }
  }, [selectedItem]);

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLiked = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const navigateToSolution = (item: ChallengeItem) => {
    setSelectedItem(null);
    const targetId = item.targetHref.replace('#', '');
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    } else if (onOpenContact) {
      onOpenContact(`${item.title} — ${item.solutionCategory}`);
    }
  };

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + COUNT) % COUNT);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % COUNT);

  const selectedMeta = selectedItem ? CHALLENGE_MEDIA[selectedItem.id] : null;

  return (
    <section
      id="challenges"
      className="section nf-challenges-section"
      aria-labelledby="challenges-heading"
    >
      <div className="nf-challenges-container">
        <div className="nf-challenges-header">
          <div>
            <p className="nf-challenges-eyebrow">Business Challenges</p>
            <h2 id="challenges-heading" className="nf-challenges-title">
              What&apos;s Holding Your{' '}
              <span className="nf-challenges-accent">Business Back?</span>
            </h2>
          </div>

          <div className="nf-stage-controls">
            <button
              type="button"
              className="nf-nav-circle"
              aria-label="Previous challenge"
              onClick={goPrev}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="nf-nav-circle"
              aria-label="Next challenge"
              onClick={goNext}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="nf-challenges-pause-btn"
              aria-label={userPaused ? 'Resume challenges loop' : 'Pause challenges loop'}
              onClick={() => setUserPaused((prev) => !prev)}
            >
              {userPaused ? (
                <Play size={12} fill="currentColor" aria-hidden="true" />
              ) : (
                <Pause size={12} aria-hidden="true" />
              )}
              <span>{userPaused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Continuous Center-Spotlight Preview Carousel */}
      <div
        className="nf-spotlight-viewport"
        role="region"
        aria-label="Top business challenges spotlight"
        onMouseEnter={() => setIsHovering(true)}
        onMouseLeave={() => setIsHovering(false)}
      >
        <div className="nf-spotlight-stage">
          {BUSINESS_CHALLENGES.map((item, idx) => {
            const rank = idx + 1;
            const meta = CHALLENGE_MEDIA[item.id];
            const offset = getCircularOffset(idx, activeIndex, COUNT);
            const absOff = Math.abs(offset);
            const isActive = offset === 0;
            const isHidden = absOff > 3;

            return (
              <div
                key={item.id}
                className={`nf-spot-item${isActive ? ' is-active' : ''}${isHidden ? ' is-hidden' : ''}`}
                style={
                  {
                    '--offset': offset,
                    '--abs-offset': absOff,
                  } as React.CSSProperties
                }
                aria-hidden={isHidden}
              >
                <div className="nf-rank-wrap">
                  <NetflixRankNumber rank={rank} />

                  <button
                    type="button"
                    className="nf-poster-card"
                    tabIndex={isHidden ? -1 : 0}
                    aria-label={
                      isActive
                        ? `${rank}. ${item.title} — Open full preview`
                        : `${rank}. ${item.title} — Bring to center preview`
                    }
                    onClick={() => {
                      if (isActive) setSelectedItem(item);
                      else setActiveIndex(idx);
                    }}
                  >
                    <img
                      src={meta.image}
                      alt={item.title}
                      className="nf-poster-img"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                    />
                    <span className="nf-poster-scrim" aria-hidden="true" />
                    <span className="nf-poster-content">
                      <span className="nf-poster-kicker">{item.solutionCategory}</span>
                      <span className="nf-poster-title">{item.title}</span>

                      {/* Live preview expands automatically on the centered card */}
                      <span className="nf-spot-preview" aria-hidden={!isActive}>
                        <span className="nf-spot-desc">{item.description}</span>
                        <span className="nf-spot-tags">
                          {meta.tags.slice(0, 3).map((tag) => (
                            <span key={tag} className="nf-spot-tag">
                              {tag}
                            </span>
                          ))}
                        </span>
                      </span>

                      <span className="nf-poster-badge">
                        <span>{isActive ? 'Open Preview' : 'View Solution'}</span>
                        <ArrowRight size={12} aria-hidden="true" />
                      </span>
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="nf-spot-dots" aria-label="Select challenge">
          {BUSINESS_CHALLENGES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`nf-spot-dot${idx === activeIndex ? ' is-active' : ''}`}
              aria-label={`Show ${idx + 1}. ${item.title}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              onClick={() => setActiveIndex(idx)}
            />
          ))}
        </div>
      </div>

      {/* Tap / More Info Preview Modal (works seamlessly on mobile, tablet & desktop) */}
      <dialog
        ref={modalRef}
        className="nf-modal"
        aria-labelledby="nf-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelectedItem(null);
        }}
        onClick={(e) => {
          if (e.target === modalRef.current) setSelectedItem(null);
        }}
      >
        {selectedItem && selectedMeta && (
          <div className="nf-modal-card">
            <div className="nf-modal-media">
              <img src={selectedMeta.image} alt={selectedItem.title} />
              <div className="nf-modal-media-scrim" aria-hidden="true" />
              <button
                type="button"
                className="nf-modal-close"
                aria-label="Close preview"
                onClick={() => setSelectedItem(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
              <div className="nf-modal-hero-text">
                <span className="nf-modal-badge">{selectedItem.solutionCategory}</span>
                <h3 id="nf-modal-title">{selectedItem.title}</h3>
              </div>
            </div>

            <div className="nf-modal-body">
              <div className="nf-preview-actions">
                <div className="nf-preview-actions-left">
                  <button
                    type="button"
                    className="nf-modal-cta"
                    onClick={() => navigateToSolution(selectedItem)}
                  >
                    <Play size={14} fill="currentColor" aria-hidden="true" />
                    <span>View Solution</span>
                  </button>

                  <button
                    type="button"
                    className={`nf-action-btn ${savedIds[selectedItem.id] ? 'is-active' : ''}`}
                    aria-label="Save challenge"
                    aria-pressed={Boolean(savedIds[selectedItem.id])}
                    onClick={() => toggleSaved(selectedItem.id)}
                  >
                    {savedIds[selectedItem.id] ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Plus size={16} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    className={`nf-action-btn ${likedIds[selectedItem.id] ? 'is-active' : ''}`}
                    aria-label="Mark as relevant"
                    aria-pressed={Boolean(likedIds[selectedItem.id])}
                    onClick={() => toggleLiked(selectedItem.id)}
                  >
                    <ThumbsUp size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="nf-preview-tags">
                {selectedMeta.tags.map((tag, tagIdx) => (
                  <span key={tag} className="nf-preview-tag">
                    {tagIdx > 0 && <span className="nf-preview-dot" aria-hidden="true">•</span>}
                    {tag}
                  </span>
                ))}
              </div>

              <p className="nf-modal-desc">{selectedItem.description}</p>
              <p className="nf-modal-lead">{selectedMeta.detailLead}</p>

              {onOpenContact && (
                <button
                  type="button"
                  className="nf-modal-talk"
                  onClick={() => {
                    const topic = `${selectedItem.title} — ${selectedItem.solutionCategory}`;
                    setSelectedItem(null);
                    onOpenContact(topic);
                  }}
                >
                  <span>Talk to an Expert About This</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
