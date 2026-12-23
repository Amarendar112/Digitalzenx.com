import { BRAND_CONFIG, WHY_CHOOSE_ITEMS } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

export function WhyChooseSection() {
  return (
    <section id="why-digitalzenx" className="section section-light-subtle">
      <div className="container">
        <div className="why-layout">
          <div className="why-sticky">
            <MotionReveal>
              <p className="eyebrow">Why DigitalZenX</p>
              <h2 className="section-title">
                More Than an Agency. Your Technology Growth Partner.
              </h2>
              <p className="section-lead">
                Businesses rarely fail from a shortage of tools—they stall when marketing,
                software, and operations pull in different directions. DigitalZenX unites all three
                under one accountable standard.
              </p>

              <div className="founder-card">
                <p className="founder-eyebrow">Leadership</p>
                <p className="founder-name">{BRAND_CONFIG.founder}</p>
                <p className="founder-role">
                  Founder · {BRAND_CONFIG.founderExperience}
                </p>
              </div>
            </MotionReveal>
          </div>

          <div className="why-grid">
            {WHY_CHOOSE_ITEMS.map((item, idx) => (
              <MotionReveal key={item.number} delay={(idx % 2) * 70}>
                <article className="why-card">
                  <span className="num-index why-card-num">{item.number}</span>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </article>
              </MotionReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
