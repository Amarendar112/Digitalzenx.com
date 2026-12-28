import { useEffect, useState } from 'react';
import { AboutCompanySection } from './components/AboutCompanySection';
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

export function App() {
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTopic, setContactTopic] = useState('General Inquiry');

  useEffect(() => {
    const syncFromHash = (behavior: ScrollBehavior) => {
      const target = resolveServiceTarget(window.location.hash);
      if (target) {
        window.requestAnimationFrame(() => {
          scrollToCapabilityCard(target.cardId, behavior);
        });
      }
    };

    if (resolveServiceTarget(window.location.hash)) {
      syncFromHash('auto');
    }

    const onHashOrPop = () => syncFromHash('smooth');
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

  return (
    <>
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <Header onOpenContact={handleOpenContact} />

      <main id="main-content" tabIndex={-1}>
        <HeroSlider onOpenContact={handleOpenContact} />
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
