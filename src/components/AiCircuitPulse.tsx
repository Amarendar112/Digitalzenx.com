import { useEffect, useRef, useState } from 'react';

interface AiCircuitPulseProps {
  active: boolean;
}

const IMG_W = 1344;
const IMG_H = 756;
const SCREEN_RECT = { x: 985, y: 112, w: 359, h: 224 };
const OBJ_POS_Y = 0.24; // Matches CSS `object-position: right 24%`

interface TraceDef {
  points: [number, number][]; // Exact source-image pixel coords starting from center -> outward
  duration: number; // Seconds to travel full line length
  delay: number; // Staggered loop offset (seconds)
  tailFraction: number; // Fraction of trace lit at once (0.18 - 0.32)
}

// Individual circuit traces radiating outward line-by-line from center X (1194, 214)
const TRACES: TraceDef[] = [
  // Right-side branches
  {
    points: [[1194, 214], [1222, 186], [1274, 186], [1292, 168], [1338, 168]],
    duration: 2.3,
    delay: 0.0,
    tailFraction: 0.26,
  },
  {
    points: [[1194, 214], [1234, 214], [1254, 198], [1306, 198], [1322, 184], [1344, 184]],
    duration: 2.6,
    delay: 0.75,
    tailFraction: 0.24,
  },
  {
    points: [[1194, 214], [1226, 224], [1298, 224], [1324, 206], [1344, 206]],
    duration: 2.4,
    delay: 1.5,
    tailFraction: 0.26,
  },
  {
    points: [[1194, 214], [1220, 236], [1272, 236], [1294, 254], [1344, 254]],
    duration: 2.5,
    delay: 0.4,
    tailFraction: 0.25,
  },
  {
    points: [[1218, 238], [1240, 260], [1240, 290], [1262, 312], [1332, 312]],
    duration: 2.8,
    delay: 1.9,
    tailFraction: 0.24,
  },
  // Upward vertical Y-branch (left fork & right fork)
  {
    points: [[1194, 214], [1222, 186], [1238, 186], [1238, 146], [1222, 130]],
    duration: 2.1,
    delay: 1.15,
    tailFraction: 0.28,
  },
  {
    points: [[1194, 214], [1222, 186], [1238, 186], [1238, 146], [1254, 130]],
    duration: 2.1,
    delay: 1.25,
    tailFraction: 0.28,
  },
  // Topmost upper-right diagonal
  {
    points: [[1222, 186], [1248, 162], [1282, 162], [1300, 142], [1344, 142]],
    duration: 2.4,
    delay: 2.2,
    tailFraction: 0.26,
  },

  // Left-side branches (staying cleanly above the woman's hair)
  {
    points: [[1194, 214], [1166, 186], [1124, 186], [1106, 170], [1038, 170]],
    duration: 2.35,
    delay: 0.2,
    tailFraction: 0.26,
  },
  {
    points: [[1194, 214], [1162, 202], [1120, 202], [1102, 188], [1018, 188]],
    duration: 2.65,
    delay: 1.05,
    tailFraction: 0.24,
  },
  {
    points: [[1194, 214], [1156, 224], [1108, 224], [1086, 208], [1026, 208]],
    duration: 2.5,
    delay: 1.75,
    tailFraction: 0.26,
  },
  {
    points: [[1194, 214], [1168, 238], [1122, 238], [1104, 250], [1062, 250]],
    duration: 2.2,
    delay: 0.6,
    tailFraction: 0.28,
  },
];

interface PreparedTrace {
  localPts: [number, number][];
  cumLen: number[];
  totalLen: number;
  duration: number;
  delay: number;
  tailFraction: number;
}

function prepareTraces(): PreparedTrace[] {
  return TRACES.map((trace) => {
    const localPts: [number, number][] = trace.points.map(([x, y]) => [
      x - SCREEN_RECT.x,
      y - SCREEN_RECT.y,
    ]);
    const cumLen: number[] = [0];
    let total = 0;
    for (let i = 1; i < localPts.length; i += 1) {
      total += Math.hypot(
        localPts[i][0] - localPts[i - 1][0],
        localPts[i][1] - localPts[i - 1][1],
      );
      cumLen.push(total);
    }
    return {
      localPts,
      cumLen,
      totalLen: total,
      duration: trace.duration,
      delay: trace.delay,
      tailFraction: trace.tailFraction,
    };
  });
}

