export interface NavLinkItem {
  label: string;
  description: string;
  href: string;
  badge?: string;
}

export interface MegaMenuConfig {
  id: string;
  label: string;
  introTitle: string;
  introText: string;
  introCtaLabel: string;
  introCtaHref: string;
  columns: {
    heading: string;
    items: NavLinkItem[];
  }[];
  featured?: {
    eyebrow: string;
    title: string;
    text: string;
    href: string;
    ctaLabel: string;
  };
}

export const BRAND_CONFIG = {
  name: 'DigitalZenX',
  wordmark: 'DIGITALZENX',
  tagline: 'Innovate. Automate. Accelerate.',
  positioning: 'Digital Marketing | Software Development | AI Automation',
  founder: 'Yelender Jalthari',
  founderExperience: '8 Years in Digital Marketing',
  website: 'https://digitalzenx.com/',
  market: 'India & International Markets',
  description:
    'DigitalZenX combines digital marketing expertise, modern software engineering and intelligent AI automation to help businesses improve their digital presence, streamline operations and accelerate growth.',
  // Official DigitalZenX contact details.
  contact: {
    email: 'info@digitalzenx.com',
    supportEmail: 'support@digitalzenx.com',
    projectsEmail: 'projects@digitalzenx.com',
    emailVerified: true,
    phoneLabel: 'To be configured',
    addressLabel: 'Warangal & Hyderabad, Telangana, India (Office: Warangal)',
  },
  social: [
    { name: 'LinkedIn', href: '#contact' },
    { name: 'Instagram', href: 'https://www.instagram.com/digital_zenx/' },
    { name: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61598014622230' },
    { name: 'YouTube', href: '#contact' },
  ],
};

export const PRIMARY_NAV_MENUS: MegaMenuConfig[] = [
  {
    id: 'services',
    label: 'Services',
    introTitle: 'Integrated Services',
    introText:
      'From search and performance acquisition to custom platforms and AI automation—delivered as one aligned system.',
    introCtaLabel: 'Explore Core Capabilities',
    introCtaHref: '#capabilities',
    columns: [
      {
        heading: 'Growth & Marketing',
        items: [
          {
            label: 'Digital Marketing',
            description: 'Full-funnel strategy built for qualified demand and measurable revenue.',
            href: '#digital-marketing',
          },
          {
            label: 'SEO & GEO',
            description: 'Organic search visibility and AI search optimization for modern discovery.',
            href: '#seo-geo',
          },
          {
            label: 'Performance Marketing',
            description: 'Disciplined Google Ads and Meta Ads acquisition frameworks.',
            href: '#performance-marketing',
          },
        ],
      },
      {
        heading: 'Engineering & AI',
        items: [
          {
            label: 'Software Development',
            description: 'Custom web applications, SaaS platforms, and scalable systems.',
            href: '#software-development',
          },
          {
            label: 'Website Development',
            description: 'Fast, conversion-ready enterprise websites and e-commerce builds.',
            href: '#website-development',
          },
          {
            label: 'AI & Automation',
            description: 'Intelligent workflows, AI agents, and operational orchestration.',
            href: '#ai-automation',
          },
          {
            label: 'CRM Development',
            description: 'Tailored customer pipeline systems aligned to your sales process.',
            href: '#crm-development',
          },
        ],
      },
    ],
    featured: {
      eyebrow: 'Primary Practice',
      title: 'Marketing Meets Engineering',
      text: 'Backed by 8 years of digital marketing leadership, every build connects traffic, conversion, and automation.',
      href: '#growth-partner',
      ctaLabel: 'How We Partner',
    },
  },
  {
    id: 'solutions',
    label: 'Solutions',
    introTitle: 'Applied AI & Systems',
    introText:
      'Practical automation architectures engineered to solve lead response, manual workflows, and fragmented operations.',
    introCtaLabel: 'View AI Solutions',
    introCtaHref: '#ai-solutions',
    columns: [
      {
        heading: 'Intelligent Automation',
        items: [
          {
            label: 'AI Agents',
            description: 'Task-specific agents built around your knowledge and business rules.',
            href: '#ai-solutions',
          },
          {
            label: 'AI Chatbots',
            description: '24/7 contextual assistants for web support and lead qualification.',
            href: '#ai-solutions',
          },
          {
            label: 'WhatsApp Automation',
            description: 'Automated customer conversations, follow-ups, and routing workflows.',
            href: '#ai-solutions',
          },
        ],
      },
      {
        heading: 'Business Architecture',
        items: [
          {
            label: 'Business Process Automation',
            description: 'Eliminate repetitive handoffs across sales, ops, and service teams.',
            href: '#ai-solutions',
          },
          {
            label: 'Custom Software Solutions',
            description: 'Purpose-built internal tools, client portals, and product backends.',
            href: '#capabilities',
          },
          {
            label: 'Lead Management Automation',
            description: 'Capture, enrich, score, and route every inbound inquiry automatically.',
            href: '#ai-solutions',
          },
        ],
      },
    ],
  },
  {
    id: 'industries',
    label: 'Industries',
    introTitle: 'Sector Focus',
    introText:
      'Digital growth and software frameworks adapted to buyer journeys, compliance realities, and operating workflows across sectors.',
    introCtaLabel: 'See All Industries',
    introCtaHref: '#industries',
    columns: [
      {
        heading: 'Core Sectors',
        items: [
          { label: 'Healthcare', description: 'Patient acquisition, appointment flows, and portals.', href: '#industries' },
          { label: 'Real Estate', description: 'Lead funnels, CRM pipelines, and WhatsApp follow-up.', href: '#industries' },
          { label: 'E-commerce', description: 'Storefronts, paid media, and retention automation.', href: '#industries' },
          { label: 'Education', description: 'Enrollment marketing and student communication systems.', href: '#industries' },
        ],
      },
      {
        heading: 'Enterprise & Growth',
        items: [
          { label: 'Manufacturing', description: 'B2B visibility, distributor portals, and ops automation.', href: '#industries' },
          { label: 'Hospitality', description: 'Direct booking growth and guest messaging automation.', href: '#industries' },
          { label: 'Professional Services', description: 'Authority search, lead capture, and workflow systems.', href: '#industries' },
        ],
      },
    ],
  },
  {
    id: 'our-work',
    label: 'Our Work',
    introTitle: 'Work & Execution',
    introText:
      'Explore our delivery standards, project categories, and upcoming verified case studies across digital marketing, software, and AI.',
    introCtaLabel: 'Browse Portfolio',
    introCtaHref: '#portfolio',
    columns: [
      {
        heading: 'Showcase',
        items: [
          { label: 'Portfolio', description: 'Selected website, software, and automation builds.', href: '#portfolio' },
          { label: 'Case Studies', description: 'Verified problem-to-solution breakdowns.', href: '#portfolio' },
          { label: 'Client Success Stories', description: 'Verified outcomes published as engagements complete.', href: '#portfolio' },
        ],
      },
    ],
  },
  {
    id: 'company',
    label: 'Company',
    introTitle: 'About DigitalZenX',
    introText:
      'Founded by Yelender Jalthari with 8 years of digital marketing experience—uniting strategy, engineering, and AI for ambitious teams.',
    introCtaLabel: 'Start a Conversation',
    introCtaHref: '#contact',
    columns: [
      {
        heading: 'Organization',
        items: [
          { label: 'About Us', description: 'Mission, positioning, and multidisciplinary approach.', href: '#about' },
          { label: 'Leadership', description: 'Led by Founder Yelender Jalthari.', href: '#why-digitalzenx' },
          { label: 'Careers', description: 'Future openings across marketing, code, and AI.', href: '#contact' },
          { label: 'Contact', description: 'Connect with our team for your next initiative.', href: '#contact' },
        ],
      },
    ],
  },
];

export interface HeroSlide {
  id: string;
  index: string;
  shortLabel: string;
  eyebrow: string;
  headline: string;
  description: string;
  primaryCta: string;
  secondaryCta: string;
  secondaryHref: string;
  image: string;
  highlights: string[];
}

export const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'marketing',
    index: '01',
    shortLabel: 'Digital Marketing',
    eyebrow: '01 · Digital Marketing',
    headline: 'Engineering Digital Growth.\nPowering Intelligent Businesses.',
    description:
      'We combine digital marketing, software engineering and AI-powered automation to help ambitious businesses build, scale and lead in the digital world.',
    primaryCta: 'Talk to an Expert',
    secondaryCta: 'Explore Our Capabilities',
    secondaryHref: '#capabilities',
    image: '/images/hero-marketing-growth.jpg',
    highlights: ['SEO & GEO', 'Performance Media', 'Conversion Strategy'],
  },
  {
    id: 'software',
    index: '02',
    shortLabel: 'Software Development',
    eyebrow: '02 · Software Engineering',
    headline: 'Modern Software Platforms.\nArchitected to Scale.',
    description:
      'Custom web applications, high-converting websites, SaaS platforms, and purpose-built CRM systems designed for speed, reliability, and long-term ownership.',
    primaryCta: 'Plan Your Build',
    secondaryCta: 'Explore Engineering',
    secondaryHref: '#capabilities',
    image: '/images/hero-software-engineering.jpg',
    highlights: ['Custom Web Apps', 'SaaS Platforms', 'CRM Systems'],
  },
  {
    id: 'ai',
    index: '03',
    shortLabel: 'AI & Intelligent Automation',
    eyebrow: '03 · AI & Intelligent Automation',
    headline: 'Intelligent Automation.\nBuilt for Real Operations.',
    description:
      'Deploy practical AI agents, WhatsApp automation, intelligent CRMs, and automated workflows that turn repetitive tasks into consistent, responsive execution.',
    primaryCta: 'Automate Workflows',
    secondaryCta: 'Explore AI Solutions',
    secondaryHref: '#ai-solutions',
    image: '/images/hero-ai-infrastructure.jpg',
    highlights: ['AI Agents', 'WhatsApp Bots', 'Workflow Orchestration'],
  },
];

