import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type TouchEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Layers,
  Megaphone,
  Pause,
  Play,
} from 'lucide-react';
import { GlobeParticles } from './GlobeParticles';
import { AiCircuitPulse } from './AiCircuitPulse';

export interface HeroSlideConfig {
  id: string;
  index: string;
  tabLabel: string;
  eyebrow: string;
  headlineLine1: string;
  headlinePrefix: string;
  headlineAccent: string;
  description: string;
  primaryCtaLabel: string;
  primaryAction: 'contact' | 'ai-scroll';
  primaryTopic: string;
  secondaryHref: string;
  image: string;
  imageAlt: string;
  imagePosition: string;
}

export const HERO_SLIDER_CONFIG: HeroSlideConfig[] = [
  {
    id: 'digital-marketing',
    index: '01',
    tabLabel: 'Digital Marketing',
    eyebrow: 'DIGITAL MARKETING SERVICES',
    headlineLine1: 'Grow Your Business',
    headlinePrefix: 'with ',
    headlineAccent: 'Digital Marketing.',
    description:
      'Drive traffic. Generate leads. Increase sales. Build a stronger brand online.',
    primaryCtaLabel: 'Get a Free Consultation',
    primaryAction: 'contact',
    primaryTopic: 'Digital Marketing Consultation',
    secondaryHref: '#capabilities',
    image: '/images/hero-bg-marketing.jpg',
    imageAlt: 'Earth at night centered over glowing India symbolizing global digital marketing reach',
    imagePosition: 'right center',
  },
  {
    id: 'software-development',
    index: '02',
    tabLabel: 'Software Development',
    eyebrow: 'SOFTWARE DEVELOPMENT SERVICES',
    headlineLine1: 'Build Powerful',
    headlinePrefix: 'Digital ',
    headlineAccent: 'Solutions.',
    description:
      'Custom software, web and mobile applications that solve real business problems and drive growth.',
    primaryCtaLabel: 'Discuss Your Project',
    primaryAction: 'contact',
    primaryTopic: 'Software Development Project',
    secondaryHref: '#capabilities',
    image: '/images/hero-bg-software.jpg',
    imageAlt: 'Software engineering team building custom digital platforms in a modern office',
    imagePosition: 'right 28%',
  },
  {
    id: 'ai-automation',
    index: '03',
    tabLabel: 'AI & Automation',
    eyebrow: 'AI & AUTOMATION SERVICES',
    headlineLine1: 'Automate, Optimize',
    headlinePrefix: 'and Grow ',
    headlineAccent: 'with AI.',
    description:
      'AI-powered solutions, intelligent automation and custom workflows to improve efficiency, reduce costs and accelerate business growth.',
    primaryCtaLabel: 'Explore AI Solutions',
    primaryAction: 'ai-scroll',
    primaryTopic: 'AI & Automation Solutions',
    secondaryHref: '#ai-solutions',
    image: '/images/hero-bg-ai.jpg',
    imageAlt: 'Technology team collaborating on AI automation workflows in a modern office',
    imagePosition: 'right 24%',
  },
];

const SLIDE_ICONS = [Megaphone, Layers, Cpu];
const AUTO_INTERVAL_MS = 7000;
const SWIPE_THRESHOLD_PX = 45;

interface HeroSliderProps {
  onOpenContact: (topic?: string) => void;
}