function samplePointAt(trace: PreparedTrace, dist: number): [number, number] {
  const clamped = Math.max(0, Math.min(trace.totalLen, dist));
  for (let i = 1; i < trace.cumLen.length; i += 1) {
    if (clamped <= trace.cumLen[i]) {
      const segStart = trace.cumLen[i - 1];
      const segLen = Math.max(0.0001, trace.cumLen[i] - segStart);
      const t = (clamped - segStart) / segLen;
      return [
        trace.localPts[i - 1][0] + (trace.localPts[i][0] - trace.localPts[i - 1][0]) * t,
        trace.localPts[i - 1][1] + (trace.localPts[i][1] - trace.localPts[i - 1][1]) * t,
      ];
    }
  }
  return trace.localPts[trace.localPts.length - 1];
}

export function AiCircuitPulse({ active }: AiCircuitPulseProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const [shouldInit, setShouldInit] = useState(active);
  activeRef.current = active;

  useEffect(() => {
    if (active && !shouldInit) setShouldInit(true);
  }, [active, shouldInit]);

  useEffect(() => {
    if (!shouldInit) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const traces = prepareTraces();
    let rafId = 0;
    let isTabVisible = !document.hidden;
    let destroyed = false;

    // Exact pixel mask of the real blue circuit lines from hero-bg-ai.jpg
    const circuitMask = document.createElement('canvas');
    circuitMask.width = SCREEN_RECT.w;
    circuitMask.height = SCREEN_RECT.h;
    const maskCtx = circuitMask.getContext('2d');

    // Offscreen line-streak canvas masked strictly against circuitMask
    const streakCanvas = document.createElement('canvas');
    streakCanvas.width = SCREEN_RECT.w;
    streakCanvas.height = SCREEN_RECT.h;
    const streakCtx = streakCanvas.getContext('2d');

    // Soft tight glow layer for authentic thin neon traces (never a wide blast!)
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = SCREEN_RECT.w;
    glowCanvas.height = SCREEN_RECT.h;
    const glowCtx = glowCanvas.getContext('2d');

    let maskReady = false;
    let viewW = 0;
    let viewH = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      viewW = Math.max(1, Math.floor(rect.width));
      viewH = Math.max(1, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewW * dpr);
      canvas.height = Math.floor(viewH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const srcImg = new Image();
    srcImg.decoding = 'async';
    srcImg.src = '/images/hero-bg-ai.jpg';
    srcImg.onload = () => {
      if (destroyed || !maskCtx) return;

      const tmp = document.createElement('canvas');
      tmp.width = SCREEN_RECT.w;
      tmp.height = SCREEN_RECT.h;
      const tCtx = tmp.getContext('2d');
      if (!tCtx) return;

      tCtx.drawImage(
        srcImg,
        SCREEN_RECT.x,
        SCREEN_RECT.y,
        SCREEN_RECT.w,
        SCREEN_RECT.h,
        0,
        0,
        SCREEN_RECT.w,
        SCREEN_RECT.h,
      );

      const imageData = tCtx.getImageData(0, 0, SCREEN_RECT.w, SCREEN_RECT.h);
      const data = imageData.data;

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const blueExcess = b - r;
        const cyanLift = (b + g) * 0.5 - r;

        if (blueExcess > 16 && cyanLift > 12 && b > 68) {
          const strength = Math.min(1, Math.max(0, (blueExcess - 14) / 62));
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
          data[i + 3] = Math.round(Math.pow(strength, 0.7) * 255);
        } else {
          data[i + 3] = 0;
        }
      }

      maskCtx.putImageData(imageData, 0, 0);
      maskReady = true;

      if (reducedMotion && activeRef.current) {
        drawFrame(900);
      }
    };

    const getScreenDestRect = () => {
      const imgAspect = IMG_W / IMG_H;
      const viewAspect = viewW / viewH;
      let drawW: number;
      let drawH: number;
      let offsetX: number;
      let offsetY: number;

      if (viewAspect > imgAspect) {
        drawW = viewW;
        drawH = viewW / imgAspect;
        offsetX = 0;
        offsetY = (viewH - drawH) * OBJ_POS_Y;
      } else {
        drawH = viewH;
        drawW = viewH * imgAspect;
        offsetX = viewW - drawW;
        offsetY = 0;
      }

      const scaleX = drawW / IMG_W;
      const scaleY = drawH / IMG_H;

      return {
        dx: offsetX + SCREEN_RECT.x * scaleX,
        dy: offsetY + SCREEN_RECT.y * scaleY,
        dw: SCREEN_RECT.w * scaleX,
        dh: SCREEN_RECT.h * scaleY,
      };
    };

    const drawFrame = (timeMs: number) => {
      ctx.clearRect(0, 0, viewW, viewH);
      if (!maskReady || !streakCtx || !glowCtx) return;

      const timeSec = timeMs * 0.001;

      streakCtx.globalCompositeOperation = 'source-over';
      streakCtx.clearRect(0, 0, SCREEN_RECT.w, SCREEN_RECT.h);
      streakCtx.lineCap = 'round';
      streakCtx.lineJoin = 'round';

      // Draw each individual traveling neon segment along its exact trace line
      for (const trace of traces) {
        // Loop cycle with a calm pause between consecutive pulses on the same line
        const cycleDur = trace.duration + 1.3;
        const elapsed = (timeSec + trace.delay) % cycleDur;
        if (elapsed > trace.duration + 0.35) continue;

        const progress = Math.min(1, elapsed / trace.duration);
        const headDist = progress * trace.totalLen;
        const tailLen = trace.totalLen * trace.tailFraction;
        const tailDist = Math.max(0, headDist - tailLen);
        const fadeOut = elapsed > trace.duration ? 1 - (elapsed - trace.duration) / 0.35 : 1;

        const segments = 14;
        for (let s = 0; s < segments; s += 1) {
          const d0 = tailDist + ((headDist - tailDist) * s) / segments;
          const d1 = tailDist + ((headDist - tailDist) * (s + 1)) / segments;
          if (d1 - d0 < 0.2) continue;

          const p0 = samplePointAt(trace, d0);
          const p1 = samplePointAt(trace, d1);
          const frac = (s + 1) / segments;
          const alpha = frac * frac * fadeOut;

          // Bright electric cyan trail ramping cleanly to white-hot pinpoint head
          const red = Math.round(45 + frac * 195);
          const green = Math.round(185 + frac * 70);
          streakCtx.strokeStyle = `rgba(${red}, ${green}, 255, ${alpha.toFixed(3)})`;
          // Wide enough to reliably cover the exact real underlying trace pixels;
          // destination-in with circuitMask trims it to pixel-exact thinness!
          streakCtx.lineWidth = 10;
          streakCtx.beginPath();
          streakCtx.moveTo(p0[0], p0[1]);
          streakCtx.lineTo(p1[0], p1[1]);
          streakCtx.stroke();
        }

        // Crisp tiny pinpoint tip spark at the leading edge of each line pulse
        if (progress <= 1) {
          const [hx, hy] = samplePointAt(trace, headDist);
          const tip = streakCtx.createRadialGradient(hx, hy, 0, hx, hy, 7);
          tip.addColorStop(0, `rgba(224, 242, 254, ${(0.95 * fadeOut).toFixed(3)})`);
          tip.addColorStop(0.5, `rgba(56, 189, 248, ${(0.55 * fadeOut).toFixed(3)})`);
          tip.addColorStop(1, 'rgba(56, 189, 248, 0)');
          streakCtx.fillStyle = tip;
          streakCtx.beginPath();
          streakCtx.arc(hx, hy, 7, 0, Math.PI * 2);
          streakCtx.fill();
        }
      }

      // Trim strictly to the exact real blue circuit pixels (zero bleed onto wall or people!)
      streakCtx.globalCompositeOperation = 'destination-in';
      streakCtx.drawImage(circuitMask, 0, 0);

      // Tight 2.5px neon halo (subtle line glow only — NO blast!)
      glowCtx.clearRect(0, 0, SCREEN_RECT.w, SCREEN_RECT.h);
      glowCtx.filter = 'blur(2.4px)';
      glowCtx.drawImage(streakCanvas, 0, 0);
      glowCtx.filter = 'none';

      const { dx, dy, dw, dh } = getScreenDestRect();

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      ctx.globalAlpha = 0.72;
      ctx.drawImage(glowCanvas, dx, dy, dw, dh);

      ctx.globalAlpha = 1;
      ctx.drawImage(streakCanvas, dx, dy, dw, dh);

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
          drawFrame(now);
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
    document.addEventListener('visibilitychange', handleVisibilityChange);

    if (!reducedMotion) {
      startLoop();
    }

    return () => {
      destroyed = true;
      stopLoop();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [shouldInit]);

  return (
    <canvas
      ref={canvasRef}
      className={`globe-particles-canvas ${active ? 'is-active' : ''}`}
      aria-hidden="true"
    />
  );
}