export interface CapabilityGroup {
  id: string;
  number: string;
  title: string;
  subtitle: string;
  description: string;
  items: string[];
  ctaLabel: string;
  ctaHref: string;
}

export const CAPABILITIES: CapabilityGroup[] = [
  {
    id: 'digital-marketing',
    number: '01',
    title: 'Digital Marketing',
    subtitle: 'Primary Practice · Acquisition & Visibility',
    description:
      'Search, paid acquisition, and conversion systems built to attract qualified buyers across both traditional search engines and AI-driven discovery.',
    items: [
      'SEO',
      'Local SEO',
      'GEO / AI Search Optimization',
      'Google Ads',
      'Meta Ads',
      'Social Media Marketing',
      'Lead Generation',
      'Conversion Optimization',
    ],
    ctaLabel: 'Discuss Growth Strategy',
    ctaHref: '#contact',
  },
  {
    id: 'software-engineering',
    number: '02',
    title: 'Software Engineering',
    subtitle: 'Digital Foundations · Custom Platforms',
    description:
      'Resilient web platforms, e-commerce ecosystems, and tailored software solutions engineered for usability, performance, and seamless business integration.',
    items: [
      'Website Development',
      'E-commerce Development',
      'Custom Software',
      'SaaS Development',
      'CRM Solutions',
      'UI/UX Design',
      'Web Applications',
    ],
    ctaLabel: 'Scope a Software Build',
    ctaHref: '#contact',
  },
  {
    id: 'ai-automation',
    number: '03',
    title: 'AI & Automation',
    subtitle: 'Intelligent Operations · Speed & Scale',
    description:
      'Practical AI assistants and automated workflows that remove operational bottlenecks, speed up customer response, and keep sales pipelines moving.',
    items: [
      'AI Agents',
      'AI Chatbots',
      'WhatsApp Automation',
      'Workflow Automation',
      'Intelligent CRM',
      'AI Business Solutions',
    ],
    ctaLabel: 'Explore AI Architecture',
    ctaHref: '#ai-solutions',
  },
];

