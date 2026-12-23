import { DELIVERY_STAGES } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

export function ProcessSection() {
  return (
    <section id="process" className="section section-light">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">How We Deliver</p>
              <h2 className="section-title">Structured Execution From Strategy to Scale.</h2>
            </div>
            <p className="section-lead">
              A clear, four-stage delivery framework keeps business goals, technical decisions, and
              marketing execution tightly aligned at every milestone.
            </p>
          </div>
        </MotionReveal>

        <ol className="process-grid">
          {DELIVERY_STAGES.map((stage, idx) => (
            <li key={stage.number} className="process-step">
              <span className="process-node" aria-hidden="true">
                {stage.number}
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
