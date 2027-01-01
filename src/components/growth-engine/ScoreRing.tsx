interface ScoreRingProps {
  label: string;
  score: number | null | undefined;
  sublabel?: string;
  size?: number;
}

function getScoreTone(score: number | null | undefined): string {
  if (score === null || score === undefined) return 'is-na';
  if (score >= 80) return 'is-good';
  if (score >= 55) return 'is-warn';
  return 'is-poor';
}

export function ScoreRing({ label, score, sublabel, size = 96 }: ScoreRingProps) {
  const valid = typeof score === 'number' && Number.isFinite(score);
  const clamped = valid ? Math.max(0, Math.min(100, Math.round(score))) : 0;
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = valid ? circumference * (1 - clamped / 100) : circumference;
  const tone = getScoreTone(score);

  return (
    <div className={`ge-score-ring ${tone}`}>
      <div className="ge-score-svg-wrap" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
          <circle
            className="ge-ring-track"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={stroke}
          />
          <circle
            className="ge-ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <span className="ge-score-number">{valid ? clamped : 'N/A'}</span>
      </div>
      <span className="ge-score-label">{label}</span>
      {sublabel && <span className="ge-score-sub">{sublabel}</span>}
    </div>
  );
}