export interface ChallengeItem {
  id: string;
  index: string;
  title: string;
  description: string;
  solutionCategory: string;
  targetHref: string;
  iconKey: 'search' | 'target' | 'workflow' | 'layers' | 'globe' | 'trending';
}

export const BUSINESS_CHALLENGES: ChallengeItem[] = [
  {
    id: 'visibility',
    index: '01',
    title: 'Low Online Visibility',
    description:
      'Ideal buyers cannot find your brand across Google search, local listings, or emerging AI answer engines.',
    solutionCategory: 'SEO & GEO Strategy',
    targetHref: '#capabilities',
    iconKey: 'search',
  },
  {
    id: 'leads',
    index: '02',
    title: 'Poor Lead Generation',
    description:
      'Website traffic fails to convert into consistent, qualified inquiries and predictable pipeline opportunities.',
    solutionCategory: 'Performance & CRO',
    targetHref: '#capabilities',
    iconKey: 'target',
  },
  {
    id: 'manual-ops',
    index: '03',
    title: 'Manual Business Operations',
    description:
      'Teams lose hours every week to repetitive follow-ups, spreadsheet updates, and manual customer routing.',
    solutionCategory: 'AI & Workflow Automation',
    targetHref: '#ai-solutions',
    iconKey: 'workflow',
  },
  {
    id: 'disconnected-systems',
    index: '04',
    title: 'Disconnected Business Systems',
    description:
      'Marketing platforms, CRMs, WhatsApp chats, and internal tools operate in silos without shared visibility.',
    solutionCategory: 'Custom Software & CRM',
    targetHref: '#capabilities',
    iconKey: 'layers',
  },
  {
    id: 'outdated-websites',
    index: '05',
    title: 'Outdated Websites',
    description:
      'Slow, dated, or poorly structured websites weaken enterprise credibility and drop mobile conversions.',
    solutionCategory: 'Web Engineering & UI/UX',
    targetHref: '#capabilities',
    iconKey: 'globe',
  },
  {
    id: 'inefficient-campaigns',
    index: '06',
    title: 'Inefficient Marketing Campaigns',
    description:
      'Ad budgets get wasted on broad targeting, weak tracking, and unaligned landing experiences.',
    solutionCategory: 'Paid Media Optimization',
    targetHref: '#capabilities',
    iconKey: 'trending',
  },
];

