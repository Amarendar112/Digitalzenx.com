export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Proposal Sent'
  | 'Won'
  | 'Lost';

export type LeadPriority = 'Low' | 'Medium' | 'High';

export const LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Won',
  'Lost',
];

export const LEAD_SOURCES = [
  { id: 'all', label: 'All Sources' },
  { id: 'meta_ads', label: 'Meta Ads (FB/IG)' },
  { id: 'google_ads', label: 'Google Ads' },
  { id: 'linkedin_ads', label: 'LinkedIn Ads' },
  { id: 'website', label: 'Website Form' },
  { id: 'growth_audit', label: 'Growth Audit' },
  { id: 'other_ads', label: 'Other Ads' },
  { id: 'manual', label: 'Manual Entry' },
];

export interface CrmUser {
  id: string;
  username: string;
  displayName: string;
  role: 'admin' | 'member';
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface CrmLead {
  id: string;
  externalId: string | null;
  name: string;
  email: string;
  phone: string;
  company: string;
  service: string;
  source: string;
  campaign: string;
  adset: string;
  adName: string;
  formName: string;
  status: LeadStatus;
  priority: LeadPriority;
  dealValue: number;
  assignedTo: string;
  followUpDate: string;
  message: string;
  createdAt: string;
  updatedAt: string;
}

export interface CrmActivity {
  id: string;
  leadId: string;
  actor: string;
  activityType: 'note' | 'call' | 'email' | 'whatsapp' | 'status' | 'system';
  body: string;
  createdAt: string;
}

export interface CrmDashboardData {
  kpis: {
    totalLeads: number;
    newLeads: number;
    contactedLeads: number;
    qualifiedLeads: number;
    proposalLeads: number;
    wonLeads: number;
    lostLeads: number;
    wonValue: number;
    pipelineValue: number;
    conversionRate: number;
    completedAudits: number;
    websiteInquiries: number;
  };
  bySource: { source: string; count: number }[];
  recentLeads: CrmLead[];
}

export interface CrmAuditItem {
  id: string;
  url: string;
  overallScore: number | null;
  seoScore: number | null;
  mobileScore: number | null;
  desktopScore: number | null;
  securityStatus: string;
  createdAt: string;
}

export interface CrmIntegrationItem {
  id: string;
  name: string;
  webhookUrl: string;
  connected: boolean;
  requiredSecrets: string[];
}

export interface CrmWebhookLog {
  id: string;
  source: string;
  status: string;
  summary: string;
  receivedAt: string;
}
