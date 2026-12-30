import { ArrowLeft } from 'lucide-react';
import { UnifiedAiSearch } from './UnifiedAiSearch';

interface AiSearchPageProps {
  initialQuery?: string;
  onBackHome: () => void;
  onOpenContact: (topic?: string) => void;
}

export function AiSearchPage({ initialQuery = '', onBackHome, onOpenContact }: AiSearchPageProps) {
  return (
    <section className="ais-page" aria-labelledby="ai-search-page-heading">
      <div className="ais-section-ambient" aria-hidden="true" />
      <div className="container ais-section-inner">
        <button type="button" className="ais-back-link" onClick={onBackHome}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Homepage</span>
        </button>

        <header className="ais-page-header">
          <h1 id="ai-search-page-heading" className="ais-page-title">
            DigitalZenX AI Search
          </h1>
          <p className="ais-page-lead">
            Powerful search for digital marketing, software and AI automations.
          </p>
        </header>

        <UnifiedAiSearch
          variant="page"
          initialQuery={initialQuery}
          onOpenContact={onOpenContact}
        />
      </div>
    </section>
  );
}