export interface GrowthPillar {
  id: string;
  label: string;
  heading: string;
  description: string;
  deliverables: string[];
  outcomeFocus: string;
}

export const GROWTH_PILLARS: GrowthPillar[] = [
  {
    id: 'digital-strategy',
    label: 'Digital Strategy',
    heading: 'Align channels, product, and messaging around real demand.',
    description:
      'Before writing code or launching campaigns, we map your market positioning, buyer journey, and priority opportunities into a clear digital plan.',
    deliverables: [
      'Market & Search Opportunity Audit',
      'Channel Mix & Funnel Architecture',
      'Prioritized 90-Day Execution Roadmap',
    ],
    outcomeFocus: 'Clear direction before capital is deployed.',
  },
  {
    id: 'marketing-transformation',
    label: 'Marketing Transformation',
    heading: 'Modernize how your business captures and converts demand.',
    description:
      'Upgrade fragmented marketing efforts into a cohesive engine spanning SEO, AI search visibility (GEO), paid acquisition, and conversion-focused web pages.',
    deliverables: [
      'SEO & GEO Visibility Frameworks',
      'Structured Google & Meta Acquisition',
      'Landing Experience & Funnel Optimization',
    ],
    outcomeFocus: 'Higher signal quality and disciplined acquisition.',
  },
  {
    id: 'technology-consulting',
    label: 'Technology Consulting',
    heading: 'Choose practical architectures that grow with your team.',
    description:
      'Evaluate software stacks, CRM requirements, integration pathways, and build-versus-buy decisions with commercial pragmatism.',
    deliverables: [
      'Systems & Stack Assessment',
      'Integration & API Blueprints',
      'Scalable Product Architecture Guidance',
    ],
    outcomeFocus: 'Technology choices grounded in operational needs.',
  },
  {
    id: 'ai-automation-strategy',
    label: 'AI Automation Strategy',
    heading: 'Identify high-leverage workflows where automation truly pays off.',
    description:
      'Pinpoint repetitive customer interactions, lead handoffs, and internal bottlenecks suitable for reliable AI agents, chatbots, and automated routing.',
    deliverables: [
      'Workflow Bottleneck Mapping',
      'WhatsApp & AI Assistant Use-Case Design',
      'Human-in-the-Loop Governance Plan',
    ],
    outcomeFocus: 'Faster response times and reduced manual friction.',
  },
  {
    id: 'business-growth-planning',
    label: 'Business Growth Planning',
    heading: 'Connect marketing velocity with software and operational capacity.',
    description:
      'Ensure that increased lead flow is met by fast websites, structured CRMs, and automated follow-up so growth stays sustainable.',
    deliverables: [
      'Integrated Growth & Ops Alignment',
      'Measurement & Attribution Setup',
      'Continuous Optimization Cadence',
    ],
    outcomeFocus: 'Scalable systems ready for expanding demand.',
  },
];

