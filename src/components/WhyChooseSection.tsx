import { BRAND_CONFIG, WHY_CHOOSE_ITEMS } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

export function WhyChooseSection() {
  return (
    <section id="why-digitalzenx" className="section section-why-black" aria-labelledby="why-heading">
      <div className="container">
        <div className="why-layout why-layout--centered">
          <div className="why-founder-col">
            <MotionReveal>
              <div className="founder-card founder-card--centered">
                <h2 id="why-heading" className="visually-hidden">
                  Why DigitalZenX — Meet Our Founder
                </h2>
                <div className="founder-media">
                  <img
                    src="/images/founder-yelender.jpg"
                    alt={`${BRAND_CONFIG.founder}, Founder of ${BRAND_CONFIG.name}`}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <div className="founder-meta">
                  <div className="founder-netflix-heading">
                    <span className="founder-netflix-top">MEET OUR</span>
                    <span className="founder-netflix-main">FOUNDER</span>
                    <span className="founder-netflix-bar" aria-hidden="true" />
                  </div>
                  <p className="founder-name">{BRAND_CONFIG.founder}</p>
                  <p className="founder-bio">
                    Yelender Jalthari founded DigitalZenX to help businesses build a powerful
                    digital presence through innovative solutions. With expertise in SEO, GEO,
                    AI-driven marketing, content strategy, social media, Google Ads, and Meta Ads,
                    he leads DigitalZenX with a focus on emerging digital trends, innovative
                    strategies, and measurable business growth.
                  </p>
                  <ul className="founder-expertise" aria-label="Founder areas of expertise">
                    <li>SEO</li>
                    <li>GEO</li>
                    <li>AI Marketing</li>
                    <li>Content Strategy</li>
                    <li>Social Media</li>
                    <li>Google Ads</li>
                    <li>Meta Ads</li>
                  </ul>
                </div>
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
