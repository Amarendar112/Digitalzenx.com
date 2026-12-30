import { useEffect, useState } from 'react';
import { AboutCompanySection } from './components/AboutCompanySection';
import { AiSearchPage } from './components/AiSearchPage';
import { AiSearchSection } from './components/AiSearchSection';
import { AiSolutionsSection } from './components/AiSolutionsSection';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ChallengesSection } from './components/ChallengesSection';
import { ChatWidget } from './components/ChatWidget';
import { ContactDialog } from './components/ContactDialog';
import { CtaSection } from './components/CtaSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { GrowthPartnerSection } from './components/GrowthPartnerSection';
import { Header } from './components/Header';
import { HeroSlider } from './components/HeroSlider';
import { IndustriesSection } from './components/IndustriesSection';
import { PortfolioSection } from './components/PortfolioSection';
import { ProcessSection } from './components/ProcessSection';
import { WhyChooseSection } from './components/WhyChooseSection';
import {
  resolveServiceTarget,
  scrollToCapabilityCard,
} from './utils/serviceNavigation';

type AppRoute = 'home' | 'ai-search';

function getRouteFromLocation(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path === '/ai-search' ? 'ai-search' : 'home';
}

function getQueryFromLocation(): string {
  return new URLSearchParams(window.location.search).get('q') ?? '';
}

export function App() {
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTopic, setContactTopic] = useState('General Inquiry');
  const [route, setRoute] = useState<AppRoute>(() => getRouteFromLocation());
  const [searchInitialQuery, setSearchInitialQuery] = useState<string>(() =>
    getQueryFromLocation(),
  );

  useEffect(() => {
    const syncRouteAndHash = (behavior: ScrollBehavior) => {
      const nextRoute = getRouteFromLocation();
      setRoute(nextRoute);
      if (nextRoute === 'ai-search') {
        setSearchInitialQuery(getQueryFromLocation());
        return;
      }

      const target = resolveServiceTarget(window.location.hash);
      if (target) {
        window.requestAnimationFrame(() => {
          scrollToCapabilityCard(target.cardId, behavior);
        });
      }
    };

    if (getRouteFromLocation() === 'home' && resolveServiceTarget(window.location.hash)) {
      syncRouteAndHash('auto');
    }

    const onHashOrPop = () => syncRouteAndHash('smooth');
    window.addEventListener('hashchange', onHashOrPop);
    window.addEventListener('popstate', onHashOrPop);
    return () => {
      window.removeEventListener('hashchange', onHashOrPop);
      window.removeEventListener('popstate', onHashOrPop);
    };
  }, []);

  const handleOpenContact = (topic = 'General Inquiry') => {
    setContactTopic(topic);
    setContactOpen(true);
  };

  const navigateToAiSearch = (query = '') => {
    const trimmed = query.trim();
    const nextUrl = trimmed
      ? `/ai-search?q=${encodeURIComponent(trimmed)}`
      : '/ai-search';
    window.history.pushState(null, '', nextUrl);
    setSearchInitialQuery(trimmed);
    setRoute('ai-search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = (hash = '') => {
    const targetUrl = hash && hash.startsWith('#') ? `/${hash}` : '/';
    window.history.pushState(null, '', targetUrl);
    setRoute('home');

    window.requestAnimationFrame(() => {
      if (hash && hash.startsWith('#')) {
        const serviceTarget = resolveServiceTarget(hash);
        if (serviceTarget) {
          scrollToCapabilityCard(serviceTarget.cardId, 'smooth');
          return;
        }
        const el = document.querySelector(hash);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth' });
          return;
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  };

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header
        onOpenContact={handleOpenContact}
        currentRoute={route}
        onNavigateAiSearch={() => navigateToAiSearch()}
        onNavigateHome={navigateHome}
      />

      <main id="main-content" tabIndex={-1}>
        {route === 'ai-search' ? (
          <AiSearchPage
            initialQuery={searchInitialQuery}
            onBackHome={() => navigateHome('#home')}
            onOpenContact={handleOpenContact}
          />
        ) : (
          <>
            <HeroSlider onOpenContact={handleOpenContact} />
            <AiSearchSection
              onOpenFullPage={navigateToAiSearch}
              onOpenContact={handleOpenContact}
            />
            <CapabilitiesSection onOpenContact={handleOpenContact} />
            <ChallengesSection onOpenContact={handleOpenContact} />
            <GrowthPartnerSection onOpenContact={handleOpenContact} />
            <ProcessSection />
            <IndustriesSection onOpenContact={handleOpenContact} />
            <AiSolutionsSection onOpenContact={handleOpenContact} />
            <AboutCompanySection onOpenContact={handleOpenContact} />
            <WhyChooseSection />
            <PortfolioSection onOpenContact={handleOpenContact} />
            <FaqSection onOpenContact={handleOpenContact} />
            <CtaSection onOpenContact={handleOpenContact} />
          </>
        )}
      </main>

      <Footer onOpenContact={handleOpenContact} />

      <ContactDialog
        open={contactOpen}
        topic={contactTopic}
        onClose={() => setContactOpen(false)}
      />

      <ChatWidget onOpenContact={handleOpenContact} />
    </>
  );
}
export default App;