export interface DeliveryStage {
  number: string;
  title: string;
  summary: string;
  details: string;
}

export const DELIVERY_STAGES: DeliveryStage[] = [
  {
    number: '01',
    title: 'Discover',
    summary: 'Understand business objectives, challenges and opportunities.',
    details: 'Audit current digital presence, marketing channels, workflows, and technical constraints.',
  },
  {
    number: '02',
    title: 'Strategize',
    summary: 'Develop a practical digital and technology roadmap.',
    details: 'Sequence priorities across acquisition, web architecture, CRM, and automation.',
  },
  {
    number: '03',
    title: 'Build',
    summary: 'Design, develop and implement scalable solutions.',
    details: 'Launch campaigns, engineer software platforms, and deploy connected AI workflows.',
  },
  {
    number: '04',
    title: 'Optimize & Scale',
    summary: 'Measure performance, improve outcomes and support continuous growth.',
    details: 'Track real signals, refine conversion paths, and expand winning systems methodically.',
  },
];

export interface IndustryItem {
  id: string;
  name: string;
  focus: string;
  capabilities: string[];
  description: string;
  image: string;
  imageAlt: string;
}

export const INDUSTRIES: IndustryItem[] = [
  {
    id: 'healthcare',
    name: 'Healthcare',
    focus: 'Patient Acquisition & Intake Automation',
    capabilities: ['Local SEO', 'Appointment Funnels', 'WhatsApp Reminders', 'Patient Portals'],
    description:
      'Help clinics, hospitals, and wellness providers build trusted search visibility while simplifying appointment scheduling and patient follow-ups.',
    image: '/images/industries/healthcare.jpg',
    imageAlt: 'Healthcare professional working on a laptop beside a stethoscope representing digital clinic systems',
  },
  {
    id: 'real-estate',
    name: 'Real Estate',
    focus: 'Qualified Buyer Pipeline & CRM',
    capabilities: ['Performance Ads', 'Lead Qualification Bots', 'Custom CRM', 'WhatsApp Follow-up'],
    description:
      'Capture high-intent property inquiries, automate immediate response and site-visit booking, and manage long sales cycles in one unified pipeline.',
    image: '/images/industries/real-estate.jpg',
    imageAlt: 'Modern architectural luxury villa illuminated at twilight',
  },
  {
    id: 'ecommerce',
    name: 'E-commerce & Retail',
    focus: 'Storefronts, Acquisition & Retention',
    capabilities: ['Storefront Engineering', 'Meta & Google Ads', 'SEO & GEO', 'Order Automation'],
    description:
      'Pair fast, conversion-focused online stores with full-funnel paid acquisition and automated customer support across web and messaging.',
    image: '/images/industries/ecommerce.jpg',
    imageAlt: 'Contemporary retail boutique interior displaying curated apparel and merchandise',
  },
  {
    id: 'education',
    name: 'Education',
    focus: 'Admissions & Learner Engagement',
    capabilities: ['Search & Paid Campaigns', 'Inquiry Chatbots', 'Enrollment CRM', 'Web Portals'],
    description:
      'Support institutions and edtech platforms with steady enrollment demand, automated counselor routing, and responsive admission workflows.',
    image: '/images/industries/education.jpg',
    imageAlt: 'University students collaborating with laptops inside a bright modern library',
  },
  {
    id: 'manufacturing',
    name: 'Manufacturing',
    focus: 'B2B Visibility & Operational Systems',
    capabilities: ['B2B SEO', 'Corporate Websites', 'Distributor Portals', 'Process Automation'],
    description:
      'Modernize industrial brands online, streamline dealer and RFQ inquiries, and replace disconnected spreadsheets with custom software workflows.',
    image: '/images/industries/manufacturing.jpg',
    imageAlt: 'Engineer operating a laptop next to automated hardware assembly equipment on a factory floor',
  },
  {
    id: 'hospitality',
    name: 'Hospitality',
    focus: 'Direct Bookings & Guest Experience',
    capabilities: ['Local SEO', 'Booking Experiences', 'WhatsApp Concierge', 'Paid Campaigns'],
    description:
      'Grow direct reservations, reduce reliance on third-party portals, and automate pre-arrival and guest assistance conversations.',
    image: '/images/industries/hospitality.jpg',
    imageAlt: 'Warm sunset view of a boutique resort poolside lounge and timber pavilion',
  },
  {
    id: 'fmcg',
    name: 'Food & FMCG',
    focus: 'Brand Demand & Trade Enablement',
    capabilities: ['Social & Performance Media', 'D2C Storefronts', 'Campaign Pages', 'Retail Ops'],
    description:
      'Drive brand discovery, support D2C commerce growth, and streamline distributor communication across regional and international markets.',
    image: '/images/industries/fmcg.jpg',
    imageAlt: 'Organized fresh grocery and produce retail display representing food and FMCG brands',
  },
  {
    id: 'professional-services',
    name: 'Professional Services',
    focus: 'Authority Search & Client Pipelines',
    capabilities: ['SEO & GEO', 'Conversion Websites', 'CRM Pipelines', 'Proposal Automation'],
    description:
      'Position consultancies, legal firms, and B2B advisors credibly online while organizing inbound discovery calls and client onboarding.',
    image: '/images/industries/professional-services.jpg',
    imageAlt: 'Advisory team leading a strategy planning session with laptops and project board',
  },
  {
    id: 'logistics',
    name: 'Logistics',
    focus: 'Tracking Workflows & B2B Growth',
    capabilities: ['Web Applications', 'Inquiry Automation', 'Process Workflows', 'Digital Presence'],
    description:
      'Connect customer status inquiries, quote requests, and back-office coordination through clean web platforms and automated messaging.',
    image: '/images/industries/logistics.jpg',
    imageAlt: 'Modern fulfillment warehouse with organized shelving racks and shipping bins',
  },
  {
    id: 'startups',
    name: 'Startups',
    focus: 'Launch Velocity & Product Foundations',
    capabilities: ['MVP & SaaS Builds', 'UI/UX Design', 'Go-To-Market Growth', 'AI Integrations'],
    description:
      'Move cleanly from product concept to market-ready web platform with integrated acquisition and automation from day one.',
    image: '/images/industries/startups.jpg',
    imageAlt: 'Startup software team collaborating around laptops in a modern workspace',
  },
];

