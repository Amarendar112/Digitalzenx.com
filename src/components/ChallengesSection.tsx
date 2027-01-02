import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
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
const SLIDE_MS = 650;
const HOLD_MS = 1200; // Wait ~1 second in center preview before moving to next card

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function ChallengesSection({ onOpenContact }: ChallengesSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [previewVisible, setPreviewVisible] = useState(true);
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

  // Exact Netflix sequence: slide card to center -> pop preview forward -> hold 1s -> close -> next card
  useEffect(() => {
    if (isPaused) {
      setPreviewVisible(true);
      return;
    }

    const showTimer = window.setTimeout(() => {
      setPreviewVisible(true);
    }, SLIDE_MS);

    const hideTimer = window.setTimeout(() => {
      setPreviewVisible(false);
    }, SLIDE_MS + HOLD_MS);

    const nextTimer = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % COUNT);
    }, SLIDE_MS + HOLD_MS + 240);

    return () => {
      window.clearTimeout(showTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(nextTimer);
    };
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

  const jumpTo = (nextIdx: number) => {
    setPreviewVisible(false);
    setActiveIndex((nextIdx + COUNT) % COUNT);
    window.setTimeout(() => setPreviewVisible(true), SLIDE_MS * 0.65);
  };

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

  const activeItem = BUSINESS_CHALLENGES[activeIndex];
  const activeMeta = CHALLENGE_MEDIA[activeItem.id];
  const isActiveSaved = Boolean(savedIds[activeItem.id]);
  const isActiveLiked = Boolean(likedIds[activeItem.id]);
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
              onClick={() => jumpTo(activeIndex - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="nf-nav-circle"
              aria-label="Next challenge"
              onClick={() => jumpTo(activeIndex + 1)}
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

      {/* Netflix Top-10 Looping Row with Center Front Preview & Darkened Background Cards */}
      <div
        className={`nf-spotlight-viewport${previewVisible ? ' has-preview' : ''}`}
        role="region"
        aria-label="Top business challenges"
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
                  } as CSSProperties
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
                        : `${rank}. ${item.title} — Bring to center`
                    }
                    onClick={() => {
                      if (isActive) setSelectedItem(item);
                      else jumpTo(idx);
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
                      <span className="nf-poster-title">{item.title}</span>
                      <span className="nf-poster-badge">Solution Available</span>
                    </span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* Subtle dark vignette overlay behind the centered floating preview */}
          <div className="nf-stage-dimmer" aria-hidden="true" />

          {/* Exact Netflix-style Floating Front Preview Card at Center */}
          <article
            className={`nf-center-preview${previewVisible ? ' is-open' : ''}`}
            aria-live="polite"
            aria-hidden={!previewVisible}
          >
            <div className="nf-cp-media">
              <img src={activeMeta.image} alt={activeItem.title} />
              <div className="nf-cp-scrim" aria-hidden="true" />
              <div className="nf-cp-title-wrap">
                <span className="nf-cp-kicker">{activeItem.solutionCategory}</span>
                <h3>{activeItem.title}</h3>
              </div>
            </div>

            <div className="nf-cp-body">
              <div className="nf-preview-actions">
                <div className="nf-preview-actions-left">
                  <button
                    type="button"
                    className="nf-action-btn nf-action-btn--play"
                    tabIndex={previewVisible ? 0 : -1}
                    aria-label={`Explore ${activeItem.solutionCategory}`}
                    onClick={() => navigateToSolution(activeItem)}
                  >
                    <Play size={15} fill="currentColor" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={`nf-action-btn ${isActiveSaved ? 'is-active' : ''}`}
                    tabIndex={previewVisible ? 0 : -1}
                    aria-label={isActiveSaved ? 'Remove from saved list' : 'Save challenge'}
                    aria-pressed={isActiveSaved}
                    onClick={() => toggleSaved(activeItem.id)}
                  >
                    {isActiveSaved ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Plus size={16} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    className={`nf-action-btn ${isActiveLiked ? 'is-active' : ''}`}
                    tabIndex={previewVisible ? 0 : -1}
                    aria-label={isActiveLiked ? 'Remove priority mark' : 'Mark as relevant'}
                    aria-pressed={isActiveLiked}
                    onClick={() => toggleLiked(activeItem.id)}
                  >
                    <ThumbsUp size={15} aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  className="nf-action-btn"
                  tabIndex={previewVisible ? 0 : -1}
                  aria-label={`More info about ${activeItem.title}`}
                  onClick={() => setSelectedItem(activeItem)}
                >
                  <ChevronDown size={17} aria-hidden="true" />
                </button>
              </div>

              <div className="nf-cp-meta">
                <span className="nf-cp-chip">Solution</span>
                <span className="nf-cp-rank">#{activeIndex + 1}</span>
                <span className="nf-cp-cat">{activeItem.solutionCategory}</span>
              </div>

              <div className="nf-preview-tags">
                {activeMeta.tags.map((tag, tagIdx) => (
                  <span key={tag} className="nf-preview-tag">
                    {tagIdx > 0 && (
                      <span className="nf-preview-dot" aria-hidden="true">
                        •
                      </span>
                    )}
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </article>
        </div>

        <div className="nf-spot-dots" aria-label="Select challenge">
          {BUSINESS_CHALLENGES.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              className={`nf-spot-dot${idx === activeIndex ? ' is-active' : ''}`}
              aria-label={`Show ${idx + 1}. ${item.title}`}
              aria-current={idx === activeIndex ? 'true' : undefined}
              onClick={() => jumpTo(idx)}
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
