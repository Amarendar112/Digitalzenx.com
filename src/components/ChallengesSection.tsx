import {
  ArrowRight,
  Globe,
  Layers,
  Search,
  Target,
  TrendingDown,
  Workflow,
} from 'lucide-react';
import { BUSINESS_CHALLENGES, type ChallengeItem } from '../data/siteData';
import { MotionReveal } from './MotionReveal';

const ICON_MAP: Record<ChallengeItem['iconKey'], typeof Search> = {
  search: Search,
  target: Target,
  workflow: Workflow,
  layers: Layers,
  globe: Globe,
  trending: TrendingDown,
};

export function ChallengesSection() {
  return (
    <section id="challenges" className="section section-dark">
      <div className="challenges-bg" aria-hidden="true">
        <img
          src="/images/challenges-bg.jpg"
          alt=""
          className="challenges-bg-img"
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      </div>
      <div className="challenges-scrim" aria-hidden="true" />

      <div className="container">
        <MotionReveal>
          <div className="section-header section-header--split">
            <div>
              <p className="eyebrow">Business Challenges</p>
              <h2 className="section-title">What&apos;s Holding Your Business Back?</h2>
            </div>
            <p className="section-lead">
              Most growth bottlenecks stem from disconnected marketing, slow digital experiences,
              and manual operations. We address the underlying constraint directly.
            </p>
          </div>
        </MotionReveal>

        <div className="challenges-grid">
          {BUSINESS_CHALLENGES.map((item, idx) => {
            const Icon = ICON_MAP[item.iconKey];
            return (
              <MotionReveal key={item.id} delay={(idx % 3) * 70}>
                <article className="challenge-card">
                  <div className="challenge-top">
                    <span className="challenge-icon" aria-hidden="true">
                      <Icon size={19} strokeWidth={1.75} />
                    </span>
                    <span className="num-index challenge-index">{item.index}</span>
                  </div>

                  <h3>{item.title}</h3>
                  <p>{item.description}</p>

                  <div className="challenge-footer">
                    <span className="challenge-pill">{item.solutionCategory}</span>
                    <a
                      href={item.targetHref}
                      className="text-link text-link--light"
                      aria-label={`Explore ${item.solutionCategory} for ${item.title}`}
                    >
                      <span>Solution</span>
                      <ArrowRight aria-hidden="true" />
                    </a>
                  </div>
                </article>
              </MotionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