export interface AiSolutionItem {
  number: string;
  title: string;
  description: string;
  tag: string;
}

export const AI_SOLUTIONS: AiSolutionItem[] = [
  {
    number: '01',
    title: 'AI Agent Development',
    description:
      'Custom AI agents engineered to retrieve internal knowledge, assist teams, execute multi-step tasks, and route exceptions safely.',
    tag: 'Autonomous Assistance',
  },
  {
    number: '02',
    title: 'AI Workflow Automation',
    description:
      'Connect forms, CRMs, email, sheets, and internal APIs so repetitive multi-app processes execute reliably without manual copy-paste.',
    tag: 'Process Orchestration',
  },
  {
    number: '03',
    title: 'WhatsApp AI Chatbots',
    description:
      'Automated, context-aware WhatsApp conversations for instant inquiry handling, lead qualification, scheduling, and support.',
    tag: 'Conversational AI',
  },
  {
    number: '04',
    title: 'Intelligent CRM Automation',
    description:
      'Automate pipeline updates, follow-up nudges, activity summaries, and customer segmentation inside custom or existing CRMs.',
    tag: 'Revenue Operations',
  },
  {
    number: '05',
    title: 'AI-Powered Lead Management',
    description:
      'Capture, enrich, categorize, and prioritize inbound leads the moment they arrive so sales teams focus on high-intent conversations.',
    tag: 'Speed to Lead',
  },
  {
    number: '06',
    title: 'Business Process Automation',
    description:
      'Standardize onboarding, approvals, ticketing, invoicing triggers, and reporting across departments to cut operational drag.',
    tag: 'Operational Scale',
  },
];

export interface ImpactMetric {
  id: string;
  label: string;
  value: string; // Keep null/placeholder unless verified company data is provided.
  note: string;
}

// IMPORTANT: Do not invent company statistics. Replace placeholders with verified figures only.
export const IMPACT_METRICS: ImpactMetric[] = [
  {
    id: 'projects',
    label: 'Projects Delivered',
    value: '—',
    note: 'Verified count to be added',
  },
  {
    id: 'clients',
    label: 'Clients Served',
    value: '—',
    note: 'Verified count to be added',
  },
  {
    id: 'industries',
    label: 'Industries Supported',
    value: '—',
    note: 'Verified count to be added',
  },
  {
    id: 'automations',
    label: 'Automation Solutions Developed',
    value: '—',
    note: 'Verified count to be added',
  },
];