export function HeroSlider({ onOpenContact }: HeroSliderProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [isHovering, setIsHovering] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const activeSlide = HERO_SLIDER_CONFIG[activeIndex];
  const isEffectivelyPaused = userPaused || isHovering;

  // Defer Slides 2 & 3 preload until browser is idle so Slide 1 renders instantaneously
  useEffect(() => {
    const preloadOthers = () => {
      for (const slide of HERO_SLIDER_CONFIG.slice(1)) {
        const img = new Image();
        img.decoding = 'async';
        img.src = slide.image;
      }
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(preloadOthers, { timeout: 1800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preloadOthers, 900);
    return () => window.clearTimeout(timer);
  }, []);

  const goToNext = useCallback(() => {
    setHasInteracted(true);
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDER_CONFIG.length);
  }, []);

  const goToPrev = useCallback(() => {
    setHasInteracted(true);
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDER_CONFIG.length) % HERO_SLIDER_CONFIG.length);
  }, []);

  const goToSlide = useCallback((index: number) => {
    setHasInteracted(true);
    setActiveIndex(index);
  }, []);

  useEffect(() => {
    if (isEffectivelyPaused) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(goToNext, AUTO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isEffectivelyPaused, goToNext, activeIndex]);

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goToNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goToPrev();
    }
  };

  const handleTouchStart = (event: TouchEvent<HTMLElement>) => {
    const touch = event.touches[0];
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - touchStartXRef.current;
    const deltaY = touch.clientY - touchStartYRef.current;

    if (Math.abs(deltaX) > SWIPE_THRESHOLD_PX && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) goToNext();
      else goToPrev();
    }

    touchStartXRef.current = null;
    touchStartYRef.current = null;
  };

  const handlePrimaryAction = (slide: HeroSlideConfig) => {
    if (slide.primaryAction === 'ai-scroll') {
      document.getElementById('ai-solutions')?.scrollIntoView({ behavior: 'smooth' });
    } else {
      onOpenContact(slide.primaryTopic);
    }
  };

  return (
    <section
      id="home"
      className="dzx-hero"
      aria-roledescription="carousel"
      aria-label="DigitalZenX Featured Services"
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Clean text-free full-bleed background images */}
      <div className="dzx-hero-backgrounds" aria-hidden="true">
        {HERO_SLIDER_CONFIG.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt=""
            className={`dzx-hero-bg-img ${idx === activeIndex ? 'is-active' : ''} ${!hasInteracted && idx === 0 ? 'is-instant' : ''}`}
            style={{ objectPosition: slide.imagePosition }}
            loading={idx === 0 ? 'eager' : 'lazy'}
            decoding={idx === 0 ? 'sync' : 'async'}
            fetchPriority={idx === 0 ? 'high' : 'low'}
            draggable={false}
          />
        ))}
        <GlobeParticles active={activeIndex === 0} />
        <AiCircuitPulse active={activeIndex === 2} />
      </div>

      {/* Smooth left-side dark scrim ensuring sharp contrast while keeping right photography vivid */}
      <div className="dzx-hero-scrim" aria-hidden="true" />

      {/* Live high-DPI editorial hero content */}
      <div className="container dzx-hero-content">
        <div
          key={activeSlide.id}
          role="group"
          aria-roledescription="slide"
          aria-label={`${activeIndex + 1} of ${HERO_SLIDER_CONFIG.length}: ${activeSlide.tabLabel}`}
          className={`dzx-hero-copy ${hasInteracted ? 'dzx-hero-copy-enter' : ''}`}
        >
          <p className="dzx-hero-eyebrow">{activeSlide.eyebrow}</p>

          <h1 className="dzx-hero-title">
            <span>{activeSlide.headlineLine1}</span>
            <br />
            <span>{activeSlide.headlinePrefix}</span>
            <span className="dzx-hero-accent">{activeSlide.headlineAccent}</span>
          </h1>

          <p className="dzx-hero-desc">{activeSlide.description}</p>

          <div className="dzx-hero-actions">
            <button
              type="button"
              className="btn-red-pill dzx-hero-cta-primary"
              onClick={() => handlePrimaryAction(activeSlide)}
            >
              <span>{activeSlide.primaryCtaLabel}</span>
              <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
            </button>

            <a href={activeSlide.secondaryHref} className="dzx-hero-cta-secondary">
              <span className="dzx-hero-play-icon" aria-hidden="true">
                <Play size={11} fill="currentColor" />
              </span>
              <span>Watch Overview</span>
            </a>
          </div>
        </div>
      </div>

      {/* Subtle Previous / Next edge arrows */}
      <button
        type="button"
        className="hero-slider-arrow hero-slider-arrow--prev"
        aria-label="Previous slide"
        onClick={goToPrev}
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </button>

      <button
        type="button"
        className="hero-slider-arrow hero-slider-arrow--next"
        aria-label="Next slide"
        onClick={goToNext}
      >
        <ChevronRight size={20} aria-hidden="true" />
      </button>

      {/* Single clean floating crimson-glass switcher directly over the pure hero image */}
      <div className="dzx-hero-bottom">
        <div className="container">
          <div className="dzx-switcher-row">
            <div className="hero-switcher-cards" role="tablist" aria-label="Service showcase slides">
              {HERO_SLIDER_CONFIG.map((slide, idx) => {
                const Icon = SLIDE_ICONS[idx] ?? Cpu;
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`hero-switcher-card ${isActive ? 'is-active' : ''}`}
                    onClick={() => goToSlide(idx)}
                  >
                    <span className="hero-switcher-card-left">
                      <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                      <span className="hero-switcher-card-label">{slide.tabLabel}</span>
                    </span>
                    <ArrowRight
                      size={15}
                      strokeWidth={1.75}
                      className="hero-switcher-card-arrow"
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="dzx-hero-indicators">
            <div className="hero-switcher-dots" aria-label="Slide indicators">
              {HERO_SLIDER_CONFIG.map((slide, idx) => (
                <button
                  key={`dot-${slide.id}`}
                  type="button"
                  aria-label={`Go to slide ${slide.index}: ${slide.tabLabel}`}
                  aria-current={idx === activeIndex ? 'true' : undefined}
                  className={`hero-switcher-dot ${idx === activeIndex ? 'is-active' : ''}`}
                  onClick={() => goToSlide(idx)}
                />
              ))}
            </div>

            <button
              type="button"
              className="dzx-hero-pause"
              aria-label={userPaused ? 'Play automatic slide rotation' : 'Pause automatic slide rotation'}
              onClick={() => setUserPaused((prev) => !prev)}
            >
              {userPaused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
              <span>{userPaused ? 'Play' : 'Pause'}</span>
            </button>
          </div>
        </div>

        {/* Hairline auto-advance progress bar */}
        <div className="hero-slider-progress" aria-hidden="true">
          <div
            key={`${activeIndex}-${isEffectivelyPaused ? 'p' : 'r'}`}
            className={`hero-slider-progress-fill ${isEffectivelyPaused ? 'is-paused' : ''}`}
          />
        </div>
      </div>
    </section>
  );
}
