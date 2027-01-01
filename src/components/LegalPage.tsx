import { ArrowLeft, Cookie, FileText, Mail, ShieldCheck } from 'lucide-react';
import '../styles/legal.css';

export type LegalDocType = 'privacy-policy' | 'terms' | 'cookie-policy';

interface LegalPageProps {
  doc: LegalDocType;
  onBackHome: () => void;
  onSwitchDoc: (next: LegalDocType) => void;
}

const LAST_UPDATED = 'January 2, 2027';

const DOC_TABS: { id: LegalDocType; label: string; icon: typeof ShieldCheck }[] = [
  { id: 'privacy-policy', label: 'Privacy & DPDP Act', icon: ShieldCheck },
  { id: 'terms', label: 'Terms & Conditions', icon: FileText },
  { id: 'cookie-policy', label: 'Cookie Policy', icon: Cookie },
];

export function LegalPage({ doc, onBackHome, onSwitchDoc }: LegalPageProps) {
  return (
    <section className="legal-page" aria-labelledby="legal-page-heading">
      <div className="legal-ambient" aria-hidden="true" />

      <div className="container legal-inner">
        <button type="button" className="legal-back-btn" onClick={onBackHome}>
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Homepage</span>
        </button>

        <header className="legal-header">
          <p className="legal-eyebrow">
            <span className="legal-eyebrow-bar" aria-hidden="true" />
            Legal &amp; Compliance
          </p>

          {doc === 'privacy-policy' && (
            <>
              <h1 id="legal-page-heading" className="legal-title">
                Privacy Policy &amp; <span className="title-accent">DPDP Act</span>
              </h1>
              <p className="legal-subtitle">
                How DigitalZenX collects, uses, safeguards, and respects your personal data in
                accordance with India&apos;s Digital Personal Data Protection Act, 2023 (DPDP Act)
                and applicable international privacy principles.
              </p>
            </>
          )}

          {doc === 'terms' && (
            <>
              <h1 id="legal-page-heading" className="legal-title">
                Terms &amp; <span className="title-accent">Conditions</span>
              </h1>
              <p className="legal-subtitle">
                Clear terms governing your access to digitalzenx.com, our inquiry channels, AI
                Search, and Website Growth Engine audit services.
              </p>
            </>
          )}

          {doc === 'cookie-policy' && (
            <>
              <h1 id="legal-page-heading" className="legal-title">
                Cookie <span className="title-accent">Policy</span>
              </h1>
              <p className="legal-subtitle">
                Transparent summary of browser cookies and local storage used on DigitalZenX to
                deliver essential functionality and security.
              </p>
            </>
          )}

          <p className="legal-updated">Last updated: {LAST_UPDATED}</p>

          <nav className="legal-tabs" aria-label="Legal documents">
            {DOC_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = doc === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`legal-tab${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSwitchDoc(tab.id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        <article className="legal-body">
          {doc === 'privacy-policy' && (
            <>
              <section className="legal-block">
                <h2>1. Data Fiduciary Identity</h2>
                <p>
                  This website (<strong>digitalzenx.com</strong>) is operated by{' '}
                  <strong>DigitalZenX</strong> (&ldquo;we&rdquo;, &ldquo;us&rdquo;, or
                  &ldquo;our&rdquo;), based in Warangal &amp; Hyderabad, Telangana, India (Head
                  Office: Warangal). Under India&apos;s{' '}
                  <strong>Digital Personal Data Protection Act, 2023 (DPDP Act)</strong>,
                  DigitalZenX acts as the <strong>Data Fiduciary</strong> for personal data processed
                  through this website.
                </p>
              </section>

              <section className="legal-block">
                <h2>2. Personal Data We Collect</h2>
                <p>We collect only the minimum data necessary for the service you request:</p>
                <ul>
                  <li>
                    <strong>Inquiry Form Submissions:</strong> Full name, work email address,
                    company/organization name (optional), selected service focus, topic, and project
                    message when you contact us through &ldquo;Start a Conversation&rdquo;.
                  </li>
                  <li>
                    <strong>AI Search &amp; ZenX Chat Inputs:</strong> Questions or prompts you
                    voluntarily submit to our interactive search or assistant features. Do not submit
                    passwords, payment card numbers, Aadhaar/PAN numbers, or sensitive personal data
                    into chat or search boxes.
                  </li>
                  <li>
                    <strong>Website Growth Engine URLs:</strong> Publicly accessible homepage URLs
                    you submit for passive technical SEO, performance, and security header checks.
                  </li>
                  <li>
                    <strong>Security &amp; Rate-Limit Metadata:</strong> Temporarily hashed network
                    identifiers (SHA-256 salted hashes, not raw IP addresses in report tables) used
                    strictly to prevent spam, abuse, and automated attacks.
                  </li>
                </ul>
              </section>

              <section className="legal-block">
                <h2>3. Purpose of Processing &amp; Consent (DPDP Act, 2023)</h2>
                <p>
                  We process your personal data strictly for specific, lawful purposes with your
                  free, specific, informed, unconditional, and unambiguous consent (or legitimate
                  uses permitted under Section 7 of the DPDP Act):
                </p>
                <ul>
                  <li>Responding to your business inquiries, proposals, and support requests.</li>
                  <li>Delivering requested AI Search answers and homepage Growth Engine reports.</li>
                  <li>
                    Protecting platform availability, preventing spam, abuse, SSRF attempts, and
                    fraud.
                  </li>
                  <li>Complying with applicable Indian laws and regulatory requirements.</li>
                </ul>
                <p>
                  <strong>We do not sell, rent, or trade your personal data</strong> to third-party
                  data brokers or advertising networks.
                </p>
              </section>

              <section className="legal-block">
                <h2>4. Authorized Service Providers (Data Processors)</h2>
                <p>
                  To operate securely and reliably, limited data is processed through trusted
                  infrastructure providers under encrypted HTTPS/TLS connections:
                </p>
                <ul>
                  <li>
                    <strong>Cloudflare (Workers &amp; D1 Database):</strong> Edge API routing, rate
                    limiting, Growth Engine audit reports, and encrypted backup storage of inquiries.
                  </li>
                  <li>
                    <strong>Hostinger (Business Email &amp; Hosting):</strong> Delivering contact
                    inquiries directly to <code>info@digitalzenx.com</code>.
                  </li>
                  <li>
                    <strong>Google APIs (Gemini, PageSpeed Insights, Safe Browsing):</strong>{' '}
                    Processing submitted search prompts and public homepage URLs for analysis.
                  </li>
                </ul>
              </section>

              <section className="legal-block">
                <h2>5. Your Rights as a Data Principal (DPDP Act, 2023)</h2>
                <p>Under the DPDP Act, 2023, you have the right to:</p>
                <ul>
                  <li>
                    <strong>Right to Access Information:</strong> Request a summary of the personal
                    data we hold about you and how it is processed.
                  </li>
                  <li>
                    <strong>Right to Correction &amp; Erasure:</strong> Request correction of
                    inaccurate data, updating of incomplete data, or permanent deletion of personal
                    data no longer needed for the stated purpose.
                  </li>
                  <li>
                    <strong>Right to Withdraw Consent:</strong> Withdraw consent at any time by
                    emailing us (prior lawful processing remains unaffected).
                  </li>
                  <li>
                    <strong>Right of Grievance Redressal:</strong> Contact our Grievance Officer for
                    timely resolution of any privacy concern before escalating to the Data
                    Protection Board of India.
                  </li>
                  <li>
                    <strong>Right to Nominate:</strong> Nominate another individual to exercise your
                    rights in the event of death or incapacity, as provided under the Act.
                  </li>
                </ul>
              </section>

              <section className="legal-block">
                <h2>6. Reasonable Security Safeguards</h2>
                <p>
                  We implement defense-in-depth technical safeguards, including mandatory HTTPS/TLS
                  encryption, HSTS, strict Content-Security-Policy (CSP), anti-clickjacking headers,
                  parameterized database queries (SQL injection prevention), strict SSRF and
                  private-IP blocking, rate limiting, input validation, honeypot bot defense, and
                  server-side secret storage (no API keys exposed in browser code).
                </p>
              </section>

              <section className="legal-block">
                <h2>7. Retention &amp; Children&apos;s Privacy</h2>
                <p>
                  We retain personal data only as long as necessary to fulfill your inquiry, deliver
                  requested reports, comply with legal obligations, or resolve disputes, after which
                  it is deleted or anonymized. Our services are intended for businesses and adults
                  aged 18 and above; we do not knowingly collect personal data from children.
                </p>
              </section>

              <section className="legal-block legal-contact-card">
                <h2>8. Grievance Officer &amp; Data Requests</h2>
                <p>
                  To exercise any DPDP Act right, withdraw consent, report a security issue, or ask
                  a privacy question, contact our Grievance Officer:
                </p>
                <p className="legal-contact-line">
                  <Mail size={16} aria-hidden="true" />
                  <span>
                    Email:{' '}
                    <a href="mailto:info@digitalzenx.com">info@digitalzenx.com</a> &middot; Support:{' '}
                    <a href="mailto:support@digitalzenx.com">support@digitalzenx.com</a>
                  </span>
                </p>
                <p>
                  DigitalZenX &mdash; Warangal &amp; Hyderabad, Telangana, India. We aim to
                  acknowledge privacy requests promptly and resolve grievances within the timelines
                  prescribed under applicable Indian law.
                </p>
              </section>
            </>
          )}

          {doc === 'terms' && (
            <>
              <section className="legal-block">
                <h2>1. Acceptance of Terms</h2>
                <p>
                  By accessing or using <strong>digitalzenx.com</strong> and its interactive tools,
                  you agree to be bound by these Terms &amp; Conditions and our Privacy Policy. If
                  you do not agree, please discontinue use of this website.
                </p>
              </section>

              <section className="legal-block">
                <h2>2. Scope of Services &amp; Information</h2>
                <p>
                  DigitalZenX provides digital marketing, SEO/GEO, software engineering, UI/UX
                  design, CRM solutions, and AI automation services. Content on this site is for
                  general informational purposes and does not constitute a binding commercial
                  proposal until agreed in a signed statement of work.
                </p>
              </section>

              <section className="legal-block">
                <h2>3. Acceptable Use &amp; Security Restrictions</h2>
                <p>When using our website, AI Search, or Growth Engine, you agree NOT to:</p>
                <ul>
                  <li>
                    Submit internal, private, localhost, or unauthorized URLs to attempt SSRF,
                    scanning, denial-of-service, or exploitation.
                  </li>
                  <li>
                    Attempt to bypass rate limits, probe backend endpoints, inject malicious code
                    (XSS/SQLi), or reverse-engineer server secrets.
                  </li>
                  <li>
                    Use automated scraping bots to disrupt availability or misuse the inquiry form
                    for spam or unlawful communications.
                  </li>
                  <li>
                    Submit confidential credentials, illegal content, or third-party personal data
                    without authorization.
                  </li>
                </ul>
              </section>

              <section className="legal-block">
                <h2>4. Growth Engine &amp; AI Search Disclaimers</h2>
                <ul>
                  <li>
                    <strong>Passive Homepage Audit Only:</strong> The Growth Engine inspects only
                    the publicly accessible homepage of a submitted URL. A clean passive check does{' '}
                    <strong>not</strong> certify that a website is completely free of server-side
                    vulnerabilities or malware.
                  </li>
                  <li>
                    <strong>No Guaranteed Outcomes:</strong> Recommendations, SEO scores, and 60-day
                    roadmaps are custom informational assessments. DigitalZenX does not guarantee
                    Google search rankings, organic traffic volume, revenue, or lead counts.
                  </li>
                  <li>
                    <strong>AI-Generated Responses:</strong> AI Search and ZenX AI Assistant outputs
                    are provided for convenience and may require human verification before making
                    critical business, legal, medical, or financial decisions.
                  </li>
                </ul>
              </section>

              <section className="legal-block">
                <h2>5. Intellectual Property</h2>
                <p>
                  All DigitalZenX logos, branding, page layouts, custom code, visual design, copy,
                  and documentation on this website are the intellectual property of DigitalZenX
                  unless otherwise credited. Client logos shown in our collection belong to their
                  respective owners.
                </p>
              </section>

              <section className="legal-block">
                <h2>6. Limitation of Liability &amp; Indemnity</h2>
                <p>
                  To the maximum extent permitted by applicable law, DigitalZenX shall not be liable
                  for indirect, incidental, consequential, or business-interruption damages arising
                  from use of this website or reliance on automated diagnostic reports. You agree to
                  indemnify DigitalZenX against claims arising from your misuse of this website or
                  violation of these Terms.
                </p>
              </section>

              <section className="legal-block">
                <h2>7. Governing Law &amp; Jurisdiction</h2>
                <p>
                  These Terms are governed by the laws of <strong>India</strong>. Any disputes
                  relating to these Terms or this website shall be subject to the exclusive
                  jurisdiction of the competent courts in <strong>Telangana, India</strong>.
                </p>
              </section>

              <section className="legal-block legal-contact-card">
                <h2>8. Contact</h2>
                <p>
                  For contract, project, or legal questions, reach us at{' '}
                  <a href="mailto:info@digitalzenx.com">info@digitalzenx.com</a> or{' '}
                  <a href="mailto:projects@digitalzenx.com">projects@digitalzenx.com</a>.
                </p>
              </section>
            </>
          )}

          {doc === 'cookie-policy' && (
            <>
              <section className="legal-block">
                <h2>1. What Are Cookies &amp; Browser Storage?</h2>
                <p>
                  Cookies and browser storage (such as <code>localStorage</code> and{' '}
                  <code>sessionStorage</code>) are small text entries stored on your device by your
                  browser to help websites remember essential preferences and work smoothly.
                </p>
              </section>

              <section className="legal-block">
                <h2>2. How DigitalZenX Uses Storage</h2>
                <p>
                  We prioritize minimal, privacy-respecting storage. We do <strong>not</strong>{' '}
                  deploy intrusive third-party advertising trackers or cross-site behavioral ad
                  cookies on this website by default.
                </p>
                <div className="legal-table-wrap">
                  <table className="legal-table">
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Purpose</th>
                        <th>Retention</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>
                          <strong>Strictly Necessary / Functional</strong>
                        </td>
                        <td>
                          Remembering user-saved/liked items in the Business Challenges showcase,
                          navigation state, and local UI preferences inside your browser.
                        </td>
                        <td>Until cleared by you or browser settings</td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Security &amp; Edge Caching</strong>
                        </td>
                        <td>
                          Cloudflare edge protection, DDoS mitigation, and short-lived caching for
                          website performance and API rate limiting.
                        </td>
                        <td>Session / short-term (minutes to hours)</td>
                      </tr>
                      <tr>
                        <td>
                          <strong>Marketing / Ad Tracking</strong>
                        </td>
                        <td>None active by default on this site.</td>
                        <td>Not applicable</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="legal-block">
                <h2>3. Managing or Clearing Cookies</h2>
                <p>
                  You can view, block, or delete cookies and site storage at any time through your
                  browser settings (Chrome, Edge, Safari, or Firefox under{' '}
                  <em>Settings &rarr; Privacy &amp; Security &rarr; Site Data / Cookies</em>).
                  Clearing site data removes saved local preferences but does not prevent you from
                  browsing the website.
                </p>
              </section>

              <section className="legal-block">
                <h2>4. Updates &amp; Contact</h2>
                <p>
                  If we introduce optional analytics or advertising cookies in the future, this
                  policy will be updated accordingly and appropriate consent mechanisms provided
                  under India&apos;s DPDP Act, 2023. Questions? Email{' '}
                  <a href="mailto:info@digitalzenx.com">info@digitalzenx.com</a>.
                </p>
              </section>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