export interface WhyChooseItem {
  number: string;
  title: string;
  description: string;
}

export const WHY_CHOOSE_ITEMS: WhyChooseItem[] = [
  {
    number: '01',
    title: 'Marketing Expertise',
    description: 'Grounded in 8 years of hands-on digital marketing leadership driving search and paid acquisition.',
  },
  {
    number: '02',
    title: 'Technology-Driven Solutions',
    description: 'Clean web engineering, custom applications, and integrations built to support commercial goals.',
  },
  {
    number: '03',
    title: 'AI-First Approach',
    description: 'Thoughtful automation embedded into real workflows—never bolted on as a novelty.',
  },
  {
    number: '04',
    title: 'Integrated Service Delivery',
    description: 'Marketing, engineering, and automation work as one team so nothing breaks across vendor handoffs.',
  },
  {
    number: '05',
    title: 'Business-Focused Strategy',
    description: 'Every recommendation starts from buyer behavior, operational friction, and practical ROI logic.',
  },
  {
    number: '06',
    title: 'Transparent Communication',
    description: 'Direct clarity on scope, timelines, trade-offs, and progress—with zero vanity reporting.',
  },
  {
    number: '07',
    title: 'Scalable Solutions',
    description: 'Foundations structured so campaigns, software modules, and automations grow as demand rises.',
  },
  {
    number: '08',
    title: 'Long-Term Partnership',
    description: 'Continued iteration and strategic guidance aligned to the next stage of your business.',
  },
];

export const PORTFOLIO_CATEGORIES = [
  'All',
  'Websites',
  'Digital Marketing',
  'Software Applications',
  'AI Automation',
  'UI/UX Design',
] as const;

export type PortfolioCategory = (typeof PORTFOLIO_CATEGORIES)[number];

export interface PortfolioItem {
  id: string;
  index: string;
  title: string;
  scopeLabel: string;
  industry: string;
  category: Exclude<PortfolioCategory, 'All'>;
  summary: string;
  deliverables: string[];
  image: string;
  imageAlt: string;
  isPlaceholder: boolean;
}

