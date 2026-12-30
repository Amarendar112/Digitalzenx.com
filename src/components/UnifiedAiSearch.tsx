import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  Globe,
  History,
  Mic,
  Search,
  Sparkles,
  Square,
  Trash2,
} from 'lucide-react';
import {
  AiSearchError,
  appendSearchHistory,
  clearSearchHistory,
  loadSearchHistory,
  runAiSearch,
  type AiSearchResult,
  type SearchHistoryItem,
  type SearchHistoryMessage,
} from '../utils/aiSearchClient';

interface UnifiedAiSearchProps {
  variant: 'section' | 'page';
  initialQuery?: string;
  onOpenFullPage?: (query?: string) => void;
  onOpenContact?: (topic?: string) => void;
}

const EXAMPLE_QUERIES = [
  'Find the best gynecologists in Hyderabad',
  'Explain artificial intelligence simply',
  'Top software companies in India',
  'Latest technology trends in 2026',
  'Compare Shopify vs WooCommerce',
];

function renderInline(text: string) {
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  return text.split(tokenRegex).map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>;
    }
    const linkMatch = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(part);
    if (linkMatch) {
      return (
        <a
          key={idx}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="ais-inline-link"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

function SearchAnswerMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const blocks: { type: 'p' | 'h' | 'ul' | 'ol'; items: string[] }[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || /^-{3,}$/.test(line)) continue;

    if (/^#{1,4}\s+/.test(line)) {
      blocks.push({ type: 'h', items: [line.replace(/^#{1,4}\s+/, '')] });
    } else if (/^([•*-])\s+/.test(line)) {
      const content = line.replace(/^([•*-])\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'ul') prev.items.push(content);
      else blocks.push({ type: 'ul', items: [content] });
    } else if (/^\d+\.\s+/.test(line)) {
      const content = line.replace(/^\d+\.\s+/, '');
      const prev = blocks[blocks.length - 1];
      if (prev && prev.type === 'ol') prev.items.push(content);
      else blocks.push({ type: 'ol', items: [content] });
    } else {
      blocks.push({ type: 'p', items: [line] });
    }
  }

  return (
    <div className="ais-markdown">
      {blocks.map((block, idx) => {
        if (block.type === 'h') {
          return <h4 key={idx}>{renderInline(block.items[0])}</h4>;
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx}>
              {block.items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx}>
              {block.items.map((item, i) => (
                <li key={i}>{renderInline(item)}</li>
              ))}
            </ol>
          );
        }
        return <p key={idx}>{renderInline(block.items[0])}</p>;
      })}
    </div>
  );
}

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function UnifiedAiSearch({
  variant,
  initialQuery = '',
  onOpenFullPage,
  onOpenContact,
}: UnifiedAiSearchProps) {
  const [query, setQuery] = useState(initialQuery);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiSearchResult | null>(null);
  const [thread, setThread] = useState<SearchHistoryMessage[]>([]);
  const [history, setHistory] = useState<SearchHistoryItem[]>(() => loadSearchHistory());
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const speechSupported = getSpeechRecognitionCtor() !== null;
  const inputRef = useRef<HTMLInputElement>(null);
  const autoRanRef = useRef(false);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseQueryRef = useRef('');

  const stopListening = () => {
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // ignore if already stopped
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
  };

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const toggleVoiceRecording = () => {
    if (isListening) {
      stopListening();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNotice('Voice input requires Microsoft Edge, Chrome, or Safari.');
      return;
    }

    setVoiceNotice(null);
    baseQueryRef.current = query.trim();

    const recognition = new Ctor();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      const prefix = baseQueryRef.current;
      const combined = prefix ? `${prefix} ${transcript.trim()}` : transcript.trim();
      setQuery(combined.slice(0, 400));
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        setVoiceNotice('Microphone access blocked — allow mic permission in your browser.');
      } else if (event.error === 'no-speech') {
        setVoiceNotice('No speech detected. Tap the mic and try again.');
      } else if (event.error !== 'aborted') {
        setVoiceNotice('Voice capture interrupted. Please try again.');
      }
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
      inputRef.current?.focus();
    };

    try {
      recognitionRef.current = recognition;
      setIsListening(true);
      recognition.start();
    } catch {
      setIsListening(false);
      recognitionRef.current = null;
      setVoiceNotice('Could not start microphone. Please try again.');
    }
  };

  const executeSearch = async (rawQuery: string, isFollowUp = false) => {
    const cleaned = rawQuery.trim();
    if (!cleaned || loading) return;

    stopListening();
    setVoiceNotice(null);
    setQuery(cleaned);
    setLoading(true);
    setError(null);

    const contextHistory = isFollowUp ? thread : [];

    try {
      const response = await runAiSearch(cleaned, contextHistory);
      setResult(response);
      setHistory(appendSearchHistory(response));

      setThread(
        [
          ...contextHistory,
          { role: 'user' as const, text: cleaned },
          { role: 'assistant' as const, text: response.answer.slice(0, 500) },
        ].slice(-6),
      );
    } catch (err) {
      if (err instanceof AiSearchError) {
        setError(err.message);
      } else {
        setError('Something went wrong while searching. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialQuery && initialQuery.trim().length >= 2 && !autoRanRef.current) {
      autoRanRef.current = true;
      void executeSearch(initialQuery, false);
    }
  }, [initialQuery]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void executeSearch(query, false);
  };

  const handleClearHistory = () => {
    clearSearchHistory();
    setHistory([]);
  };

  return (
    <div className={`ais-shell ais-shell--${variant}`}>
      {/* Search Bar */}
      <form
        className="ais-search-form"
        onSubmit={handleSubmit}
        role="search"
        aria-label="DigitalZenX AI Search"
      >
        <span className="ais-search-icon" aria-hidden="true">
          <Search size={19} strokeWidth={2} />
        </span>
        <input
          ref={inputRef}
          type="search"
          className="ais-search-input"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            if (voiceNotice) setVoiceNotice(null);
          }}
          placeholder={
            isListening
              ? 'Listening… speak your search'
              : 'Search anything — or tap the mic to speak...'
          }
          maxLength={400}
          aria-label="Enter any search query"
        />
        <button
          type="button"
          className={`ais-mic-btn${isListening ? ' is-recording' : ''}`}
          onClick={toggleVoiceRecording}
          disabled={loading}
          aria-pressed={isListening}
          aria-label={isListening ? 'Stop voice recording' : 'Record audio search'}
          title={
            !speechSupported
              ? 'Voice input requires Edge, Chrome, or Safari'
              : isListening
                ? 'Stop recording'
                : 'Record audio'
          }
        >
          {isListening ? (
            <Square size={15} fill="currentColor" strokeWidth={0} aria-hidden="true" />
          ) : (
            <Mic size={17} strokeWidth={2.1} aria-hidden="true" />
          )}
        </button>
        <button
          type="submit"
          className="ais-search-submit"
          disabled={loading || query.trim().length < 2}
        >
          <Sparkles size={15} strokeWidth={2.1} aria-hidden="true" />
          <span>{loading ? 'Searching…' : 'AI Search'}</span>
        </button>
      </form>

      {(isListening || voiceNotice) && (
        <div
          className={`ais-voice-bar${isListening ? ' is-listening' : ''}`}
          role="status"
          aria-live="polite"
        >
          {isListening ? (
            <>
              <span className="zenx-voice-waves" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
              <span>Listening… speak your search query</span>
            </>
          ) : (
            <span>{voiceNotice}</span>
          )}
        </div>
      )}

      {/* Example chips + optional full-page switch */}
      <div className="ais-meta-bar">
        <div className="ais-chips" aria-label="Example searches">
          {EXAMPLE_QUERIES.map((example) => (
            <button
              key={example}
              type="button"
              className="ais-chip"
              disabled={loading}
              onClick={() => void executeSearch(example, false)}
            >
              {example}
            </button>
          ))}
        </div>

        {variant === 'section' && onOpenFullPage && (
          <button
            type="button"
            className="ais-fullpage-btn"
            onClick={() => onOpenFullPage(result?.query || query)}
          >
            <span>Open Full Page</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Error State */}
      {error && (
        <div className="ais-error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div>
            <strong>Search could not complete</strong>
            <p>{error}</p>
          </div>
        </div>
      )}

      {/* Animated Loading State */}
      {loading && (
        <div className="ais-loading-card" aria-live="polite" aria-busy="true">
          <div className="ais-loading-head">
            <span className="ais-spinner" aria-hidden="true" />
            <span>Searching and synthesizing results…</span>
          </div>
          <div className="ais-skeleton ais-skeleton--lg" />
          <div className="ais-skeleton" />
          <div className="ais-skeleton ais-skeleton--sm" />
        </div>
      )}

      {/* Main Results Grid */}
      {(result || history.length > 0) && !loading && (
        <div className={`ais-content-grid${history.length === 0 ? ' is-single' : ''}`}>
          {/* Primary AI Answer & Grounded Sources */}
          <div className="ais-main-col">
            {result ? (
              <article className="ais-result-card" aria-live="polite">
                <header className="ais-result-header">
                  <div className="ais-result-badges">
                    <span
                      className={`ais-grounding-badge${result.grounded ? ' is-grounded' : ' is-ai'}`}
                    >
                      {result.grounded ? (
                        <CheckCircle2 size={13} aria-hidden="true" />
                      ) : (
                        <Sparkles size={13} aria-hidden="true" />
                      )}
                      <span>
                        {result.grounded
                          ? result.sources.length > 0
                            ? `Verified with ${result.sources.length} web source${result.sources.length === 1 ? '' : 's'}`
                            : 'Verified with web sources'
                          : 'AI-generated answer'}
                      </span>
                    </span>
                  </div>

                  <h3 className="ais-result-query">{result.query}</h3>
                </header>

                <div className="ais-result-body">
                  <SearchAnswerMarkdown text={result.answer} />
                </div>

                {/* Executed Web Search Queries */}
                {result.webSearchQueries.length > 0 && (
                  <div className="ais-queries-row">
                    <span className="ais-sub-label">
                      <Globe size={13} aria-hidden="true" />
                      Web searches used
                    </span>
                    <div className="ais-query-pills">
                      {result.webSearchQueries.map((q) => (
                        <button
                          key={q}
                          type="button"
                          className="ais-query-pill"
                          onClick={() => void executeSearch(q, false)}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Clickable Verified Sources */}
                {result.sources.length > 0 && (
                  <div className="ais-sources-block">
                    <span className="ais-sub-label">
                      Verified Source References ({result.sources.length})
                    </span>
                    <div className="ais-sources-grid">
                      {result.sources.map((src, idx) => (
                        <a
                          key={src.uri}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ais-source-card"
                        >
                          <span className="ais-source-index">{idx + 1}</span>
                          <div className="ais-source-meta">
                            <span className="ais-source-title">{src.title}</span>
                            <span className="ais-source-domain">{src.domain}</span>
                          </div>
                          <ExternalLink size={14} className="ais-source-ext" aria-hidden="true" />
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Follow-up Questions */}
                {result.followUps.length > 0 && (
                  <div className="ais-followups-block">
                    <span className="ais-sub-label">Follow-up Questions</span>
                    <div className="ais-followups-list">
                      {result.followUps.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          className="ais-followup-btn"
                          onClick={() => void executeSearch(fq, true)}
                        >
                          <span>{fq}</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <footer className="ais-result-footer">
                  <span className="ais-disclaimer">
                    Verify business hours, addresses, pricing, and ratings directly with providers.
                  </span>
                  {onOpenContact && (
                    <button
                      type="button"
                      className="ais-contact-link"
                      onClick={() => onOpenContact(`AI Search Follow-up: ${result.query}`)}
                    >
                      <span>Need help from DigitalZenX?</span>
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </footer>
              </article>
            ) : (
              <div className="ais-empty-prompt">
                <Sparkles size={22} aria-hidden="true" />
                <p>
                  Enter any question above or pick an example to search with{' '}
                  <strong>DigitalZenX AI Search</strong>.
                </p>
              </div>
            )}
          </div>

          {/* Shared Search History Sidebar */}
          {history.length > 0 && (
            <aside className="ais-history-card" aria-label="Recent AI searches">
              <div className="ais-history-head">
                <span className="ais-history-title">
                  <History size={15} aria-hidden="true" />
                  Recent Searches
                </span>
                <button
                  type="button"
                  className="ais-history-clear"
                  onClick={handleClearHistory}
                  title="Clear search history"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span>Clear</span>
                </button>
              </div>

              <ul className="ais-history-list">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className="ais-history-item"
                      onClick={() => void executeSearch(item.query, false)}
                    >
                      <Clock size={13} className="ais-history-clock" aria-hidden="true" />
                      <div className="ais-history-text">
                        <span className="ais-history-query">{item.query}</span>
                        <span className="ais-history-meta">
                          {item.grounded
                            ? `${item.sourceCount} web source${item.sourceCount === 1 ? '' : 's'}`
                            : 'AI answer'}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
