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

export interface PageSpeedData {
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

export interface CrawlData {
  finalUrl?: string;
  origin?: string;
  hostname?: string;
  httpStatus?: number;
  httpsEnabled?: boolean;
  responseTimeMs?: number;
  htmlBytes?: number;
  title?: string;
  metaDescription?: string;
  canonicalUrl?: string;
  robotsMeta?: string;
  viewport?: string;
  lang?: string;
  h1Count?: number;
  h2Count?: number;
  h3Count?: number;
  headings?: { level: number; text: string }[];
  images?: { src: string; alt: string | null; hasAlt: boolean; format: string; loading: string | null }[];
  missingAltCount?: number;
  lazyLoadedImagesCount?: number;
  modernFormatImagesCount?: number;
  internalLinksCount?: number;
  externalLinksCount?: number;
  schemaTypes?: string[];
  wordCount?: number;
  robotsTxtAvailable?: boolean | null;
  sitemapXmlAvailable?: boolean | null;
  ogTags?: Record<string, string>;
  externalScripts?: string[];
  iframes?: { src: string; hidden: boolean }[];
}

export interface GrowthJobStatus {
  id: string;
  submittedUrl: string;
  normalizedUrl: string;
  status: JobStatus;
  progressPct: number;
  currentStepMessage?: string;
  errorMessage?: string | null;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
}

export interface GrowthReport extends GrowthJobStatus {
  scores?: {
    overall: number | null;
    seo: number | null;
    mobilePerformance: number | null;
    desktopPerformance: number | null;
    securityStatus: string | null;
  };
  crawl?: CrawlData | null;
  seo?: {
    score: number;
    isOfficialGoogleScore: false;
    methodologyNote: string;
    breakdown: SeoBreakdownItem[];
    findings: FindingItem[];
  } | null;
  performance?: {
    mobile: PageSpeedData | null;
    desktop: PageSpeedData | null;
  };
  security?: {
    statusCategory: string;
    httpsEnabled: boolean;
    httpRedirectsHttps: boolean | null;
    headers: HeaderCheck[];
    findings: FindingItem[];
    threatIntel: ThreatIntelCheck[];
    dnsInfo: { resolved?: boolean; records?: string[]; provider?: string };
    caveat: string;
  } | null;
  recommendations?: {
    aiAvailable: boolean;
    contentAnalysis: ContentAnalysis;
    quickWins: FindingItem[];
    mobileRecommendations: FindingItem[];
    desktopRecommendations: FindingItem[];
    securityInterpretation: string;
  } | null;
  redesign?: {
    spec: RedesignSpec;
    rationale: string[];
  } | null;
  plan60Day?: PlanPhase[];
}

export interface RecentGrowthReportSummary {
  id: string;
  url: string;
  status: string;
  overallScore: number | null;
  seoScore: number | null;
  mobileScore: number | null;
  desktopScore: number | null;
  securityStatus: string | null;
  completedAt: string | null;
}
