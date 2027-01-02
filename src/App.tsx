import { useEffect, useState } from 'react';
import { Cookie } from 'lucide-react';
import { AboutCompanySection } from './components/AboutCompanySection';
import { AiSearchPage } from './components/AiSearchPage';
import { AiSearchSection } from './components/AiSearchSection';
import { AiSolutionsSection } from './components/AiSolutionsSection';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ChallengesSection } from './components/ChallengesSection';
import { ChatWidget } from './components/ChatWidget';
import { ContactDialog } from './components/ContactDialog';
import { CrmPage } from './components/CrmPage';
import { CtaSection } from './components/CtaSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { GrowthPartnerSection } from './components/GrowthPartnerSection';
import { Header } from './components/Header';
import { HeroSlider } from './components/HeroSlider';
import { IndustriesSection } from './components/IndustriesSection';
import { LegalPage, type LegalDocType } from './components/LegalPage';
import { PortfolioSection } from './components/PortfolioSection';
import { ProcessSection } from './components/ProcessSection';
import { WhyChooseSection } from './components/WhyChooseSection';
import {
  resolveServiceTarget,
  scrollToCapabilityCard,
} from './utils/serviceNavigation';

type AppRoute = 'home' | 'ai-search' | 'crm' | LegalDocType;

function getRouteFromLocation(): AppRoute {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path === '/crm') return 'crm';
  if (path === '/ai-search') return 'ai-search';
  if (path === '/privacy-policy') return 'privacy-policy';
  if (path === '/terms' || path === '/terms-and-conditions') return 'terms';
  if (path === '/cookie-policy' || path === '/cookies') return 'cookie-policy';
  return 'home';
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

      const hash = window.location.hash;
      const target = resolveServiceTarget(hash);
      if (target) {
        window.requestAnimationFrame(() => {
          scrollToCapabilityCard(target.cardId, behavior);
        });
      } else if (hash && hash.startsWith('#')) {
        window.requestAnimationFrame(() => {
          document.querySelector(hash)?.scrollIntoView({ behavior });
        });
      }
    };

    if (getRouteFromLocation() === 'home' && window.location.hash) {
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

  const navigateToLegal = (doc: LegalDocType) => {
    window.history.pushState(null, '', `/${doc}`);
    setRoute(doc);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateHome = (hash = '') => {
    const targetUrl = hash && hash.startsWith('#') ? `/${hash}` : '/';
    window.history.pushState(null, '', targetUrl);
    setRoute('home');

    // Double rAF guarantees the home view DOM has committed before querying section anchors
    window.requestAnimationFrame(() => {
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
    });
  };

  if (route === 'crm') {
    return <CrmPage onBackHome={() => navigateHome('#home')} />;
  }

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header
        onOpenContact={handleOpenContact}
        currentRoute={route === 'ai-search' ? 'ai-search' : 'home'}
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
        ) : route === 'privacy-policy' || route === 'terms' || route === 'cookie-policy' ? (
          <LegalPage
            doc={route}
            onBackHome={() => navigateHome('#home')}
            onSwitchDoc={navigateToLegal}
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

      <Footer
        onOpenContact={handleOpenContact}
        onNavigateHome={navigateHome}
        onNavigateLegal={navigateToLegal}
      />

      <ContactDialog
        open={contactOpen}
        topic={contactTopic}
        onClose={() => setContactOpen(false)}
      />

      <button
        type="button"
        className="floating-cookie-btn"
        aria-label="Open Cookie Policy"
        title="Cookie Policy"
        onClick={() => navigateToLegal('cookie-policy')}
      >
        <Cookie size={19} strokeWidth={1.9} aria-hidden="true" />
      </button>

      <ChatWidget onOpenContact={handleOpenContact} onNavigateHome={navigateHome} />
    </>
  );
}
export default App;
