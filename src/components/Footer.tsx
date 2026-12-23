import { ArrowUpRight } from 'lucide-react';
import { BRAND_CONFIG } from '../data/siteData';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onOpenContact: (topic?: string) => void;
}

export function Footer({ onOpenContact }: FooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-col footer-col--brand">
            <a href="#home" aria-label="DigitalZenX Home">
              <BrandLogo />
            </a>
            <p className="footer-brand-desc">{BRAND_CONFIG.description}</p>
            <p className="footer-tagline">{BRAND_CONFIG.tagline}</p>
          </div>

          <div className="footer-col">
            <h3>Services</h3>
            <ul className="footer-links">
              <li><a href="#capabilities">Digital Marketing</a></li>
              <li><a href="#capabilities">SEO &amp; GEO</a></li>
              <li><a href="#capabilities">Software Development</a></li>
              <li><a href="#ai-solutions">AI Automation</a></li>
              <li><a href="#capabilities">CRM Solutions</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Solutions</h3>
            <ul className="footer-links">
              <li><a href="#ai-solutions">AI Agents</a></li>
              <li><a href="#ai-solutions">AI Chatbots</a></li>
              <li><a href="#ai-solutions">WhatsApp Automation</a></li>
              <li><a href="#ai-solutions">Workflow Automation</a></li>
              <li><a href="#capabilities">Custom Software</a></li>
            </ul>
          </div>

          <div className="footer-col">
            <h3>Company</h3>
            <ul className="footer-links">
              <li><a href="#why-digitalzenx">About Us</a></li>
              <li><a href="#portfolio">Our Work</a></li>
              <li><a href="#industries">Industries</a></li>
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
                {!BRAND_CONFIG.contact.emailVerified && (
                  <span className="footer-contact-note">Configurable placeholder email</span>
                )}
              </li>
              <li className="footer-contact-item">
                Phone: {BRAND_CONFIG.contact.phoneLabel}
                <span className="footer-contact-note">Update in siteData.ts</span>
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
            {BRAND_CONFIG.social.map((network) => (
              <li key={network.name}>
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
              </li>
            ))}
          </ul>

          <ul className="footer-legal" aria-label="Legal links">
            <li><a href="#faq">Privacy Policy</a></li>
            <li><a href="#faq">Terms &amp; Conditions</a></li>
            <li><a href="#faq">Cookie Policy</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
