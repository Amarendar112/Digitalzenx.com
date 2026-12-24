export interface ServiceNavTarget {
  serviceId: string;
  cardId: 'digital-marketing' | 'software-engineering' | 'ai-automation';
  highlightedItems?: readonly string[];
}

export const SERVICE_NAV_TARGETS: Record<string, ServiceNavTarget> = {
  'digital-marketing': {
    serviceId: 'digital-marketing',
    cardId: 'digital-marketing',
  },
  'seo-geo': {
    serviceId: 'seo-geo',
    cardId: 'digital-marketing',
    highlightedItems: ['SEO', 'Local SEO', 'GEO / AI Search Optimization'],
  },
  'performance-marketing': {
    serviceId: 'performance-marketing',
    cardId: 'digital-marketing',
    highlightedItems: [
      'Google Ads',
      'Meta Ads',
      'Lead Generation',
      'Conversion Optimization',
    ],
  },
  'software-development': {
    serviceId: 'software-development',
    cardId: 'software-engineering',
  },
  'software-engineering': {
    serviceId: 'software-engineering',
    cardId: 'software-engineering',
  },
  'website-development': {
    serviceId: 'website-development',
    cardId: 'software-engineering',
    highlightedItems: ['Website Development', 'E-commerce Development'],
  },
  'ai-automation': {
    serviceId: 'ai-automation',
    cardId: 'ai-automation',
  },
  'crm-development': {
    serviceId: 'crm-development',
    cardId: 'software-engineering',
    highlightedItems: ['CRM Solutions'],
  },
};

export function resolveServiceTarget(hashOrId: string): ServiceNavTarget | undefined {
  const cleanId = hashOrId.replace(/^#/, '');
  return SERVICE_NAV_TARGETS[cleanId];
}

export function scrollToCapabilityCard(
  cardId: string,
  behavior: ScrollBehavior = 'smooth',
  headerEl?: HTMLElement | null,
): boolean {
  const target = document.getElementById(cardId);
  if (!target) return false;

  const header =
    headerEl ?? (document.querySelector('.site-header') as HTMLElement | null);
  const headerHeight = header?.getBoundingClientRect().height ?? 74;
  const rect = target.getBoundingClientRect();
  const availableHeight = window.innerHeight - headerHeight;
  const gap =
    rect.height < availableHeight
      ? Math.max(16, Math.min(32, Math.floor((availableHeight - rect.height) / 2)))
      : 16;

  const top = Math.max(0, rect.top + window.scrollY - (headerHeight + gap));
  window.scrollTo({ top, behavior });
  return true;
}
