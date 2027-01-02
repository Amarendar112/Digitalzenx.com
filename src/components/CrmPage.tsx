import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  Copy,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Kanban,
  LayoutDashboard,
  List,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  TrendingUp,
  UserPlus,
  Users,
  Webhook,
  X,
} from 'lucide-react';
import {
  LEAD_SOURCES,
  LEAD_STATUSES,
  type CrmActivity,
  type CrmAuditItem,
  type CrmDashboardData,
  type CrmIntegrationItem,
  type CrmLead,
  type CrmUser,
  type CrmWebhookLog,
  type LeadPriority,
  type LeadStatus,
} from '../types/crm';
import {
  CrmApiError,
  crmApi,
  exportLeadsCsv,
  getCrmToken,
  setCrmToken,
} from '../utils/crmClient';
import { BrandLogo } from './BrandLogo';
import '../styles/crm.css';

type CrmTab = 'dashboard' | 'leads' | 'audits' | 'integrations' | 'settings';

interface CrmPageProps {
  onBackHome: () => void;
}

const SOURCE_LABELS: Record<string, string> = {
  meta_ads: 'Meta Ads',
  google_ads: 'Google Ads',
  linkedin_ads: 'LinkedIn Ads',
  website: 'Website Form',
  growth_audit: 'Growth Audit',
  other_ads: 'Other Ads',
  manual: 'Manual',
};

function formatSource(source: string): string {
  return SOURCE_LABELS[source] ?? source.replace(/_/g, ' ');
}

