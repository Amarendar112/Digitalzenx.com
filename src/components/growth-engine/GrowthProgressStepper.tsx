import { CheckCircle2, Loader2 } from 'lucide-react';
import type { JobStatus } from '../../types/growthEngine';

const STAGES: { status: JobStatus; label: string }[] = [
  { status: 'Submitted', label: 'Submitted' },
  { status: 'Inspecting Homepage', label: 'Inspecting Homepage' },
  { status: 'Running SEO Analysis', label: 'SEO Analysis' },
  { status: 'Running Performance Tests', label: 'Performance Tests' },
  { status: 'Running Security Assessment', label: 'Security Assessment' },
  { status: 'Generating Recommendations', label: 'Recommendations' },
  { status: 'Building Redesign', label: 'Building Redesign' },
  { status: 'Generating 60-Day Plan', label: '60-Day Plan' },
];

interface GrowthProgressStepperProps {
  status: JobStatus;
  progressPct: number;
  message?: string;
  url: string;
}

export function GrowthProgressStepper({
  status,
  progressPct,
  message,
  url,
}: GrowthProgressStepperProps) {
  const activeIdx = STAGES.findIndex((s) => s.status === status);

  return (
    <div className="ge-progress-card" role="status" aria-live="polite">
      <div className="ge-progress-top">
        <div>
          <span className="ge-progress-kicker">Analyzing Homepage Only</span>
          <h2 className="ge-progress-title">{url}</h2>
          <p className="ge-progress-msg">{message || status}</p>
        </div>
        <div className="ge-progress-pct">{Math.min(99, Math.max(5, progressPct))}%</div>
      </div>

      <div className="ge-progress-bar">
        <div
          className="ge-progress-fill"
          style={{ width: `${Math.min(100, Math.max(5, progressPct))}%` }}
        />
      </div>

      <ol className="ge-stepper">
        {STAGES.map((stage, idx) => {
          const isDone = activeIdx > idx;
          const isCurrent = activeIdx === idx;
          return (
            <li
              key={stage.status}
              className={`ge-step${isDone ? ' is-done' : ''}${isCurrent ? ' is-current' : ''}`}
            >
              <span className="ge-step-icon" aria-hidden="true">
                {isDone ? (
                  <CheckCircle2 size={14} />
                ) : isCurrent ? (
                  <Loader2 size={14} className="ge-spin" />
                ) : (
                  <span className="ge-step-dot" />
                )}
              </span>
              <span className="ge-step-label">{stage.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
