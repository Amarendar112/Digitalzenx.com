import { useEffect, useRef } from 'react';

interface GlobeParticlesProps {
  active: boolean;
}

interface Hub {
  id: string;
  // Normalized coordinates inside the hero-bg-marketing.jpg source image
  u: number;
  v: number;
  color: 'gold' | 'red' | 'white';
  primary?: boolean;
}

interface ArcRoute {
  from: string;
  to: string;
  lift: number; // Curve height above chord (normalized)
  duration: number; // Seconds for one full flight
  phase: number; // Initial offset 0..1
  tint: 'gold' | 'blue' | 'white';
}

interface StarParticle {
  x: number;
  y: number;
  r: number;
  alpha: number;
  phase: number;
  speed: number;
}

// Mapped directly to visible glowing city regions in hero-bg-marketing.jpg
const HUBS: Hub[] = [
  { id: 'delhi', u: 0.708, v: 0.455, color: 'gold', primary: true },
  { id: 'mumbai', u: 0.670, v: 0.635, color: 'gold', primary: true },
  { id: 'hyderabad', u: 0.735, v: 0.675, color: 'red', primary: true },
  { id: 'bengaluru', u: 0.742, v: 0.790, color: 'gold', primary: true },
  { id: 'chennai', u: 0.785, v: 0.785, color: 'white' },
  { id: 'kolkata', u: 0.848, v: 0.562, color: 'gold' },
  { id: 'colombo', u: 0.785, v: 0.895, color: 'white' },
  { id: 'dubai', u: 0.525, v: 0.505, color: 'gold', primary: true },
  { id: 'riyadh', u: 0.435, v: 0.495, color: 'white' },
  { id: 'tehran', u: 0.482, v: 0.358, color: 'red' },
  { id: 'egypt', u: 0.355, v: 0.470, color: 'white' },
  { id: 'istanbul', u: 0.382, v: 0.312, color: 'gold' },
  { id: 'central', u: 0.618, v: 0.258, color: 'white' },
  { id: 'east', u: 0.945, v: 0.375, color: 'gold' },
  { id: 'sea', u: 0.962, v: 0.690, color: 'gold', primary: true },
];

const HUB_MAP = new Map(HUBS.map((h) => [h.id, h]));

const ROUTES: ArcRoute[] = [
  // International corridors soaring gracefully out above the Earth horizon
  { from: 'delhi', to: 'istanbul', lift: 0.22, duration: 5.4, phase: 0.05, tint: 'white' },
  { from: 'mumbai', to: 'dubai', lift: 0.14, duration: 3.9, phase: 0.28, tint: 'gold' },
  { from: 'hyderabad', to: 'dubai', lift: 0.18, duration: 4.4, phase: 0.62, tint: 'white' },
  { from: 'hyderabad', to: 'east', lift: 0.24, duration: 5.8, phase: 0.15, tint: 'blue' },
  { from: 'delhi', to: 'east', lift: 0.19, duration: 4.8, phase: 0.74, tint: 'gold' },
  { from: 'mumbai', to: 'istanbul', lift: 0.26, duration: 6.2, phase: 0.42, tint: 'white' },
  { from: 'bengaluru', to: 'sea', lift: 0.19, duration: 4.5, phase: 0.08, tint: 'gold' },
  { from: 'dubai', to: 'egypt', lift: 0.12, duration: 3.6, phase: 0.55, tint: 'blue' },
  { from: 'tehran', to: 'central', lift: 0.13, duration: 4.1, phase: 0.85, tint: 'white' },
  { from: 'delhi', to: 'central', lift: 0.14, duration: 4.0, phase: 0.36, tint: 'blue' },
  { from: 'kolkata', to: 'sea', lift: 0.16, duration: 4.2, phase: 0.52, tint: 'white' },
  { from: 'mumbai', to: 'riyadh', lift: 0.19, duration: 4.9, phase: 0.18, tint: 'gold' },
  { from: 'chennai', to: 'east', lift: 0.25, duration: 5.9, phase: 0.66, tint: 'white' },
  { from: 'central', to: 'east', lift: 0.18, duration: 5.1, phase: 0.48, tint: 'blue' },
  // Regional Indian network pulses
  { from: 'delhi', to: 'hyderabad', lift: 0.08, duration: 3.2, phase: 0.12, tint: 'gold' },
  { from: 'mumbai', to: 'bengaluru', lift: 0.07, duration: 2.9, phase: 0.71, tint: 'white' },
  { from: 'hyderabad', to: 'kolkata', lift: 0.09, duration: 3.4, phase: 0.33, tint: 'gold' },
  { from: 'bengaluru', to: 'colombo', lift: 0.06, duration: 2.7, phase: 0.89, tint: 'blue' },
];

