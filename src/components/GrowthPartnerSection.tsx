import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pause,
  Play,
  Plus,
  ThumbsUp,
  X,
} from 'lucide-react';

interface ClientLogoItem {
  id: string;
  name: string;
  logo: string;
  scale?: number; // Subtle optical scaling only (keeps original structure 100% untouched)
}

const CLIENT_LOGOS: ClientLogoItem[] = [
  { id: 'unigm', name: 'University of Greater Manchester', logo: '/images/clients/unigm.png', scale: 1.02 },
  { id: 'chefworks', name: 'ChefWorks', logo: '/images/clients/cw.webp', scale: 1.04 },
  { id: 'eazy-clinics', name: 'Eazy Clinics', logo: '/images/clients/client-untitled.png', scale: 1.08 },
  { id: 'hear-again', name: 'Hear Again', logo: '/images/clients/client-download.webp', scale: 1.08 },
  { id: 'sitas', name: "Sita's Signature", logo: '/images/clients/sitas.png', scale: 0.94 },
  { id: 'ebike', name: 'The E-Bike Store', logo: '/images/clients/ebike.png', scale: 1.12 },
  { id: 'partner-mark', name: 'Client Partner', logo: '/images/clients/group-2293.svg', scale: 1.06 },
  { id: 'st-marys', name: "St. Mary's Public School", logo: '/images/clients/logo-1.png', scale: 1.04 },
  { id: 'ignis', name: 'Ignis', logo: '/images/clients/ignis.avif', scale: 1.0 },
  { id: 'skinthetic', name: 'Skinthetic', logo: '/images/clients/client-partner.jpg', scale: 1.02 },
  { id: 'smw-bosch', name: 'SMW Bosch', logo: '/images/clients/smw-bosch-clean.png', scale: 0.92 },
  { id: 'bosch-service', name: 'Bosch Service', logo: '/images/clients/bosch-service.png', scale: 0.94 },
  { id: 'aditi', name: 'Aditi Hearing Solutions', logo: '/images/clients/aditi.png', scale: 1.04 },
];

