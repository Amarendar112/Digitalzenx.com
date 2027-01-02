import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  MessageSquare,
  Mic,
  RotateCcw,
  Send,
  Square,
  X,
} from 'lucide-react';
import {
  generateChatReply,
  getChatEngineMode,
  type ChatActionLink,
  type ChatMessage,
} from '../utils/chatbotEngine';

interface ChatWidgetProps {
  onOpenContact: (topic?: string) => void;
  onNavigateHome?: (hash?: string) => void;
}

const STARTER_PROMPTS = [
  'What services do you offer?',
  'Where is DigitalZenX based?',
  'AI & WhatsApp automation',
  'How do I start a project?',
];

const INITIAL_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! I’m ZenX AI. Ask me anything about DigitalZenX — our Digital Marketing, Software Development, AI Automation services, locations, founder, or how to start a project.',
  source: 'local',
};

function renderInlineFormatting(text: string) {
  // Safe React-node renderer for **bold** and [label](https://...) without dangerouslySetInnerHTML
  const tokenRegex = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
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
          className="zenx-md-link"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return part;
  });
}

function FormattedMessageText({ text }: { text: string }) {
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
    <div className="zenx-md">
      {blocks.map((block, idx) => {
        if (block.type === 'h') {
          return <h4 key={idx}>{renderInlineFormatting(block.items[0])}</h4>;
        }
        if (block.type === 'ul') {
          return (
            <ul key={idx}>
              {block.items.map((item, i) => (
                <li key={i}>{renderInlineFormatting(item)}</li>
              ))}
            </ul>
          );
        }
        if (block.type === 'ol') {
          return (
            <ol key={idx}>
              {block.items.map((item, i) => (
                <li key={i}>{renderInlineFormatting(item)}</li>
              ))}
            </ol>
          );
        }
        return <p key={idx}>{renderInlineFormatting(block.items[0])}</p>;
      })}
    </div>
  );
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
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