function createStars(count: number): StarParticle[] {
  let seed = 918273;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: 0.32 + rand() * 0.68,
    y: rand() * 0.94,
    r: 0.45 + rand() * 0.85,
    alpha: 0.18 + rand() * 0.42,
    phase: rand() * Math.PI * 2,
    speed: 0.6 + rand() * 1.1,
  }));
}

function quadPoint(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  t: number,
): { x: number; y: number } {
  const inv = 1 - t;
  return {
    x: inv * inv * x0 + 2 * inv * t * cx + t * t * x1,
    y: inv * inv * y0 + 2 * inv * t * cy + t * t * y1,
  };
}

export function GlobeParticles({ active }: GlobeParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointerRef = useRef({ targetX: 0, targetY: 0, currentX: 0, currentY: 0 });
  const activeRef = useRef(active);

  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const stars = createStars(58);
    let width = 0;
    let height = 0;
    let rafId = 0;
    let isTabVisible = !document.hidden;
    const imgAspect = 16 / 9;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    // Matches CSS `object-fit: cover; object-position: right center;` so every arc locks to real city hubs
    const projectUV = (u: number, v: number, px: number, py: number) => {
      const canvasAspect = width / height;
      let drawW: number;
      let drawH: number;
      let offsetX: number;
      let offsetY: number;

      if (canvasAspect > imgAspect) {
        drawW = width;
        drawH = width / imgAspect;
        offsetX = 0;
        offsetY = (height - drawH) * 0.5;
      } else {
        drawH = height;
        drawW = height * imgAspect;
        offsetX = width - drawW; // right-aligned matching object-position: right center
        offsetY = 0;
      }

      return {
        x: offsetX + u * drawW - px * 10,
        y: offsetY + v * drawH - py * 6,
      };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      pointerRef.current.targetX = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      pointerRef.current.targetY = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };

    const handlePointerLeave = () => {
      pointerRef.current.targetX = 0;
      pointerRef.current.targetY = 0;
    };

    const strokeForTint = (tint: ArcRoute['tint'], alpha: number) => {
      if (tint === 'gold') return `rgba(253, 211, 102, ${alpha})`;
      if (tint === 'blue') return `rgba(147, 197, 253, ${alpha})`;
      return `rgba(241, 245, 249, ${alpha})`;
    };

    const glowForTint = (tint: ArcRoute['tint'], alpha: number) => {
      if (tint === 'gold') return `rgba(251, 191, 36, ${alpha})`;
      if (tint === 'blue') return `rgba(96, 165, 250, ${alpha})`;
      return `rgba(255, 255, 255, ${alpha})`;
    };

    const drawFrame = (timeMs: number, animate: boolean) => {
      const timeSec = timeMs * 0.001;
      ctx.clearRect(0, 0, width, height);

      const ptr = pointerRef.current;
      ptr.currentX += (ptr.targetX - ptr.currentX) * 0.04;
      ptr.currentY += (ptr.targetY - ptr.currentY) * 0.04;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      // Subtle atmospheric sapphire rim breathing softly along the Earth curve
      const pulse = 0.9 + Math.sin(timeSec * 0.5) * 0.1;
      const rimGrad = ctx.createRadialGradient(
        width * 0.72 - ptr.currentX * 8,
        height * 0.25 - ptr.currentY * 6,
        width * 0.02,
        width * 0.72 - ptr.currentX * 8,
        height * 0.25 - ptr.currentY * 6,
        width * 0.36,
      );
      rimGrad.addColorStop(0, `rgba(96, 165, 250, ${(0.085 * pulse).toFixed(3)})`);
      rimGrad.addColorStop(0.55, `rgba(37, 99, 235, ${(0.03 * pulse).toFixed(3)})`);
      rimGrad.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.fillStyle = rimGrad;
      ctx.fillRect(0, 0, width, height);

      // Quiet distant space stars twinkling smoothly
      for (const s of stars) {
        const twinkle = 0.55 + 0.45 * Math.sin(timeSec * s.speed + s.phase);
        const sx = s.x * width - ptr.currentX * 4;
        const sy = s.y * height - ptr.currentY * 3;
        ctx.fillStyle = `rgba(226, 232, 240, ${(s.alpha * twinkle).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 1) Faint continuous arc corridors + 2) Animated comet/signal pulses traveling city → city
      for (const route of ROUTES) {
        const fromHub = HUB_MAP.get(route.from);
        const toHub = HUB_MAP.get(route.to);
        if (!fromHub || !toHub) continue;

        const p0 = projectUV(fromHub.u, fromHub.v, ptr.currentX, ptr.currentY);
        const p1 = projectUV(toHub.u, toHub.v, ptr.currentX, ptr.currentY);

        // Compute outward arched control point (soaring smoothly above the Earth's surface)
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        const arcLiftPx = route.lift * Math.min(width, height * 1.65);
        const cx = midX - (p1.y - p0.y) * 0.14;
        const cy = midY - arcLiftPx;

        // Crisp base corridor arc line
        ctx.strokeStyle = strokeForTint(route.tint, 0.24);
        ctx.lineWidth = 0.95;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(cx, cy, p1.x, p1.y);
        ctx.stroke();

        // Cycle progress 0..1 with brief natural pause between launches (1.25 scale -> 0..1 flight, 1..1.25 ripple fade)
        const cycle = animate ? ((timeSec / route.duration + route.phase) % 1.28) : (route.phase * 0.8 + 0.15);
        const flightT = Math.min(1, Math.max(0, cycle));

        if (cycle <= 1.0) {
          const tailLen = 0.28;
          const tailStart = Math.max(0, flightT - tailLen);
          const segments = 24;

          // Tapered luminous comet tail traveling from one hub to another
          for (let i = 0; i < segments; i += 1) {
            const tA = tailStart + ((flightT - tailStart) * i) / segments;
            const tB = tailStart + ((flightT - tailStart) * (i + 1)) / segments;
            const a = quadPoint(p0.x, p0.y, cx, cy, p1.x, p1.y, tA);
            const b = quadPoint(p0.x, p0.y, cx, cy, p1.x, p1.y, tB);
            const frac = (i + 1) / segments;

            ctx.strokeStyle = strokeForTint(route.tint, Number((frac * frac * 0.88).toFixed(3)));
            ctx.lineWidth = 0.7 + frac * 1.35;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }

          // Bright glowing comet head
          const head = quadPoint(p0.x, p0.y, cx, cy, p1.x, p1.y, flightT);
          const headHalo = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 11);
          headHalo.addColorStop(0, glowForTint(route.tint, 0.92));
          headHalo.addColorStop(0.35, glowForTint(route.tint, 0.35));
          headHalo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = headHalo;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 11, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(255, 255, 255, 1)';
          ctx.beginPath();
          ctx.arc(head.x, head.y, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Gentle arrival ripple ring when a signal reaches the destination city
        if (animate && cycle > 0.96 && cycle < 1.28) {
          const rp = (cycle - 0.96) / 0.32;
          const rippleR = 2 + rp * 16;
          const rippleAlpha = (1 - rp) * 0.58;
          ctx.strokeStyle = strokeForTint(route.tint, Number(rippleAlpha.toFixed(3)));
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.arc(p1.x, p1.y, rippleR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // 3) Crisp city beacon pinpoints (gold, white, and subtle red accents matching the reference!)
      for (const hub of HUBS) {
        const pt = projectUV(hub.u, hub.v, ptr.currentX, ptr.currentY);
        const beaconPulse = 0.72 + 0.28 * Math.sin(timeSec * 1.9 + hub.u * 19 + hub.v * 11);

        const glowR = hub.primary ? 13 : 8;
        const glowColor =
          hub.color === 'red'
            ? `rgba(239, 68, 68, ${(0.55 * beaconPulse).toFixed(3)})`
            : hub.color === 'gold'
              ? `rgba(251, 191, 36, ${(0.52 * beaconPulse).toFixed(3)})`
              : `rgba(147, 197, 253, ${(0.42 * beaconPulse).toFixed(3)})`;

        const halo = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, glowR);
        halo.addColorStop(0, glowColor);
        halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        const dotColor =
          hub.color === 'red'
            ? `rgba(248, 113, 113, ${beaconPulse.toFixed(3)})`
            : hub.color === 'gold'
              ? `rgba(254, 240, 138, ${beaconPulse.toFixed(3)})`
              : `rgba(255, 255, 255, ${beaconPulse.toFixed(3)})`;

        ctx.fillStyle = dotColor;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, hub.primary ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fill();

        if (hub.primary) {
          const ringR = 4 + ((timeSec * 1.1 + hub.u * 7) % 1) * 10;
          const ringA = (1 - ((timeSec * 1.1 + hub.u * 7) % 1)) * 0.32;
          ctx.strokeStyle =
            hub.color === 'red'
              ? `rgba(248, 113, 113, ${ringA.toFixed(3)})`
              : `rgba(253, 224, 71, ${ringA.toFixed(3)})`;
          ctx.lineWidth = 0.85;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      ctx.restore();
    };

    const startLoop = () => {
      if (rafId || reducedMotion || !isTabVisible) return;
      const tick = (now: number) => {
        if (!isTabVisible) {
          rafId = 0;
          return;
        }
        if (activeRef.current) {
          drawFrame(now, true);
        }
        rafId = window.requestAnimationFrame(tick);
      };
      rafId = window.requestAnimationFrame(tick);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible) startLoop();
      else stopLoop();
    };

    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (reducedMotion) {
      drawFrame(0, false);
    } else {
      startLoop();
    }

    return () => {
      stopLoop();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerleave', handlePointerLeave);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={`globe-particles-canvas ${active ? 'is-active' : ''}`}
      aria-hidden="true"
    />
  );
}