interface GrowthPartnerSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function GrowthPartnerSection({ onOpenContact }: GrowthPartnerSectionProps) {
  const [userPaused, setUserPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const [selectedClient, setSelectedClient] = useState<ClientLogoItem | null>(null);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const modalRef = useRef<HTMLDialogElement>(null);

  const isPaused = userPaused || isHovering || Boolean(selectedClient);

  useEffect(() => {
    const dialog = modalRef.current;
    if (!dialog) return;
    if (selectedClient && !dialog.open) {
      dialog.showModal();
    } else if (!selectedClient && dialog.open) {
      dialog.close();
    }
  }, [selectedClient]);

  const toggleSaved = (id: string) => {
    setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleLiked = (id: string) => {
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="growth-partner"
      className="nf-clients-section"
      aria-labelledby="clients-collection-heading"
    >
      <img
        src="/images/clients-collection-bg.jpg"
        alt=""
        className="nf-clients-bg"
        aria-hidden="true"
        loading="lazy"
        decoding="async"
      />
      <div className="nf-clients-scrim" aria-hidden="true" />

      <div className="nf-clients-layout">
        {/* Left Featured Collection Editorial Block (matches Netflix reference) */}
        <div className="nf-clients-intro">
          <div className="nf-clients-lockup">
            <h2 id="clients-collection-heading" className="nf-clients-title">
              <span>TRUSTED</span>
              <span>CLIENTS</span>
            </h2>
            <p className="nf-clients-kicker">Featured Partners</p>
          </div>

          <p className="nf-clients-desc">
            Brands and organizations partnering with DigitalZenX across digital marketing, software
            engineering, and AI automation.
          </p>

          <div className="nf-clients-actions">
            <button
              type="button"
              className="nf-clients-explore-btn"
              onClick={() => onOpenContact('Partner With DigitalZenX')}
            >
              Explore All
            </button>

            <button
              type="button"
              className="nf-clients-pause-btn"
              aria-label={userPaused ? 'Resume client logo loop' : 'Pause client logo loop'}
              onClick={() => setUserPaused((prev) => !prev)}
            >
              {userPaused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
              <span>{userPaused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        </div>

        {/* Right Seamless Infinite Looping Netflix Card Carousel */}
        <div
          className="nf-clients-marquee-wrap"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
          aria-label="Client logos carousel"
        >
          <div className={`nf-clients-track ${isPaused ? 'is-paused' : ''}`}>
            {[0, 1].map((dupIndex) => (
              <ul
                key={dupIndex}
                className="nf-clients-list"
                aria-hidden={dupIndex === 1}
              >
                {CLIENT_LOGOS.map((client) => (
                  <li key={`${dupIndex}-${client.id}`} className="nf-client-item">
                    <button
                      type="button"
                      className="nf-client-card"
                      tabIndex={dupIndex === 1 ? -1 : 0}
                      aria-label={`Preview ${client.name}`}
                      onClick={() => setSelectedClient(client)}
                    >
                      <span className="nf-client-logo-box">
                        <img
                          src={client.logo}
                          alt={client.name}
                          className="nf-client-logo-img"
                          style={client.scale ? { transform: `scale(${client.scale})` } : undefined}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                        />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      </div>

      {/* Netflix-style Client Preview Modal (hover/click/touch) */}
      <dialog
        ref={modalRef}
        className="nf-modal"
        aria-labelledby="nf-client-modal-title"
        onCancel={(e) => {
          e.preventDefault();
          setSelectedClient(null);
        }}
        onClick={(e) => {
          if (e.target === modalRef.current) setSelectedClient(null);
        }}
      >
        {selectedClient && (
          <div className="nf-modal-card">
            <div className="nf-client-modal-media">
              <img
                src={selectedClient.logo}
                alt={selectedClient.name}
                className="nf-client-modal-img"
              />
              <button
                type="button"
                className="nf-modal-close"
                aria-label="Close client preview"
                onClick={() => setSelectedClient(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="nf-modal-body">
              <div className="nf-preview-actions">
                <div className="nf-preview-actions-left">
                  <button
                    type="button"
                    className="nf-modal-cta"
                    onClick={() => {
                      const topic = `Similar Project Like ${selectedClient.name}`;
                      setSelectedClient(null);
                      onOpenContact(topic);
                    }}
                  >
                    <Play size={14} fill="currentColor" aria-hidden="true" />
                    <span>Work With Us</span>
                  </button>

                  <button
                    type="button"
                    className={`nf-action-btn ${savedIds[selectedClient.id] ? 'is-active' : ''}`}
                    aria-label="Bookmark client"
                    aria-pressed={Boolean(savedIds[selectedClient.id])}
                    onClick={() => toggleSaved(selectedClient.id)}
                  >
                    {savedIds[selectedClient.id] ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <Plus size={16} aria-hidden="true" />
                    )}
                  </button>

                  <button
                    type="button"
                    className={`nf-action-btn ${likedIds[selectedClient.id] ? 'is-active' : ''}`}
                    aria-label="Like partner showcase"
                    aria-pressed={Boolean(likedIds[selectedClient.id])}
                    onClick={() => toggleLiked(selectedClient.id)}
                  >
                    <ThumbsUp size={15} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <h3 id="nf-client-modal-title" className="nf-client-modal-name">
                {selectedClient.name}
              </h3>

              <div className="nf-preview-tags">
                <span className="nf-preview-tag">DigitalZenX Client Partner</span>
                <span className="nf-preview-tag">
                  <span className="nf-preview-dot" aria-hidden="true">•</span>
                  Featured Collection
                </span>
              </div>

              <p className="nf-modal-lead">
                Official client logo showcased in the DigitalZenX partner collection. Verified case
                study details can be requested directly through our team.
              </p>

              <button
                type="button"
                className="nf-modal-talk"
                onClick={() => {
                  const topic = `Case Study Inquiry: ${selectedClient.name}`;
                  setSelectedClient(null);
                  onOpenContact(topic);
                }}
              >
                <span>Request Project Overview</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
