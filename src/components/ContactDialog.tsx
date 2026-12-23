import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';

interface ContactDialogProps {
  open: boolean;
  topic: string;
  onClose: () => void;
}

export function ContactDialog({ open, topic, onClose }: ContactDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const [selectedService, setSelectedService] = useState('Digital Marketing');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setSubmitted(false);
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

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setName('');
    setEmail('');
    setCompany('');
    setMessage('');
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
          <h3>Inquiry Preview Captured</h3>
          <p>
            Thank you{name ? `, ${name}` : ''}. Your {selectedService.toLowerCase()} inquiry is
            ready. Connect this form handler to your preferred email API or CRM webhook before
            production launch.
          </p>
          <button type="button" className="btn btn-primary" onClick={resetAndClose}>
            Return to Homepage
          </button>
        </div>
      ) : (
        <form className="dialog-form" onSubmit={handleSubmit}>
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
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Briefly describe your goals, challenges, and timeline."
            />
          </div>

          <p className="form-note">
            Note: Frontend demo confirmation only — wire to your live email or CRM endpoint before
            going live.
          </p>

          <button type="submit" className="btn btn-primary">
            <span>Submit Inquiry</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </form>
      )}
    </dialog>
  );
}