// Real photography showcasing each core practice — zero fabricated clients or metrics.
export const PORTFOLIO_ITEMS: PortfolioItem[] = [
  {
    id: 'websites-corporate',
    index: '01',
    title: 'Corporate Website Engineering',
    scopeLabel: 'Verified case studies shared on request',
    industry: 'Multi-Sector',
    category: 'Websites',
    summary:
      'High-speed, mobile-first corporate websites built with clean architecture, technical SEO foundations, and clear conversion journeys.',
    deliverables: ['Responsive Frontend Build', 'Technical SEO Structure', 'CMS & Lead Capture'],
    image: '/images/portfolio/web-dev-desk.jpg',
    imageAlt: 'Developer workspace showing website code on a laptop beside an external display',
    isPlaceholder: false,
  },
  {
    id: 'digital-marketing-analytics',
    index: '02',
    title: 'SEO, GEO & Performance Marketing',
    scopeLabel: 'Verified campaign insights shared on request',
    industry: 'Growth & Demand',
    category: 'Digital Marketing',
    summary:
      'Data-led search visibility, AI search optimization (GEO), and disciplined Google and Meta Ads built for measurable pipeline quality.',
    deliverables: ['SEO & GEO Optimization', 'Paid Search & Social', 'Conversion Analytics'],
    image: '/images/portfolio/saas-dashboard.jpg',
    imageAlt: 'Analytics dashboard showing web performance, session trends, and conversion metrics on a laptop screen',
    isPlaceholder: false,
  },
  {
    id: 'software-crm-platforms',
    index: '03',
    title: 'Custom Web & CRM Platforms',
    scopeLabel: 'Architecture walkthroughs shared on request',
    industry: 'Operations & SaaS',
    category: 'Software Applications',
    summary:
      'Tailored internal tools, client portals, and CRM systems built around how your team actually sells, collaborates, and delivers.',
    deliverables: ['Custom CRM Pipelines', 'Role-Based Web Apps', 'API & Third-Party Sync'],
    image: '/images/portfolio/team-automation.jpg',
    imageAlt: 'Software engineering team collaborating on laptops around a studio table',
    isPlaceholder: false,
  },
  {
    id: 'ecommerce-storefronts',
    index: '04',
    title: 'E-commerce Storefronts',
    scopeLabel: 'Verified store examples shared on request',
    industry: 'Retail & D2C',
    category: 'Websites',
    summary:
      'Frictionless online stores designed for fast product discovery, trusted mobile checkout, and integrated retention workflows.',
    deliverables: ['Storefront Development', 'Payment & Order Flows', 'Retention Integration'],
    image: '/images/portfolio/ecommerce-store.jpg',
    imageAlt: 'Customer holding a payment card while completing an online checkout on a laptop',
    isPlaceholder: false,
  },
  {
    id: 'ai-workflow-automation',
    index: '05',
    title: 'AI Agent & Workflow Automation',
    scopeLabel: 'Live workflow demos shared on request',
    industry: 'Sales & Support',
    category: 'AI Automation',
    summary:
      'Mapped end-to-end automation for WhatsApp inquiries, AI lead qualification, CRM updates, and repetitive operational handoffs.',
    deliverables: ['WhatsApp AI Chatbots', 'Lead Routing Flows', 'Workflow Orchestration'],
    image: '/images/portfolio/strategy-team.jpg',
    imageAlt: 'Two digital strategists mapping user journeys and automation workflows on a whiteboard in red marker',
    isPlaceholder: false,
  },
  {
    id: 'uiux-design-systems',
    index: '06',
    title: 'Product UI/UX & Design Systems',
    scopeLabel: 'Design reviews shared on request',
    industry: 'Digital Products',
    category: 'UI/UX Design',
    summary:
      'Human-crafted wireframes, interactive prototypes, and scalable interface systems built for clarity, consistency, and usability.',
    deliverables: ['Wireframing & Flows', 'Interactive Prototypes', 'Component Systems'],
    image: '/images/portfolio/uiux-wireframe.jpg',
    imageAlt: 'Designer sketching mobile interface wireframes by hand on a tablet with a stylus at a wooden desk',
    isPlaceholder: false,
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'services',
    question: 'What services does DigitalZenX provide?',
    answer:
      'DigitalZenX delivers three integrated pillars: Digital Marketing (SEO, Local SEO, GEO / AI search optimization, Google Ads, Meta Ads, social media marketing, lead generation, and CRO), Software Development (websites, e-commerce, custom software, SaaS, CRM systems, and UI/UX design), and AI & Business Automation (AI agents, chatbots, WhatsApp automation, and workflow orchestration).',
  },
  {
    id: 'international',
    question: 'Do you provide international digital marketing services?',
    answer:
      'Yes. While DigitalZenX is founded in India, we partner with ambitious businesses across India and international markets, adapting search strategy, paid acquisition, and messaging to each target region and audience.',
  },
  {
    id: 'custom-software',
    question: 'Do you develop custom software?',
    answer:
      'Yes. We architect and build custom web applications, internal tools, client portals, e-commerce platforms, and SaaS products tailored to your operational workflows and long-term scalability requirements.',
  },
  {
    id: 'ai-chatbots',
    question: 'Can you build AI chatbots?',
    answer:
      'Yes. We build practical, business-specific AI chatbots connected to your approved knowledge sources to handle common questions, qualify inbound leads, capture context, and smoothly escalate conversations to human teams.',
  },
  {
    id: 'whatsapp-automation',
    question: 'Do you provide WhatsApp automation?',
    answer:
      'Yes. We design and implement WhatsApp automation workflows covering instant lead response, qualification sequences, appointment reminders, follow-up messaging, and CRM syncing.',
  },
  {
    id: 'custom-crm',
    question: 'Can you develop custom CRM systems?',
    answer:
      'Yes. Whether you need a tailored CRM built around a unique sales process or intelligent automation integrated into your existing CRM stack, we design systems that unify lead tracking, follow-ups, and team visibility.',
  },
  {
    id: 'startups-enterprises',
    question: 'Do you work with startups and enterprises?',
    answer:
      'Yes. We work with growth-stage startups launching their digital foundation as well as established businesses and enterprise teams modernizing marketing, software systems, and operational workflows.',
  },
  {
    id: 'start-project',
    question: 'How can I start a project with DigitalZenX?',
    answer:
      'Click "Start a Project" or "Talk to an Expert" to share your goals, current challenges, and timeline. We will schedule a focused discovery conversation to understand your priorities and outline a practical roadmap.',
  },
];
