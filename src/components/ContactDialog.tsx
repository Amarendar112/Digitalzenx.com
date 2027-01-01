import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Mail, X } from 'lucide-react';
import { BRAND_CONFIG } from '../data/siteData';

const DEFAULT_API_BASE = 'https://digitalzenx-chat-proxy.jaalthariamarendar.workers.dev';
const API_BASE = ((import.meta.env.VITE_CHAT_API_URL ?? '').trim() || DEFAULT_API_BASE).replace(
  /\/+$/,
  '',
);

interface ContactDialogProps {
  open: boolean;
  topic: string;
  onClose: () => void;
}

export function ContactDialog({ open, topic, onClose }: ContactDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmationText, setConfirmationText] = useState('');
  const [selectedService, setSelectedService] = useState('Digital Marketing');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // spam honeypot

  const targetEmail = BRAND_CONFIG.contact.email;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setSubmitted(false);
      setSubmitError(null);
      setConfirmationText('');
      if (topic) {
        if (/ai|agent|whatsapp|bot|automation|workflow/i.test(topic)) {
          setSelectedService('AI & Automation');
        } else if (/software|web|saas|crm|ui\/ux/i.test(topic)) {
          setSelectedService('Software Development');
        } else {
          setSelectedService('Digital Marketing');
        }
      }
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, topic]);

  const mailtoHref = `mailto:${targetEmail}?subject=${encodeURIComponent(
    `New Inquiry — ${selectedService}${name ? ` (${name})` : ''}`,
  )}&body=${encodeURIComponent(
    `Name: ${name}\nEmail: ${email}\nCompany: ${company || '-'}\nService: ${selectedService}\nTopic: ${topic || '-'}\n\nProject Goals:\n${message}`,
  )}`;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch(`${API_BASE}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          company: company.trim(),
          service: selectedService,
          topic: topic.trim(),
          message: message.trim(),
          website,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        delivered?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setSubmitError(
          data.error || `Unable to send your inquiry right now. Please email ${targetEmail} directly.`,
        );
        return;
      }

      setDelivered(Boolean(data.delivered));
      setConfirmationText(
        data.message || `Your inquiry has been sent to ${targetEmail}. Our team will respond shortly.`,
      );
      setSubmitted(true);
    } catch {
      setSubmitError(
        `Network error while sending your inquiry. Please email ${targetEmail} directly.`,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setSubmitError(null);
    setConfirmationText('');
    setName('');
    setEmail('');
    setCompany('');
    setMessage('');
    setWebsite('');
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      className="contact-dialog"
      aria-labelledby="contact-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-header">
        <div>
          <h2 id="contact-dialog-title">Start a Conversation</h2>
          <p>{topic ? `Topic: ${topic}` : 'Tell us about your growth, software, or AI goals.'}</p>
        </div>
        <button
          type="button"
          className="dialog-close"
          aria-label="Close inquiry dialog"
          onClick={onClose}
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {submitted ? (
        <div className="dialog-success">
          <div className="dialog-success-icon" aria-hidden="true">
            <CheckCircle2 size={26} />
          </div>
          <h3>{delivered ? 'Inquiry Sent' : 'Inquiry Saved'}</h3>
          <p>
            Thank you{name ? `, ${name}` : ''}. {confirmationText}
          </p>
          {!delivered && (
            <a href={mailtoHref} className="btn btn-outline-dark">
              <Mail size={16} aria-hidden="true" />
              <span>Also Send via Email App</span>
            </a>
          )}
          <button type="button" className="btn btn-primary" onClick={resetAndClose}>
            Return to Homepage
          </button>
        </div>
      ) : (
        <form className="dialog-form" onSubmit={handleSubmit}>
          <div className="form-honeypot" aria-hidden="true">
            <label htmlFor="contact-website">Leave blank</label>
            <input
              id="contact-website"
              name="website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="contact-name">Full Name</label>
              <input
                id="contact-name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-email">Work Email</label>
              <input
                id="contact-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="contact-company">Company / Organization</label>
              <input
                id="contact-company"
                name="company"
                type="text"
                autoComplete="organization"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
              />
            </div>

            <div className="form-field">
              <label htmlFor="contact-service">Primary Focus</label>
              <select
                id="contact-service"
                name="service"
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
              >
                <option value="Digital Marketing">Digital Marketing</option>
                <option value="SEO & GEO">SEO &amp; GEO</option>
                <option value="Software Development">Software Development</option>
                <option value="Website Development">Website Development</option>
                <option value="AI & Automation">AI &amp; Automation</option>
                <option value="CRM Development">CRM Development</option>
              </select>
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="contact-message">Project Goals</label>
            <textarea
              id="contact-message"
              name="message"
              rows={4}
              required
              minLength={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Briefly describe your goals, challenges, and timeline."
            />
          </div>

          {submitError && (
            <div className="form-error" role="alert">
              <AlertTriangle size={16} aria-hidden="true" />
              <div>
                <span>{submitError}</span>{' '}
                <a href={mailtoHref} className="form-direct-link">
                  Open email app
                </a>
              </div>
            </div>
          )}

          <p className="form-note">
            <Mail size={14} aria-hidden="true" />
            <span>
              Inquiries are delivered directly to{' '}
              <a href={`mailto:${targetEmail}`} className="form-direct-link">
                {targetEmail}
              </a>
              .
            </span>
          </p>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <span>{submitting ? 'Sending Inquiry…' : 'Submit Inquiry'}</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </form>
      )}
    </dialog>
  );
}