function formatDate(raw: string): string {
  if (!raw) return '—';
  const d = new Date(raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function cleanPhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

export function CrmPage({ onBackHome }: CrmPageProps) {
  const [booting, setBooting] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<CrmUser | null>(null);
  const [activeTab, setActiveTab] = useState<CrmTab>('dashboard');
  const [toast, setToast] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Auth form
  const [authUser, setAuthUser] = useState('');
  const [authDisplay, setAuthDisplay] = useState('');
  const [authPass, setAuthPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authErr, setAuthErr] = useState('');

  // Data
  const [dashboard, setDashboard] = useState<CrmDashboardData | null>(null);
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [leadsView, setLeadsView] = useState<'table' | 'kanban'>('table');
  const [leadSearch, setLeadSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterSource, setFilterSource] = useState('all');
  const [audits, setAudits] = useState<CrmAuditItem[]>([]);
  const [integrations, setIntegrations] = useState<CrmIntegrationItem[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<CrmWebhookLog[]>([]);
  const [teamUsers, setTeamUsers] = useState<CrmUser[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Lead detail drawer
  const [selectedLead, setSelectedLead] = useState<CrmLead | null>(null);
  const [leadActivities, setLeadActivities] = useState<CrmActivity[]>([]);
  const [activityType, setActivityType] = useState<CrmActivity['activityType']>('note');
  const [activityBody, setActivityBody] = useState('');
  const [savingLead, setSavingLead] = useState(false);

  // Add lead modal
  const [addOpen, setAddOpen] = useState(false);
  const [newLead, setNewLead] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    service: 'Digital Marketing',
    source: 'manual',
    campaign: '',
    priority: 'Medium' as LeadPriority,
    dealValue: '',
    followUpDate: '',
    message: '',
  });

  // Settings forms
  const [curPass, setCurPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [newTeam, setNewTeam] = useState({
    username: '',
    displayName: '',
    password: '',
    role: 'member' as 'admin' | 'member',
  });

  const notify = useCallback((text: string, kind: 'ok' | 'err' = 'ok') => {
    setToast({ text, kind });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3600);
  }, []);

  // Mark /crm strictly noindex, nofollow
  useEffect(() => {
    const prevTitle = document.title;
    document.title = 'DigitalZenX CRM — Private Dashboard';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.title = prevTitle;
      meta.remove();
    };
  }, []);

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof CrmApiError && err.status === 401) {
      setCrmToken('');
      setUser(null);
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        if (getCrmToken()) {
          const me = await crmApi.me();
          if (active) setUser(me.user);
        } else {
          const status = await crmApi.authStatus();
          if (active) setNeedsSetup(status.needsSetup);
        }
      } catch {
        setCrmToken('');
        try {
          const status = await crmApi.authStatus();
          if (active) setNeedsSetup(status.needsSetup);
        } catch {
          // ignore
        }
      } finally {
        if (active) setBooting(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, []);

  const loadTabData = useCallback(
    async (tab: CrmTab) => {
      if (!user) return;
      setLoadingData(true);
      try {
        if (tab === 'dashboard') {
          const data = await crmApi.getDashboard();
          setDashboard(data);
        } else if (tab === 'leads') {
          const data = await crmApi.getLeads({
            q: leadSearch,
            status: filterStatus,
            source: filterSource,
          });
          setLeads(data.leads);
        } else if (tab === 'audits') {
          const data = await crmApi.getAudits();
          setAudits(data.audits);
        } else if (tab === 'integrations') {
          const data = await crmApi.getIntegrations();
          setIntegrations(data.integrations);
          setWebhookLogs(data.logs);
        } else if (tab === 'settings' && user.role === 'admin') {
          const data = await crmApi.getUsers();
          setTeamUsers(data.users);
        }
      } catch (err) {
        if (!handleAuthError(err)) {
          notify(err instanceof Error ? err.message : 'Failed to load CRM data.', 'err');
        }
      } finally {
        setLoadingData(false);
      }
    },
    [user, leadSearch, filterStatus, filterSource, handleAuthError, notify],
  );

  useEffect(() => {
    if (user) {
      void loadTabData(activeTab);
    }
  }, [user, activeTab, loadTabData]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthErr('');
    setAuthBusy(true);
    try {
      const res = needsSetup
        ? await crmApi.setup({
            username: authUser.trim(),
            displayName: authDisplay.trim() || authUser.trim(),
            password: authPass,
          })
        : await crmApi.login({ username: authUser.trim(), password: authPass });
      setCrmToken(res.token);
      setUser(res.user);
      setNeedsSetup(false);
      setAuthPass('');
      notify(needsSetup ? 'Admin account created!' : `Welcome back, ${res.user.displayName}!`);
    } catch (err) {
      setAuthErr(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = async () => {
    try {
      await crmApi.logout();
    } catch {
      // ignore
    }
    setCrmToken('');
    setUser(null);
    setSelectedLead(null);
    setActiveTab('dashboard');
  };

  const openLeadDetail = async (lead: CrmLead) => {
    setSelectedLead(lead);
    setLeadActivities([]);
    try {
      const data = await crmApi.getLeadDetail(lead.id);
      setSelectedLead(data.lead);
      setLeadActivities(data.activities);
    } catch (err) {
      if (!handleAuthError(err)) {
        notify('Could not load activity history.', 'err');
      }
    }
  };

  const handleUpdateLead = async (id: string, patch: Partial<CrmLead>) => {
    setSavingLead(true);
    try {
      const res = await crmApi.updateLead(id, patch);
      setLeads((prev) => prev.map((l) => (l.id === id ? res.lead : l)));
      if (selectedLead?.id === id) {
        setSelectedLead(res.lead);
        const detail = await crmApi.getLeadDetail(id);
        setLeadActivities(detail.activities);
      }
      notify('Lead updated.');
    } catch (err) {
      if (!handleAuthError(err)) notify(err instanceof Error ? err.message : 'Update failed.', 'err');
    } finally {
      setSavingLead(false);
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!window.confirm('Delete this lead permanently?')) return;
    try {
      await crmApi.deleteLead(id);
      setLeads((prev) => prev.filter((l) => l.id !== id));
      if (selectedLead?.id === id) setSelectedLead(null);
      notify('Lead deleted.');
    } catch (err) {
      if (!handleAuthError(err)) notify('Delete failed.', 'err');
    }
  };

  const handleAddActivity = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !activityBody.trim()) return;
    try {
      const res = await crmApi.addActivity(selectedLead.id, activityType, activityBody.trim());
      setLeadActivities((prev) => [res.activity, ...prev]);
      setActivityBody('');
      notify('Activity logged.');
    } catch (err) {
      if (!handleAuthError(err)) notify('Could not add activity.', 'err');
    }
  };

  const handleCreateLead = async (e: FormEvent) => {
    e.preventDefault();
    if (!newLead.name.trim()) return;
    try {
      const res = await crmApi.createLead({
        ...newLead,
        dealValue: Number(newLead.dealValue) || 0,
      });
      setLeads((prev) => [res.lead, ...prev]);
      setAddOpen(false);
      setNewLead({
        name: '',
        email: '',
        phone: '',
        company: '',
        service: 'Digital Marketing',
        source: 'manual',
        campaign: '',
        priority: 'Medium',
        dealValue: '',
        followUpDate: '',
        message: '',
      });
      notify('New lead added.');
    } catch (err) {
      if (!handleAuthError(err)) notify(err instanceof Error ? err.message : 'Could not add lead.', 'err');
    }
  };

  const handleImportInquiries = async () => {
    try {
      const res = await crmApi.importInquiries();
      notify(`Imported ${res.imported} website inquir${res.imported === 1 ? 'y' : 'ies'}.`);
      await loadTabData('leads');
    } catch (err) {
      if (!handleAuthError(err)) notify('Import failed.', 'err');
    }
  };

  const handleConvertAudit = async (auditId: string) => {
    try {
      const res = await crmApi.convertAudit(auditId);
      notify(res.duplicate ? 'Audit already exists in CRM Leads.' : 'Converted audit to CRM Lead!');
    } catch (err) {
      if (!handleAuthError(err)) notify('Conversion failed.', 'err');
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const res = await crmApi.changePassword(curPass, nextPass);
      setCurPass('');
      setNextPass('');
      notify(res.message);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Password update failed.', 'err');
    }
  };

  const handleCreateTeamUser = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await crmApi.createUser(newTeam);
      setNewTeam({ username: '', displayName: '', password: '', role: 'member' });
      notify('Team member account created.');
      await loadTabData('settings');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not create user.', 'err');
    }
  };

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
      notify('Webhook URL copied!');
    } catch {
      notify('Copy failed — please select and copy manually.', 'err');
    }
  };

  const maxSourceCount = useMemo(() => {
    return Math.max(1, ...(dashboard?.bySource.map((s) => s.count) ?? [1]));
  }, [dashboard]);

  if (booting) {
    return (
      <div className="crm-auth-shell">
        <div className="crm-boot-card">
          <span className="crm-logo-chip">
            <BrandLogo />
          </span>
          <p>Loading private CRM…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="crm-auth-shell">
        <div className="crm-auth-card">
          <div className="crm-auth-brand">
            <span className="crm-logo-chip">
              <BrandLogo />
            </span>
            <span className="crm-private-badge">
              <Lock size={12} aria-hidden="true" />
              Private CRM
            </span>
          </div>

          <h1>{needsSetup ? 'Create Admin Account' : 'Sign in to DigitalZenX CRM'}</h1>
          <p className="crm-auth-sub">
            {needsSetup
              ? 'One-time setup. Once created, public setup locks permanently and only signed-in team members can access your leads.'
              : 'Manage website inquiries, Meta Ads, Google Ads, LinkedIn Ads, and Growth Engine audits.'}
          </p>

          <form className="crm-auth-form" onSubmit={handleAuthSubmit}>
            <label>
              <span>Username</span>
              <input
                type="text"
                autoComplete="username"
                required
                value={authUser}
                onChange={(e) => setAuthUser(e.target.value)}
                placeholder="e.g. yelender"
              />
            </label>

            {needsSetup && (
              <label>
                <span>Display Name</span>
                <input
                  type="text"
                  required
                  value={authDisplay}
                  onChange={(e) => setAuthDisplay(e.target.value)}
                  placeholder="Yelender Jalthari"
                />
              </label>
            )}

            <label>
              <span>Password</span>
              <div className="crm-pass-wrap">
                <input
                  type={showPass ? 'text' : 'password'}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  required
                  value={authPass}
                  onChange={(e) => setAuthPass(e.target.value)}
                  placeholder={needsSetup ? 'Min 10 chars (Aa1...)' : 'Enter password'}
                />
                <button
                  type="button"
                  className="crm-pass-toggle"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {authErr && <p className="crm-auth-error">{authErr}</p>}

            <button type="submit" className="crm-btn-primary" disabled={authBusy}>
              {authBusy ? 'Please wait…' : needsSetup ? 'Create Admin & Enter CRM' : 'Sign In'}
            </button>
          </form>

          <button type="button" className="crm-back-link" onClick={onBackHome}>
            ← Back to digitalzenx.com
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="crm-shell">
      {/* Sidebar */}
      <aside className="crm-sidebar">
        <div className="crm-sidebar-top">
          <span className="crm-logo-chip">
            <BrandLogo />
          </span>
          <span className="crm-private-badge">
            <ShieldCheck size={12} aria-hidden="true" />
            Private Workspace
          </span>
        </div>

        <nav className="crm-nav" aria-label="CRM Navigation">
          <button
            type="button"
            className={activeTab === 'dashboard' ? 'is-active' : ''}
            onClick={() => setActiveTab('dashboard')}
          >
            <LayoutDashboard size={17} /> <span>Dashboard</span>
          </button>
          <button
            type="button"
            className={activeTab === 'leads' ? 'is-active' : ''}
            onClick={() => setActiveTab('leads')}
          >
            <Users size={17} /> <span>Pipeline &amp; Leads</span>
          </button>
          <button
            type="button"
            className={activeTab === 'audits' ? 'is-active' : ''}
            onClick={() => setActiveTab('audits')}
          >
            <BarChart3 size={17} /> <span>Website Audits</span>
          </button>
          <button
            type="button"
            className={activeTab === 'integrations' ? 'is-active' : ''}
            onClick={() => setActiveTab('integrations')}
          >
            <Webhook size={17} /> <span>Ad Integrations</span>
          </button>
          <button
            type="button"
            className={activeTab === 'settings' ? 'is-active' : ''}
            onClick={() => setActiveTab('settings')}
          >
            <Settings size={17} /> <span>Team &amp; Settings</span>
          </button>
        </nav>

        <div className="crm-sidebar-foot">
          <div className="crm-user-chip">
            <strong>{user.displayName}</strong>
            <span>
              @{user.username} · {user.role}
            </span>
          </div>
          <button type="button" className="crm-foot-btn" onClick={onBackHome}>
            <Globe size={15} /> <span>View Website</span>
          </button>
          <button type="button" className="crm-foot-btn is-danger" onClick={() => void handleLogout()}>
            <LogOut size={15} /> <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="crm-main">
        {toast && (
          <div className={`crm-toast ${toast.kind === 'err' ? 'is-err' : ''}`} role="status">
            {toast.text}
          </div>
        )}

        {/* TAB: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <section className="crm-section">
            <header className="crm-head">
              <div>
                <p className="crm-eyebrow">Overview</p>
                <h1>CRM Dashboard</h1>
              </div>
              <div className="crm-head-actions">
                <button
                  type="button"
                  className="crm-btn-ghost"
                  onClick={() => void loadTabData('dashboard')}
                >
                  <RefreshCw size={15} className={loadingData ? 'crm-spin' : ''} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  className="crm-btn-primary"
                  onClick={() => {
                    setActiveTab('leads');
                    setAddOpen(true);
                  }}
                >
                  <Plus size={15} /> <span>Add Lead</span>
                </button>
              </div>
            </header>

            <div className="crm-kpi-grid">
              <div className="crm-kpi">
                <span>Total Leads</span>
                <strong>{dashboard?.kpis.totalLeads ?? 0}</strong>
              </div>
              <div className="crm-kpi is-red">
                <span>New Leads</span>
                <strong>{dashboard?.kpis.newLeads ?? 0}</strong>
              </div>
              <div className="crm-kpi">
                <span>Qualified / Proposal</span>
                <strong>
                  {(dashboard?.kpis.qualifiedLeads ?? 0) + (dashboard?.kpis.proposalLeads ?? 0)}
                </strong>
              </div>
              <div className="crm-kpi is-green">
                <span>Won Deals</span>
                <strong>
                  {dashboard?.kpis.wonLeads ?? 0} ({dashboard?.kpis.conversionRate ?? 0}%)
                </strong>
              </div>
              <div className="crm-kpi">
                <span>Active Pipeline</span>
                <strong>{formatInr(dashboard?.kpis.pipelineValue ?? 0)}</strong>
              </div>
              <div className="crm-kpi">
                <span>Won Revenue</span>
                <strong>{formatInr(dashboard?.kpis.wonValue ?? 0)}</strong>
              </div>
              <div className="crm-kpi">
                <span>Website Inquiries</span>
                <strong>{dashboard?.kpis.websiteInquiries ?? 0}</strong>
              </div>
              <div className="crm-kpi">
                <span>Completed Audits</span>
                <strong>{dashboard?.kpis.completedAudits ?? 0}</strong>
              </div>
            </div>

            <div className="crm-dash-grid">
              <div className="crm-panel">
                <div className="crm-panel-head">
                  <h2>
                    <TrendingUp size={16} /> Leads by Source
                  </h2>
                </div>
                {dashboard && dashboard.bySource.length > 0 ? (
                  <div className="crm-bars">
                    {dashboard.bySource.map((item) => (
                      <div key={item.source} className="crm-bar-row">
                        <span className="crm-bar-label">{formatSource(item.source)}</span>
                        <div className="crm-bar-track">
                          <div
                            className="crm-bar-fill"
                            style={{ width: `${Math.max(6, (item.count / maxSourceCount) * 100)}%` }}
                          />
                        </div>
                        <strong>{item.count}</strong>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="crm-empty">
                    No leads yet. Import existing website inquiries or connect Meta/Google/LinkedIn Ads.
                  </p>
                )}
              </div>

              <div className="crm-panel">
                <div className="crm-panel-head">
                  <h2>Recent Leads</h2>
                  <button type="button" className="crm-link-btn" onClick={() => setActiveTab('leads')}>
                    View all →
                  </button>
                </div>
                {dashboard && dashboard.recentLeads.length > 0 ? (
                  <ul className="crm-recent-list">
                    {dashboard.recentLeads.map((lead) => (
                      <li key={lead.id}>
                        <button type="button" onClick={() => void openLeadDetail(lead)}>
                          <div>
                            <strong>{lead.name}</strong>
                            <span>
                              {formatSource(lead.source)} · {formatDate(lead.createdAt)}
                            </span>
                          </div>
                          <span className={`crm-status-pill is-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>
                            {lead.status}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="crm-empty">Leads from ads and your website will appear here instantly.</p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* TAB: LEADS & PIPELINE */}
        {activeTab === 'leads' && (
          <section className="crm-section">
            <header className="crm-head">
              <div>
                <p className="crm-eyebrow">Sales Pipeline</p>
                <h1>Leads &amp; Deals ({leads.length})</h1>
              </div>
              <div className="crm-head-actions">
                <button type="button" className="crm-btn-ghost" onClick={() => void handleImportInquiries()}>
                  <RefreshCw size={14} /> <span>Sync Website Inquiries</span>
                </button>
                <button
                  type="button"
                  className="crm-btn-ghost"
                  onClick={() => exportLeadsCsv(leads)}
                  disabled={leads.length === 0}
                >
                  <Download size={14} /> <span>Export CSV</span>
                </button>
                <button type="button" className="crm-btn-primary" onClick={() => setAddOpen(true)}>
                  <Plus size={15} /> <span>Add Lead</span>
                </button>
              </div>
            </header>

            <div className="crm-toolbar">
              <div className="crm-search-box">
                <Search size={15} />
                <input
                  type="search"
                  placeholder="Search name, email, phone, company, campaign…"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                />
              </div>
              <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)}>
                {LEAD_SOURCES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="all">All Statuses</option>
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <div className="crm-view-toggle" role="group" aria-label="View mode">
                <button
                  type="button"
                  className={leadsView === 'table' ? 'is-active' : ''}
                  onClick={() => setLeadsView('table')}
                  title="Table view"
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  className={leadsView === 'kanban' ? 'is-active' : ''}
                  onClick={() => setLeadsView('kanban')}
                  title="Pipeline board view"
                >
                  <Kanban size={15} />
                </button>
              </div>
            </div>

            {leadsView === 'table' ? (
              <div className="crm-table-wrap">
                <table className="crm-table">
                  <thead>
                    <tr>
                      <th>Lead</th>
                      <th>Contact</th>
                      <th>Source / Campaign</th>
                      <th>Status</th>
                      <th>Priority</th>
                      <th>Value</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="crm-empty-cell">
                          No leads match your filter. Click <strong>Sync Website Inquiries</strong> or{' '}
                          <strong>Add Lead</strong> to get started.
                        </td>
                      </tr>
                    ) : (
                      leads.map((lead) => (
                        <tr key={lead.id} onClick={() => void openLeadDetail(lead)}>
                          <td>
                            <strong>{lead.name}</strong>
                            {lead.company && <div className="crm-muted">{lead.company}</div>}
                          </td>
                          <td>
                            {lead.email && <div>{lead.email}</div>}
                            {lead.phone && <div className="crm-muted">{lead.phone}</div>}
                          </td>
                          <td>
                            <span className="crm-source-tag">{formatSource(lead.source)}</span>
                            {lead.campaign && <div className="crm-muted">{lead.campaign}</div>}
                          </td>
                          <td>
                            <span className={`crm-status-pill is-${lead.status.toLowerCase().replace(/\s+/g, '-')}`}>
                              {lead.status}
                            </span>
                          </td>
                          <td>
                            <span className={`crm-prio-pill is-${lead.priority.toLowerCase()}`}>
                              {lead.priority}
                            </span>
                          </td>
                          <td>{lead.dealValue > 0 ? formatInr(lead.dealValue) : '—'}</td>
                          <td className="crm-muted">{formatDate(lead.createdAt)}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="crm-kanban">
                {LEAD_STATUSES.map((colStatus) => {
                  const colLeads = leads.filter((l) => l.status === colStatus);
                  return (
                    <div key={colStatus} className="crm-kanban-col">
                      <div className="crm-kanban-head">
                        <strong>{colStatus}</strong>
                        <span>{colLeads.length}</span>
                      </div>
                      <div className="crm-kanban-list">
                        {colLeads.map((lead) => (
                          <button
                            key={lead.id}
                            type="button"
                            className="crm-kanban-card"
                            onClick={() => void openLeadDetail(lead)}
                          >
                            <div className="crm-kanban-top">
                              <span className="crm-source-tag">{formatSource(lead.source)}</span>
                              <span className={`crm-prio-pill is-${lead.priority.toLowerCase()}`}>
                                {lead.priority}
                              </span>
                            </div>
                            <strong>{lead.name}</strong>
                            {lead.company && <p>{lead.company}</p>}
                            <div className="crm-kanban-foot">
                              <span>{lead.dealValue > 0 ? formatInr(lead.dealValue) : '—'}</span>
                              <span>{formatDate(lead.createdAt)}</span>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* TAB: WEBSITE AUDITS */}
        {activeTab === 'audits' && (
          <section className="crm-section">
            <header className="crm-head">
              <div>
                <p className="crm-eyebrow">Private Growth Engine History</p>
                <h1>Website Audits ({audits.length})</h1>
              </div>
              <button type="button" className="crm-btn-ghost" onClick={() => void loadTabData('audits')}>
                <RefreshCw size={14} /> <span>Refresh</span>
              </button>
            </header>

            <div className="crm-table-wrap">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Website</th>
                    <th>Overall</th>
                    <th>SEO</th>
                    <th>Mobile</th>
                    <th>Desktop</th>
                    <th>Security</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {audits.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="crm-empty-cell">
                        No completed website audits yet.
                      </td>
                    </tr>
                  ) : (
                    audits.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <a href={a.url} target="_blank" rel="noopener noreferrer" className="crm-ext-link">
                            {a.url.replace(/^https?:\/\/(?:www\.)?/, '').replace(/\/$/, '')}{' '}
                            <ExternalLink size={12} />
                          </a>
                        </td>
                        <td><strong>{a.overallScore ?? '—'}</strong></td>
                        <td>{a.seoScore ?? '—'}</td>
                        <td>{a.mobileScore ?? '—'}</td>
                        <td>{a.desktopScore ?? '—'}</td>
                        <td>{a.securityStatus}</td>
                        <td className="crm-muted">{formatDate(a.createdAt)}</td>
                        <td>
                          <button
                            type="button"
                            className="crm-btn-sm"
                            onClick={() => void handleConvertAudit(a.id)}
                          >
                            Convert to Lead
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB: AD INTEGRATIONS */}
        {activeTab === 'integrations' && (
          <section className="crm-section">
            <header className="crm-head">
              <div>
                <p className="crm-eyebrow">Lead Capture Webhooks</p>
                <h1>Ad Platform Integrations</h1>
              </div>
              <button
                type="button"
                className="crm-btn-ghost"
                onClick={() => void loadTabData('integrations')}
              >
                <RefreshCw size={14} /> <span>Refresh</span>
              </button>
            </header>

            <div className="crm-integrations-grid">
              {integrations.map((intg) => (
                <div key={intg.id} className="crm-int-card">
                  <div className="crm-int-head">
                    <h3>{intg.name}</h3>
                    <span className={`crm-conn-badge ${intg.connected ? 'is-on' : ''}`}>
                      {intg.connected ? 'Connected' : 'Ready (Add Secret)'}
                    </span>
                  </div>

                  <div className="crm-webhook-box">
                    <code>{intg.webhookUrl}</code>
                    <button
                      type="button"
                      onClick={() => void handleCopy(intg.id, intg.webhookUrl)}
                      aria-label={`Copy ${intg.name} webhook URL`}
                    >
                      {copiedId === intg.id ? <Check size={14} /> : <Copy size={14} />}
                    </button>
                  </div>

                  <p className="crm-int-secrets">
                    <strong>Cloudflare Worker secret(s):</strong> {intg.requiredSecrets.join(', ')}
                  </p>
                </div>
              ))}
            </div>

            <div className="crm-panel" style={{ marginTop: '1.5rem' }}>
              <div className="crm-panel-head">
                <h2>
                  <Activity size={16} /> Recent Webhook Deliveries
                </h2>
              </div>
              {webhookLogs.length === 0 ? (
                <p className="crm-empty">
                  No ad webhook events received yet. Once Meta Ads, Google Ads, or LinkedIn Ads send a
                  lead, delivery status appears here.
                </p>
              ) : (
                <div className="crm-table-wrap">
                  <table className="crm-table">
                    <thead>
                      <tr>
                        <th>Source</th>
                        <th>Status</th>
                        <th>Summary</th>
                        <th>Received</th>
                      </tr>
                    </thead>
                    <tbody>
                      {webhookLogs.map((log) => (
                        <tr key={log.id}>
                          <td><span className="crm-source-tag">{formatSource(log.source)}</span></td>
                          <td>{log.status}</td>
                          <td>{log.summary}</td>
                          <td className="crm-muted">{formatDate(log.receivedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB: TEAM & SETTINGS */}
        {activeTab === 'settings' && (
          <section className="crm-section">
            <header className="crm-head">
              <div>
                <p className="crm-eyebrow">Security &amp; Access</p>
                <h1>Team &amp; Account Settings</h1>
              </div>
            </header>

            <div className="crm-dash-grid">
              <div className="crm-panel">
                <h2>Change Password</h2>
                <form className="crm-form-stack" onSubmit={handleChangePassword}>
                  <label>
                    <span>Current Password</span>
                    <input
                      type="password"
                      required
                      value={curPass}
                      onChange={(e) => setCurPass(e.target.value)}
                    />
                  </label>
                  <label>
                    <span>New Password (min 10 chars, Aa1...)</span>
                    <input
                      type="password"
                      required
                      value={nextPass}
                      onChange={(e) => setNextPass(e.target.value)}
                    />
                  </label>
                  <button type="submit" className="crm-btn-primary">
                    Update Password
                  </button>
                </form>
              </div>

              {user.role === 'admin' && (
                <div className="crm-panel">
                  <h2>
                    <UserPlus size={16} /> Add Team Member
                  </h2>
                  <form className="crm-form-stack" onSubmit={handleCreateTeamUser}>
                    <label>
                      <span>Username</span>
                      <input
                        type="text"
                        required
                        value={newTeam.username}
                        onChange={(e) => setNewTeam({ ...newTeam, username: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Full Name</span>
                      <input
                        type="text"
                        required
                        value={newTeam.displayName}
                        onChange={(e) => setNewTeam({ ...newTeam, displayName: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Temporary Password</span>
                      <input
                        type="password"
                        required
                        value={newTeam.password}
                        onChange={(e) => setNewTeam({ ...newTeam, password: e.target.value })}
                      />
                    </label>
                    <label>
                      <span>Role</span>
                      <select
                        value={newTeam.role}
                        onChange={(e) =>
                          setNewTeam({ ...newTeam, role: e.target.value as 'admin' | 'member' })
                        }
                      >
                        <option value="member">Sales Member</option>
                        <option value="admin">Admin</option>
                      </select>
                    </label>
                    <button type="submit" className="crm-btn-primary">
                      Create Account
                    </button>
                  </form>
                </div>
              )}
            </div>

            {user.role === 'admin' && (
              <div className="crm-panel" style={{ marginTop: '1.5rem' }}>
                <h2>Team Accounts ({teamUsers.length})</h2>
                <div className="crm-table-wrap">
                  <table className="crm-table">
                    <thead>
                      <tr>
                        <th>Name</th>
                        <th>Username</th>
                        <th>Role</th>
                        <th>Status</th>
                        <th>Last Login</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teamUsers.map((u) => (
                        <tr key={u.id}>
                          <td><strong>{u.displayName}</strong></td>
                          <td>@{u.username}</td>
                          <td>{u.role}</td>
                          <td>{u.isActive ? 'Active' : 'Disabled'}</td>
                          <td className="crm-muted">{u.lastLoginAt ? formatDate(u.lastLoginAt) : 'Never'}</td>
                          <td>
                            {u.id !== user.id && (
                              <button
                                type="button"
                                className="crm-btn-sm"
                                onClick={async () => {
                                  await crmApi.toggleUser(u.id, !u.isActive);
                                  await loadTabData('settings');
                                }}
                              >
                                {u.isActive ? 'Disable' : 'Enable'}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Lead Detail Drawer */}
      {selectedLead && (
        <div className="crm-drawer-backdrop" onClick={() => setSelectedLead(null)}>
          <aside className="crm-drawer" onClick={(e) => e.stopPropagation()} aria-label="Lead details">
            <header className="crm-drawer-head">
              <div>
                <span className="crm-source-tag">{formatSource(selectedLead.source)}</span>
                <h2>{selectedLead.name}</h2>
                {selectedLead.company && <p className="crm-muted">{selectedLead.company}</p>}
              </div>
              <button type="button" className="crm-icon-btn" onClick={() => setSelectedLead(null)}>
                <X size={18} />
              </button>
            </header>

            <div className="crm-quick-actions">
              {selectedLead.phone && (
                <>
                  <a href={`tel:${selectedLead.phone}`} className="crm-qa-btn">
                    <Phone size={14} /> Call
                  </a>
                  <a
                    href={`https://wa.me/${cleanPhoneForWhatsApp(selectedLead.phone)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="crm-qa-btn is-wa"
                  >
                    <MessageSquare size={14} /> WhatsApp
                  </a>
                </>
              )}
              {selectedLead.email && (
                <a href={`mailto:${selectedLead.email}`} className="crm-qa-btn">
                  <Mail size={14} /> Email
                </a>
              )}
              <button
                type="button"
                className="crm-qa-btn is-del"
                onClick={() => void handleDeleteLead(selectedLead.id)}
              >
                <Trash2 size={14} /> Delete
              </button>
            </div>

            <div className="crm-drawer-fields">
              <label>
                <span>Pipeline Status</span>
                <select
                  value={selectedLead.status}
                  disabled={savingLead}
                  onChange={(e) =>
                    void handleUpdateLead(selectedLead.id, { status: e.target.value as LeadStatus })
                  }
                >
                  {LEAD_STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </label>

              <label>
                <span>Priority</span>
                <select
                  value={selectedLead.priority}
                  disabled={savingLead}
                  onChange={(e) =>
                    void handleUpdateLead(selectedLead.id, {
                      priority: e.target.value as LeadPriority,
                    })
                  }
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
              </label>

              <label>
                <span>Deal Value (₹)</span>
                <input
                  type="number"
                  min={0}
                  defaultValue={selectedLead.dealValue}
                  onBlur={(e) => {
                    const val = Number(e.target.value) || 0;
                    if (val !== selectedLead.dealValue) {
                      void handleUpdateLead(selectedLead.id, { dealValue: val });
                    }
                  }}
                />
              </label>

              <label>
                <span>Follow-up Date</span>
                <input
                  type="date"
                  value={selectedLead.followUpDate}
                  onChange={(e) =>
                    void handleUpdateLead(selectedLead.id, { followUpDate: e.target.value })
                  }
                />
              </label>
            </div>

            <div className="crm-meta-block">
              {selectedLead.email && <p><strong>Email:</strong> {selectedLead.email}</p>}
              {selectedLead.phone && <p><strong>Phone:</strong> {selectedLead.phone}</p>}
              {selectedLead.service && <p><strong>Service:</strong> {selectedLead.service}</p>}
              {selectedLead.campaign && <p><strong>Campaign:</strong> {selectedLead.campaign}</p>}
              {selectedLead.adName && <p><strong>Ad:</strong> {selectedLead.adName}</p>}
              {selectedLead.formName && <p><strong>Form:</strong> {selectedLead.formName}</p>}
              {selectedLead.message && (
                <div className="crm-msg-box">
                  <strong>Inquiry / Form Data:</strong>
                  <p>{selectedLead.message}</p>
                </div>
              )}
            </div>

            <div className="crm-timeline-sec">
              <h3>Activity Timeline</h3>
              <form className="crm-act-form" onSubmit={handleAddActivity}>
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value as CrmActivity['activityType'])}
                >
                  <option value="note">Note</option>
                  <option value="call">Call</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                </select>
                <input
                  type="text"
                  placeholder="Log a call, follow-up, or note…"
                  value={activityBody}
                  onChange={(e) => setActivityBody(e.target.value)}
                />
                <button type="submit" className="crm-btn-primary">
                  Add
                </button>
              </form>

              <ul className="crm-timeline">
                {leadActivities.map((act) => (
                  <li key={act.id}>
                    <div className="crm-tl-meta">
                      <strong>{act.actor}</strong> · <span>{act.activityType}</span> ·{' '}
                      <span>{formatDate(act.createdAt)}</span>
                    </div>
                    <p>{act.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      )}

      {/* Add Lead Modal */}
      {addOpen && (
        <div className="crm-drawer-backdrop" onClick={() => setAddOpen(false)}>
          <div className="crm-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
            <header className="crm-drawer-head">
              <h2>Add New Lead</h2>
              <button type="button" className="crm-icon-btn" onClick={() => setAddOpen(false)}>
                <X size={18} />
              </button>
            </header>
            <form className="crm-form-stack" onSubmit={handleCreateLead}>
              <div className="crm-drawer-fields">
                <label>
                  <span>Full Name *</span>
                  <input
                    required
                    value={newLead.name}
                    onChange={(e) => setNewLead({ ...newLead, name: e.target.value })}
                  />
                </label>
                <label>
                  <span>Phone</span>
                  <input
                    value={newLead.phone}
                    onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                  />
                </label>
                <label>
                  <span>Email</span>
                  <input
                    type="email"
                    value={newLead.email}
                    onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                  />
                </label>
                <label>
                  <span>Company</span>
                  <input
                    value={newLead.company}
                    onChange={(e) => setNewLead({ ...newLead, company: e.target.value })}
                  />
                </label>
                <label>
                  <span>Source</span>
                  <select
                    value={newLead.source}
                    onChange={(e) => setNewLead({ ...newLead, source: e.target.value })}
                  >
                    {LEAD_SOURCES.filter((s) => s.id !== 'all').map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </label>
                <label>
                  <span>Deal Value (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={newLead.dealValue}
                    onChange={(e) => setNewLead({ ...newLead, dealValue: e.target.value })}
                  />
                </label>
              </div>
              <label>
                <span>Campaign / Reference</span>
                <input
                  value={newLead.campaign}
                  onChange={(e) => setNewLead({ ...newLead, campaign: e.target.value })}
                />
              </label>
              <label>
                <span>Notes</span>
                <textarea
                  rows={3}
                  value={newLead.message}
                  onChange={(e) => setNewLead({ ...newLead, message: e.target.value })}
                />
              </label>
              <button type="submit" className="crm-btn-primary">
                Save Lead
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
