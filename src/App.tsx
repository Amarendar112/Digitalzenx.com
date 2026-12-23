import { useState } from 'react';
import { AiSolutionsSection } from './components/AiSolutionsSection';
import { CapabilitiesSection } from './components/CapabilitiesSection';
import { ChallengesSection } from './components/ChallengesSection';
import { ContactDialog } from './components/ContactDialog';
import { CtaSection } from './components/CtaSection';
import { FaqSection } from './components/FaqSection';
import { Footer } from './components/Footer';
import { GrowthPartnerSection } from './components/GrowthPartnerSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ImpactSection } from './components/ImpactSection';
import { IndustriesSection } from './components/IndustriesSection';
import { PortfolioSection } from './components/PortfolioSection';
import { ProcessSection } from './components/ProcessSection';
import { WhyChooseSection } from './components/WhyChooseSection';

export function App() {
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTopic, setContactTopic] = useState('General Inquiry');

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
        <HeroSection onOpenContact={handleOpenContact} />
        <CapabilitiesSection onOpenContact={handleOpenContact} />
        <ChallengesSection />
        <GrowthPartnerSection onOpenContact={handleOpenContact} />
        <ProcessSection />
        <IndustriesSection onOpenContact={handleOpenContact} />
        <AiSolutionsSection onOpenContact={handleOpenContact} />
        <ImpactSection />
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
    </>
  );
}
export default App;
