import { IMPACT_METRICS } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

export function ImpactSection() {
  return (
    <section id="impact" className="section section-light">
      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">Our Impact</p>
              <h2 className="section-title">
                Building Digital Experiences. Creating Business Impact.
              </h2>
            </div>
            <p className="section-lead">
              We report only verified company figures. These metric slots are wired in configuration
              so verified delivery counts can be published accurately as audits are finalized.
            </p>
          </div>
        </MotionReveal>

        <MotionReveal delay={80}>
          <div className="impact-grid">
            {IMPACT_METRICS.map((metric) => (
              <div key={metric.id} className="impact-cell">
                <div className="impact-value" aria-label={`${metric.label}: pending verification`}>
                  {metric.value}
                </div>
                <div className="impact-label">{metric.label}</div>
                <div className="impact-note">{metric.note}</div>
              </div>
            ))}
          </div>
          <p className="impact-disclaimer">
            Placeholder metrics — editable in <code>src/data/siteData.ts</code> once verified
            company statistics are ready for publication.
          </p>
        </MotionReveal>
      </div>
    </section>
  );
}
