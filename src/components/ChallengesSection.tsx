import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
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

export function ChallengesSection({ onOpenContact }: ChallengesSectionProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<ChallengeItem | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const hoverTimerRef = useRef<number | null>(null);
  const modalRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (selectedItem && !dialog.open) {
      dialog.showModal();
    } else if (!selectedItem && dialog.open) {
      dialog.close();
    }
  }, [selectedItem]);

  useEffect(() => {
    return () => {
      if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    };
  }, []);

  const handleCardEnter = (id: string) => {
    if (!window.matchMedia('(hover: hover)').matches) return;
    if (hoverTimerRef.current !== null) window.clearTimeout(hoverTimerRef.current);
    hoverTimerRef.current = window.setTimeout(() => {
      setHoveredId(id);
    }, 120);
  };

  const handleCardLeave = () => {
    if (hoverTimerRef.current !== null) {
      window.clearTimeout(hoverTimerRef.current);
      hoverTimerRef.current = null;
    }
    setHoveredId(null);
  };

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLiked = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const navigateToSolution = (item: ChallengeItem) => {
    setHoveredId(null);
    setSelectedItem(null);
    const targetId = item.targetHref.replace('#', '');
    const target = document.getElementById(targetId);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth' });
    } else if (onOpenContact) {
      onOpenContact(`${item.title} — ${item.solutionCategory}`);
    }
  };

  const selectedMeta = selectedItem ? CHALLENGE_MEDIA[selectedItem.id] : null;

  return (
    <section
      id="challenges"
      className="section nf-challenges-section"
      aria-labelledby="challenges-heading"
    >
      <div className="nf-challenges-container">
        <div className="nf-challenges-header">
          <p className="nf-challenges-eyebrow">Business Challenges</p>
          <h2 id="challenges-heading" className="nf-challenges-title">
            What&apos;s Holding Your{' '}
            <span className="nf-challenges-accent">Business Back?</span>
          </h2>
        </div>

        <div className="nf-row-scroller" role="region" aria-label="Top business challenges">
          <ol className="nf-top-row">
            {BUSINESS_CHALLENGES.map((item, idx) => {
              const rank = idx + 1;
              const meta = CHALLENGE_MEDIA[item.id];
              const isHovered = hoveredId === item.id;
              const isSaved = Boolean(savedIds[item.id]);
              const isLiked = Boolean(likedIds[item.id]);
              const alignClass =
                idx === 0
                  ? 'nf-preview--start'
                  : idx === BUSINESS_CHALLENGES.length - 1
                    ? 'nf-preview--end'
                    : 'nf-preview--center';

              return (
                <li
                  key={item.id}
                  className={`nf-item ${isHovered ? 'is-hovered' : ''}`}
                  onMouseEnter={() => handleCardEnter(item.id)}
                  onMouseLeave={handleCardLeave}
                >
                  <div className="nf-rank-wrap">
                    <NetflixRankNumber rank={rank} />

                    <button
                      type="button"
                      className="nf-poster-card"
                      aria-label={`${rank}. ${item.title} — View preview and solution details`}
                      onClick={() => setSelectedItem(item)}
                    >
                      <img
                        src={meta.image}
                        alt={item.title}
                        className="nf-poster-img"
                        loading="lazy"
                        decoding="async"
                      />
                      <span className="nf-poster-scrim" aria-hidden="true" />
                      <span className="nf-poster-content">
                        <span className="nf-poster-title">{item.title}</span>
                        <span className="nf-poster-badge">Solution Available</span>
                      </span>
                    </button>
                  </div>

                  {/* Netflix-style floating hover preview card (desktop pointer) */}
                  <div
                    className={`nf-preview-card ${alignClass}`}
                    aria-hidden={!isHovered}
                  >
                    <div className="nf-preview-media">
                      <img src={meta.image} alt="" loading="lazy" />
                      <div className="nf-preview-media-scrim" aria-hidden="true" />
                      <p className="nf-preview-media-title">{item.title}</p>
                      <span className="nf-preview-bar" aria-hidden="true" />
                    </div>

                    <div className="nf-preview-body">
                      <div className="nf-preview-actions">
                        <div className="nf-preview-actions-left">
                          <button
                            type="button"
                            className="nf-action-btn nf-action-btn--play"
                            tabIndex={isHovered ? 0 : -1}
                            aria-label={`Explore ${item.solutionCategory}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              navigateToSolution(item);
                            }}
                          >
                            <Play size={15} fill="currentColor" aria-hidden="true" />
                          </button>

                          <button
                            type="button"
                            className={`nf-action-btn ${isSaved ? 'is-active' : ''}`}
                            tabIndex={isHovered ? 0 : -1}
                            aria-label={isSaved ? 'Remove from saved list' : 'Save challenge'}
                            aria-pressed={isSaved}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSaved(item.id);
                            }}
                          >
                            {isSaved ? (
                              <Check size={16} aria-hidden="true" />
                            ) : (
                              <Plus size={16} aria-hidden="true" />
                            )}
                          </button>

                          <button
                            type="button"
                            className={`nf-action-btn ${isLiked ? 'is-active' : ''}`}
                            tabIndex={isHovered ? 0 : -1}
                            aria-label={isLiked ? 'Remove priority mark' : 'Mark as relevant'}
                            aria-pressed={isLiked}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLiked(item.id);
                            }}
                          >
                            <ThumbsUp size={15} aria-hidden="true" />
                          </button>
                        </div>

                        <button
                          type="button"
                          className="nf-action-btn"
                          tabIndex={isHovered ? 0 : -1}
                          aria-label={`More info about ${item.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setHoveredId(null);
                            setSelectedItem(item);
                          }}
                        >
                          <ChevronDown size={17} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="nf-preview-tags">
                        {meta.tags.map((tag, tagIdx) => (
                          <span key={tag} className="nf-preview-tag">
                            {tagIdx > 0 && <span className="nf-preview-dot" aria-hidden="true">•</span>}
                            {tag}
                          </span>
                        ))}
                      </div>

                      <p className="nf-preview-desc">{item.description}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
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
