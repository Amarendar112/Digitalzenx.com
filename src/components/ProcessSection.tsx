import { useEffect, useRef } from 'react';
import { DELIVERY_STAGES } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

// Sequential 7-segment water-pipeline timing across scroll progress [0..1]:
// Tank01 -> Pipe1-2 -> Tank02 -> Pipe2-3 -> Tank03 -> Pipe3-4 -> Tank04
const TANK_WINDOWS: [number, number][] = [
  [0.0, 0.14],
  [0.28, 0.42],
  [0.56, 0.7],
  [0.84, 1.0],
];

const PIPE_WINDOWS: [number, number][] = [
  [0.14, 0.28],
  [0.42, 0.56],
  [0.7, 0.84],
];

function segmentProgress(total: number, start: number, end: number): number {
  if (total <= start) return 0;
  if (total >= end) return 1;
  return (total - start) / (end - start);
}

export function ProcessSection() {
  const gridRef = useRef<HTMLOListElement>(null);
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const tankFillRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pipeTrackRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const pipeFillRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const measurePipes = () => {
      const isMobileVertical = window.innerWidth <= 960;
      const gridRect = grid.getBoundingClientRect();

      for (let i = 0; i < 3; i += 1) {
        const track = pipeTrackRefs.current[i];
        const a = nodeRefs.current[i];
        const b = nodeRefs.current[i + 1];
        if (!track || !a || !b) continue;

        const rectA = a.getBoundingClientRect();
        const rectB = b.getBoundingClientRect();

        if (isMobileVertical) {
          const top = rectA.bottom - gridRect.top;
          const height = Math.max(0, rectB.top - rectA.bottom);
          const left = rectA.left - gridRect.left + rectA.width / 2;

          track.style.left = `${left}px`;
          track.style.top = `${top}px`;
          track.style.width = '3px';
          track.style.height = `${height}px`;
          track.style.transform = 'translateX(-50%)';
          track.dataset.axis = 'y';
        } else {
          const left = rectA.right - gridRect.left;
          const width = Math.max(0, rectB.left - rectA.right);
          const top = rectA.top - gridRect.top + rectA.height / 2;

          track.style.left = `${left}px`;
          track.style.top = `${top}px`;
          track.style.width = `${width}px`;
          track.style.height = '3px';
          track.style.transform = 'translateY(-50%)';
          track.dataset.axis = 'x';
        }
      }
    };

    const applyProgress = (total: number) => {
      const clamped = Math.max(0, Math.min(1, total));
      const isMobileVertical = window.innerWidth <= 960;

      // Update each Tank (01 -> 04) bottom-to-top liquid fill
      TANK_WINDOWS.forEach(([start, end], idx) => {
        const p = segmentProgress(clamped, start, end);
        const fill = tankFillRefs.current[idx];
        const node = nodeRefs.current[idx];
        if (fill) {
          fill.style.transform = `scaleY(${p.toFixed(4)})`;
        }
        if (node) {
          node.dataset.filling = p > 0.01 && p < 0.99 ? 'true' : 'false';
          node.dataset.full = p >= 0.99 ? 'true' : 'false';
        }
      });

      // Update each connecting Pipeline segment left-to-right (or top-to-bottom on mobile)
      PIPE_WINDOWS.forEach(([start, end], idx) => {
        const p = segmentProgress(clamped, start, end);
        const fill = pipeFillRefs.current[idx];
        if (fill) {
          fill.style.transform = isMobileVertical
            ? `scaleY(${p.toFixed(4)})`
            : `scaleX(${p.toFixed(4)})`;
          fill.dataset.flowing = p > 0.01 && p < 0.99 ? 'true' : 'false';
        }
      });
    };

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      measurePipes();
      applyProgress(1);
      return;
    }

    let rafId = 0;

    const update = () => {
      rafId = 0;
      const rect = grid.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const isMobileVertical = window.innerWidth <= 960;

      // Start filling right as the 01-04 row enters view; complete cleanly as it rises up
      const start = viewportH * 0.84;
      const end = isMobileVertical ? viewportH * 0.16 : viewportH * 0.24;
      const progress = (start - rect.top) / Math.max(1, start - end);
      applyProgress(progress);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    const onResize = () => {
      measurePipes();
      onScroll();
    };

    measurePipes();
    update();

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <section id="process" className="section section-light">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">How We Deliver</p>
              <h2 className="section-title">
                Structured Execution From Strategy to{' '}
                <span className="title-accent">Scale.</span>
              </h2>
            </div>
            <p className="section-lead">
              A clear, four-stage delivery framework keeps business goals, technical decisions, and
              marketing execution tightly aligned at every milestone.
            </p>
          </div>
        </MotionReveal>

        <ol ref={gridRef} className="process-grid">
          {/* 3 discrete connecting pipeline segments measured precisely between tanks 01-02, 02-03, 03-04 */}
          {[0, 1, 2].map((pipeIdx) => (
            <span
              key={`pipe-${pipeIdx}`}
              ref={(el) => {
                pipeTrackRefs.current[pipeIdx] = el;
              }}
              className="process-pipe"
              aria-hidden="true"
            >
              <span
                ref={(el) => {
                  pipeFillRefs.current[pipeIdx] = el;
                }}
                className="process-pipe-fill"
              />
            </span>
          ))}

          {DELIVERY_STAGES.map((stage, idx) => (
            <li key={stage.number} className="process-step">
              <span
                ref={(el) => {
                  nodeRefs.current[idx] = el;
                }}
                className="process-node"
                data-filling="false"
                data-full="false"
                aria-hidden="true"
              >
                <span
                  ref={(el) => {
                    tankFillRefs.current[idx] = el;
                  }}
                  className="process-node-fill"
                />
                <span className="process-node-label">{stage.number}</span>
              </span>
              <MotionReveal delay={idx * 80}>
                <h3>{stage.title}</h3>
                <p className="process-summary">{stage.summary}</p>
                <p className="process-details">{stage.details}</p>
              </MotionReveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
