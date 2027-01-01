export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: boolean }>;
  run(): Promise<{ success: boolean; meta?: { changes?: number } }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
  batch(statements: D1PreparedStatementLike[]): Promise<unknown[]>;
}

export interface GrowthEnv {
  GROWTH_DB?: D1DatabaseLike;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  GEMINI_GROWTH_MODEL?: string;
  PAGESPEED_API_KEY?: string;
  SAFE_BROWSING_API_KEY?: string;
  GROWTH_RATE_LIMIT_PER_HOUR?: string;
  GROWTH_CACHE_MINUTES?: string;
  ALLOWED_ORIGINS?: string;
}

export type EvidenceLabel = 'Verified' | 'Estimated' | 'AI Recommendation' | 'Not Available';

export type JobStatus =
  | 'Submitted'
  | 'Inspecting Homepage'
  | 'Running SEO Analysis'
  | 'Running Performance Tests'
  | 'Running Security Assessment'
  | 'Generating Recommendations'
  | 'Building Redesign'
  | 'Generating 60-Day Plan'
  | 'Completed'
  | 'Failed';

export interface ImageInfo {
  src: string;
  alt: string | null;
  hasAlt: boolean;
  width: string | null;
  height: string | null;
  loading: string | null;
  format: string;
  isInsecure: boolean;
}

export interface HeadingInfo {
  level: number;
  text: string;
}

export interface HomepageExtract {
  submittedUrl: string;
  normalizedUrl: string;
  finalUrl: string;
  origin: string;
  hostname: string;
  httpStatus: number;
  httpsEnabled: boolean;
  contentType: string;
  responseTimeMs: number;
  htmlBytes: number;
  title: string;
  metaDescription: string;
  canonicalUrl: string;
  robotsMeta: string;
  viewport: string;
  lang: string;
  ogTags: Record<string, string>;
  twitterTags: Record<string, string>;
  headings: HeadingInfo[];
  h1Count: number;
  h2Count: number;
  h3Count: number;
  images: ImageInfo[];
  missingAltCount: number;
  lazyLoadedImagesCount: number;
  modernFormatImagesCount: number;
  internalLinksCount: number;
  externalLinksCount: number;
  sampleNavLinks: { label: string; href: string }[];
  externalScripts: string[];
  inlineScripts: string[];
  stylesheets: string[];
  iframes: { src: string; hidden: boolean; sandbox: string | null }[];
  hiddenLinksCount: number;
  mixedContentUrls: string[];
  schemaTypes: string[];
  jsonLdSummary: string[];
  faviconUrl: string | null;
  brandColors: string[];
  displayedPhones: string[];
  displayedEmails: string[];
  ctaTexts: string[];
  serviceSnippets: string[];
  heroHeadline: string;
  heroSubheading: string;
  wordCount: number;
  visibleText: string;
  robotsTxtAvailable: boolean | null;
  sitemapXmlAvailable: boolean | null;
  responseHeaders: Record<string, string>;
  htmlSnippetForSecurity: string;
}

export interface FindingItem {
  id: string;
  category: string;
  issue: string;
  evidence: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'Info';
  solution: string;
  expectedBenefit: string;
  label: EvidenceLabel;
}

export interface SeoBreakdownItem {
  category: string;
  earned: number;
  max: number;
  notes: string;
}

export interface SeoAuditResult {
  score: number;
  isOfficialGoogleScore: false;
  methodologyNote: string;
  breakdown: SeoBreakdownItem[];
  findings: FindingItem[];
}

export interface MetricReading {
  key: string;
  label: string;
  value: string | null;
  numericValue: number | null;
  rating: 'good' | 'needs-improvement' | 'poor' | 'unavailable';
  source: 'Lab (Lighthouse)' | 'Field (CrUX)';
}

export interface PerfOpportunity {
  title: string;
  description: string;
  savingsText: string | null;
  category: string;
}

export interface PageSpeedResult {
  strategy: 'mobile' | 'desktop';
  available: boolean;
  performanceScore: number | null;
  accessibilityScore: number | null;
  bestPracticesScore: number | null;
  seoScore: number | null;
  labMetrics: MetricReading[];
  fieldMetrics: MetricReading[];
  fieldDataAvailable: boolean;
  opportunities: PerfOpportunity[];
  screenshotDataUrl: string | null;
  errorMessage: string | null;
}

export type SecurityStatusCategory =
  | 'No known indicators detected'
  | 'Security issues identified'
  | 'Suspicious activity detected'
  | 'Possible compromise indicators detected'
  | 'Unable to verify';

export interface HeaderCheck {
  header: string;
  present: boolean;
  value: string | null;
  status: 'pass' | 'warning' | 'missing';
  recommendation: string;
}

export interface ThreatIntelCheck {
  provider: string;
  status: 'clean' | 'match' | 'unable_to_verify';
  details: string;
}

export interface SecurityAssessmentResult {
  statusCategory: SecurityStatusCategory;
  httpsEnabled: boolean;
  httpRedirectsHttps: boolean | null;
  headers: HeaderCheck[];
  findings: FindingItem[];
  threatIntel: ThreatIntelCheck[];
  dnsInfo: { resolved: boolean; records: string[]; provider: string };
  caveat: string;
}

export interface ContentAnalysis {
  businessName: string;
  businessCategory: string;
  businessPurpose: string;
  mainServices: string[];
  targetAudience: string;
  locationRelevance: string;
  contentClarity: string;
  missingSections: string[];
  weakHeadings: string[];
  weakCtas: string[];
  keywordOpportunities: string[];
}

export interface RedesignSpec {
  businessName: string;
  tagline: string;
  primaryColor: string;
  accentColor: string;
  surfaceMode: 'dark' | 'light';
  navItems: string[];
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  primaryCta: string;
  secondaryCta: string;
  introHeading: string;
  introBody: string;
  servicesHeading: string;
  services: { title: string; description: string }[];
  highlightsHeading: string;
  highlights: string[];
  contactHeading: string;
  contactBody: string;
  contactEmail: string | null;
  contactPhone: string | null;
  heroImageUrl: string | null;
  rationale: string[];
}

export interface PlanTask {
  taskName: string;
  explanation: string;
  priority: 'Critical' | 'High' | 'Medium';
  timeline: string;
  requiredWork: string;
  expectedOutcome: string;
}

export interface PlanPhase {
  phase: string;
  title: string;
  focus: string;
  tasks: PlanTask[];
}

export interface GrowthRecommendations {
  aiAvailable: boolean;
  modelUsed: string | null;
  contentAnalysis: ContentAnalysis;
  quickWins: FindingItem[];
  mobileRecommendations: FindingItem[];
  desktopRecommendations: FindingItem[];
  securityInterpretation: string;
  redesignSpec: RedesignSpec;
  plan60Day: PlanPhase[];
}
