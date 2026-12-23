import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Pause, Play } from 'lucide-react';
import { HERO_SLIDES } from '../data/siteData';

interface HeroSectionProps {
  onOpenContact: (topic?: string) => void;
}

export function HeroSection({ onOpenContact }: HeroSectionProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeSlide = HERO_SLIDES[activeIndex];

  // Auto-rotate categories every 7 seconds unless paused or reduced motion requested
  useEffect(() => {
    if (paused) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 7000);

    return () => window.clearInterval(timer);
  }, [paused]);

  // Subtle ambient neural node particle canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;

    const nodes = Array.from({ length: 34 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 100) / 100,
      vx: (((i % 7) - 3) * 0.00014) || 0.00008,
      vy: (((i % 5) - 2) * 0.00012) || -0.00007,
      r: (i % 3) + 1.1,
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (animate: boolean) => {
      const { width, height } = canvas.getBoundingClientRect();
      ctx.clearRect(0, 0, width, height);

      for (const n of nodes) {
        if (animate) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > 1) n.vx *= -1;
          if (n.y < 0 || n.y > 1) n.vy *= -1;
        }
      }

      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        const ax = a.x * width;
        const ay = a.y * height;

        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const bx = b.x * width;
          const by = b.y * height;
          const dx = ax - bx;
          const dy = ay - by;
          const dist = Math.hypot(dx, dy);

          if (dist < 170) {
            const alpha = (1 - dist / 170) * 0.16;
            ctx.strokeStyle = `rgba(96, 165, 250, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
          }
        }

        ctx.fillStyle = 'rgba(147, 197, 253, 0.55)';
        ctx.beginPath();
        ctx.arc(ax, ay, a.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    if (reduced || paused) {
      drawFrame(false);
    } else {
      const tick = () => {
        drawFrame(true);
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      window.removeEventListener('resize', resize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [paused]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
    }
  };

  return (
    <section id="home" className="hero" aria-label="DigitalZenX Overview">
      <div className="hero-bg-layer" aria-hidden="true">
        {HERO_SLIDES.map((slide, idx) => (
          <img
            key={slide.id}
            src={slide.image}
            alt=""
            className={`hero-bg-image ${idx === activeIndex ? 'is-active' : ''}`}
            loading={idx === 0 ? 'eager' : 'lazy'}
          />
        ))}
      </div>

      <div className="hero-scrim" aria-hidden="true" />
      <div className="hero-grid-overlay" aria-hidden="true" />
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />

      <div className="container hero-content">
        <div key={activeSlide.id} className="hero-copy-wrap hero-slide-enter">
          <p className="hero-eyebrow">
            <span className="hero-eyebrow-dot" aria-hidden="true" />
            <span>{activeSlide.eyebrow}</span>
          </p>

          <h1 className="hero-headline">{activeSlide.headline}</h1>

          <p className="hero-description">{activeSlide.description}</p>

          <div className="hero-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onOpenContact(activeSlide.shortLabel)}
            >
              <span>{activeSlide.primaryCta}</span>
              <ArrowRight aria-hidden="true" />
            </button>

            <a href={activeSlide.secondaryHref} className="btn btn-outline-dark">
              <span>{activeSlide.secondaryCta}</span>
              <ArrowRight aria-hidden="true" />
            </a>
          </div>

          <ul className="hero-tags" aria-label="Featured capabilities">
            {activeSlide.highlights.map((tag) => (
              <li key={tag} className="hero-tag">
                {tag}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="container hero-switcher-bar">
        <div className="hero-switcher-inner">
          <div
            className="hero-tablist"
            role="tablist"
            aria-label="Core capability showcase"
            onKeyDown={handleKeyDown}
          >
            {HERO_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                id={`hero-tab-${slide.id}`}
                aria-selected={idx === activeIndex}
                className="hero-tab"
                onClick={() => setActiveIndex(idx)}
              >
                <span className="hero-tab-index">{slide.index}</span>
                <span className="hero-tab-label">{slide.shortLabel}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            className="hero-pause-btn"
            onClick={() => setPaused((prev) => !prev)}
            aria-label={paused ? 'Play hero showcase rotation' : 'Pause hero showcase rotation'}
          >
            {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            <span>{paused ? 'Play' : 'Pause'}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
