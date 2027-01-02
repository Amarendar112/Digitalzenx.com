import { type MouseEvent } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BRAND_CONFIG } from '../data/siteData';
import { BrandLogo } from './BrandLogo';
import type { LegalDocType } from './LegalPage';

interface FooterProps {
  onOpenContact: (topic?: string) => void;
  onNavigateHome?: (hash?: string) => void;
  onNavigateLegal?: (doc: LegalDocType) => void;
}

export function Footer({ onOpenContact, onNavigateHome, onNavigateLegal }: FooterProps) {
  const year = new Date().getFullYear();

  const handleHashLink = (event: MouseEvent<HTMLAnchorElement>, hash: string) => {
    if (onNavigateHome) {
      event.preventDefault();
      onNavigateHome(hash);
    }
  };

  const handleLegalLink = (event: MouseEvent<HTMLAnchorElement>, doc: LegalDocType) => {
    if (onNavigateLegal) {
      event.preventDefault();
      onNavigateLegal(doc);
    }
  };

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col footer-col--brand">
            <a href="#home" aria-label="DigitalZenX Home" onClick={(e) => handleHashLink(e, '#home')}>
              <BrandLogo />
            </a>
            <p className="footer-brand-desc">{BRAND_CONFIG.description}</p>
            <p className="footer-tagline">{BRAND_CONFIG.tagline}</p>
          </div>

          <div className="footer-col">
            <h3>Services</h3>
            <ul className="footer-links">
              <li><a href="#capabilities" onClick={(e) => handleHashLink(e, '#capabilities')}>Digital Marketing</a></li>
              <li><a href="#capabilities" onClick={(e) => handleHashLink(e, '#capabilities')}>SEO &amp; GEO</a></li>
              <li><a href="#capabilities" onClick={(e) => handleHashLink(e, '#capabilities')}>Software Development</a></li>
              <li><a href="#ai-solutions" onClick={(e) => handleHashLink(e, '#ai-solutions')}>AI Automation</a></li>
              <li><a href="#capabilities" onClick={(e) => handleHashLink(e, '#capabilities')}>CRM Solutions</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Solutions</h3>
            <ul className="footer-links">
              <li><a href="#ai-solutions" onClick={(e) => handleHashLink(e, '#ai-solutions')}>AI Agents</a></li>
              <li><a href="#ai-solutions" onClick={(e) => handleHashLink(e, '#ai-solutions')}>AI Chatbots</a></li>
              <li><a href="#ai-solutions" onClick={(e) => handleHashLink(e, '#ai-solutions')}>WhatsApp Automation</a></li>
              <li><a href="#ai-solutions" onClick={(e) => handleHashLink(e, '#ai-solutions')}>Workflow Automation</a></li>
              <li><a href="#capabilities" onClick={(e) => handleHashLink(e, '#capabilities')}>Custom Software</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Company</h3>
            <ul className="footer-links">
              <li><a href="#about" onClick={(e) => handleHashLink(e, '#about')}>About Us</a></li>
              <li><a href="#portfolio" onClick={(e) => handleHashLink(e, '#portfolio')}>Our Work</a></li>
              <li><a href="#industries" onClick={(e) => handleHashLink(e, '#industries')}>Industries</a></li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenContact('Careers Inquiry');
                  }}
                >
                  Careers
                </a>
              </li>
              <li>
                <a
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenContact('General Inquiry');
                  }}
                >
                  Contact Us
                </a>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Contact</h3>
            <ul className="footer-links">
              <li className="footer-contact-item">
                <a href={`mailto:${BRAND_CONFIG.contact.email}`}>
                  {BRAND_CONFIG.contact.email}
                </a>
                <span className="footer-contact-note">General Inquiries</span>
              </li>
              <li className="footer-contact-item">
                <a href={`mailto:${BRAND_CONFIG.contact.projectsEmail}`}>
                  {BRAND_CONFIG.contact.projectsEmail}
                </a>
                <span className="footer-contact-note">Projects &amp; Proposals</span>
              </li>
              <li className="footer-contact-item">
                <a href={`mailto:${BRAND_CONFIG.contact.supportEmail}`}>
                  {BRAND_CONFIG.contact.supportEmail}
                </a>
                <span className="footer-contact-note">Client Support</span>
              </li>
              <li className="footer-contact-item">
                {BRAND_CONFIG.contact.addressLabel}
              </li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© {year} {BRAND_CONFIG.name}. All rights reserved.</p>

          <ul className="footer-social" aria-label="Social links">
            {BRAND_CONFIG.social.map((network) => {
              const isExternal = /^https?:\/\//i.test(network.href);
              return (
                <li key={network.name}>
                  {isExternal ? (
                    <a
                      href={network.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`DigitalZenX on ${network.name} (opens in a new tab)`}
                    >
                      {network.name === 'Instagram' && (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                          <circle cx="12" cy="12" r="4" />
                          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
                        </svg>
                      )}
                      {network.name === 'Facebook' && (
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                        </svg>
                      )}
                      <span>{network.name}</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  ) : (
                    <a
                      href={network.href}
                      onClick={(e) => {
                        e.preventDefault();
                        onOpenContact(`Connect on ${network.name}`);
                      }}
                    >
                      <span>{network.name}</span>
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>

          <ul className="footer-legal" aria-label="Legal links">
            <li>
              <a href="/privacy-policy" onClick={(e) => handleLegalLink(e, 'privacy-policy')}>
                Privacy Policy
              </a>
            </li>
            <li>
              <a href="/terms" onClick={(e) => handleLegalLink(e, 'terms')}>
                Terms &amp; Conditions
              </a>
            </li>
            <li>
              <a href="/cookie-policy" onClick={(e) => handleLegalLink(e, 'cookie-policy')}>
                Cookie Policy
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