export function ChatWidget({ onOpenContact, onNavigateHome }: ChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [hasOpenedOnce, setHasOpenedOnce] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState<string | null>(null);

  const engineMode = getChatEngineMode();
  const speechSupported = getSpeechRecognitionCtor() !== null;
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseInputRef = useRef<string>('');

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
    let focusTimer: number | null = null;
    if (open) {
      setHasOpenedOnce(true);
      focusTimer = window.setTimeout(() => inputRef.current?.focus(), 140);
    } else {
      stopListening();
      setVoiceNotice(null);
    }
    return () => {
      if (focusTimer !== null) {
        window.clearTimeout(focusTimer);
      }
    };
  }, [open]);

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

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isTyping, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        launcherRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isTyping) return;

    stopListening();
    setVoiceNotice(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsTyping(true);

    try {
      const reply = await generateChatReply(trimmed, nextHistory);
      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        text: reply.text,
        links: reply.links,
        source: reply.source,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void sendMessage(input);
    }
  };

  const handleLinkClick = (link: ChatActionLink) => {
    if (link.contactTopic) {
      setOpen(false);
      onOpenContact(link.contactTopic);
      return;
    }
    if (link.href) {
      setOpen(false);
      const target = document.querySelector(link.href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' });
      } else if (onNavigateHome && link.href.startsWith('#')) {
        onNavigateHome(link.href);
      }
    }
  };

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
    baseInputRef.current = input.trim();

    const recognition = new Ctor();
    recognition.lang = 'en-IN';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0].transcript;
      }
      const prefix = baseInputRef.current;
      const combined = prefix ? `${prefix} ${transcript.trim()}` : transcript.trim();
      setInput(combined.slice(0, 600));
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

  const handleReset = () => {
    stopListening();
    setVoiceNotice(null);
    setMessages([INITIAL_MESSAGE]);
    setInput('');
    inputRef.current?.focus();
  };

  const statusLabel = engineMode === 'proxy' ? 'Live AI · Connected' : 'Online · Instant Guide';

  return (
    <div className="zenx-chat-root">
      {open && (
        <section
          className="zenx-chat-panel"
          role="dialog"
          aria-label="DigitalZenX AI Assistant"
          aria-modal="false"
        >
          <header className="zenx-chat-header">
            <div className="zenx-chat-brand">
              <div className="zenx-chat-avatar" aria-hidden="true">
                <img
                  src="/images/digitalzenx-dx-mark.png"
                  alt=""
                  width={26}
                  height={26}
                  className="zenx-chat-avatar-img"
                />
              </div>
              <div>
                <h2 className="zenx-chat-title">ZenX AI Assistant</h2>
                <p className="zenx-chat-status">
                  <span className="zenx-chat-status-dot" aria-hidden="true" />
                  <span>{statusLabel}</span>
                </p>
              </div>
            </div>

            <div className="zenx-chat-head-actions">
              <button
                type="button"
                className="zenx-chat-icon-btn"
                onClick={handleReset}
                aria-label="Reset conversation"
                title="Reset chat"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                className="zenx-chat-icon-btn"
                onClick={() => {
                  setOpen(false);
                  launcherRef.current?.focus();
                }}
                aria-label="Close chat"
                title="Close"
              >
                <X size={17} />
              </button>
            </div>
          </header>

          <div
            ref={scrollRef}
            className="zenx-chat-messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`zenx-msg zenx-msg--${msg.role}`}
              >
                <div className="zenx-msg-bubble">
                  {msg.role === 'assistant' ? (
                    <FormattedMessageText text={msg.text} />
                  ) : (
                    <p>{msg.text}</p>
                  )}
                </div>

                {msg.links && msg.links.length > 0 && (
                  <div className="zenx-msg-links">
                    {msg.links.map((link) => (
                      <button
                        key={link.label}
                        type="button"
                        className="zenx-msg-link-chip"
                        onClick={() => handleLinkClick(link)}
                      >
                        <span>{link.label}</span>
                        {link.contactTopic ? (
                          <ArrowUpRight size={13} aria-hidden="true" />
                        ) : (
                          <ArrowRight size={13} aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="zenx-msg zenx-msg--assistant">
                <div className="zenx-msg-bubble zenx-typing" aria-label="Assistant is typing">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {messages.length === 1 && !isTyping && (
              <div className="zenx-starters" aria-label="Suggested questions">
                <p className="zenx-starters-label">Quick questions</p>
                <div className="zenx-starters-grid">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      className="zenx-starter-btn"
                      onClick={() => void sendMessage(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {(isListening || voiceNotice) && (
            <div
              className={`zenx-voice-bar${isListening ? ' is-listening' : ''}`}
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
                  <span>Listening… speak your question</span>
                </>
              ) : (
                <span>{voiceNotice}</span>
              )}
            </div>
          )}

          <form className="zenx-chat-form" onSubmit={handleSubmit}>
            <label htmlFor="zenx-chat-input" className="visually-hidden">
              Ask DigitalZenX a question
            </label>
            <textarea
              id="zenx-chat-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                if (voiceNotice) setVoiceNotice(null);
              }}
              onKeyDown={handleKeyDown}
              placeholder={isListening ? 'Listening…' : 'Ask or tap mic to speak...'}
              maxLength={600}
            />
            <button
              type="button"
              className={`zenx-chat-mic${isListening ? ' is-recording' : ''}`}
              onClick={toggleVoiceRecording}
              disabled={isTyping}
              aria-pressed={isListening}
              aria-label={isListening ? 'Stop voice recording' : 'Record voice message'}
              title={
                !speechSupported
                  ? 'Voice input requires Edge, Chrome, or Safari'
                  : isListening
                    ? 'Stop recording'
                    : 'Record audio'
              }
            >
              {isListening ? (
                <Square size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
              ) : (
                <Mic size={16} strokeWidth={2.1} aria-hidden="true" />
              )}
            </button>
            <button
              type="submit"
              className="zenx-chat-send"
              disabled={!input.trim() || isTyping}
              aria-label="Send message"
            >
              <Send size={16} strokeWidth={2.1} aria-hidden="true" />
            </button>
          </form>

          <p className="zenx-chat-footnote">
            Powered by DigitalZenX ·{' '}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenContact('Chatbot Consultation');
              }}
            >
              Talk to a human expert
            </button>
          </p>
        </section>
      )}

      <button
        ref={launcherRef}
        type="button"
        className={`zenx-chat-launcher${open ? ' is-open' : ''}${!hasOpenedOnce ? ' is-pulsing' : ''}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label={open ? 'Close DigitalZenX AI Assistant' : 'Open DigitalZenX AI Assistant'}
      >
        {open ? (
          <X size={22} strokeWidth={2.2} aria-hidden="true" />
        ) : (
          <>
            <span className="zenx-launcher-icon" aria-hidden="true">
              <MessageSquare size={18} strokeWidth={2.1} />
            </span>
            <span className="zenx-launcher-label">Ask ZenX AI</span>
          </>
        )}
      </button>
    </div>
  );
}
