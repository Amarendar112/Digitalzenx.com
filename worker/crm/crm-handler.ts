import type { D1DatabaseLike } from '../growth-engine/types';
import {
  authenticateRequest,
  clearFailedLogins,
  createSession,
  hashPassword,
  isLoginRateLimited,
  recordFailedLogin,
  timingSafeEqualStr,
  validatePasswordStrength,
  validateUsername,
  verifyHmacSha256Hex,
  verifyPassword,
} from './auth';

export interface CrmEnv {
  GROWTH_DB?: D1DatabaseLike;
  INQUIRY_RECIPIENT_EMAIL?: string;
  HOSTINGER_MAIL_API_TOKEN?: string;
  HOSTINGER_MAILBOX_ID?: string;
  META_VERIFY_TOKEN?: string;
  META_APP_SECRET?: string;
  META_PAGE_ACCESS_TOKEN?: string;
  GOOGLE_ADS_WEBHOOK_KEY?: string;
  LINKEDIN_CLIENT_SECRET?: string;
  CRM_WEBHOOK_KEY?: string;
}

const VALID_STATUSES = new Set([
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Won',
  'Lost',
]);

const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High']);
const VALID_ACTIVITY_TYPES = new Set(['note', 'call', 'email', 'whatsapp', 'status', 'system']);

type JsonResponder = (
  body: Record<string, unknown>,
  status: number,
  corsHeaders: HeadersInit,
) => Response;

function cleanStr(value: unknown, maxLen = 300): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function readJsonSafe<T>(request: Request, maxBytes = 64_000): Promise<T | null> {
  try {
    const raw = await request.text();
    if (raw.length > maxBytes) return null;
    if (!raw.trim()) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function logWebhookEvent(
  db: D1DatabaseLike,
  source: string,
  status: string,
  summary: string,
): Promise<void> {
  await db
    .prepare('INSERT INTO crm_webhook_logs (id, source, status, summary) VALUES (?, ?, ?, ?)')
    .bind(crypto.randomUUID(), source, status, summary.slice(0, 300))
    .run()
    .catch(() => {});
}

async function notifyNewLeadEmail(
  env: CrmEnv,
  lead: {
    id: string;
    name: string;
    email: string;
    phone: string;
    company: string;
    source: string;
    campaign: string;
    service: string;
    message: string;
  },
): Promise<void> {
  const token = env.HOSTINGER_MAIL_API_TOKEN?.trim();
  if (!token) return;
  const recipient = (env.INQUIRY_RECIPIENT_EMAIL?.trim() || 'info@digitalzenx.com').toLowerCase();

  try {
    let mailboxId = env.HOSTINGER_MAILBOX_ID?.trim() || '';
    if (!mailboxId) {
      const meRes = await fetch('https://api.mail.hostinger.com/api/v1/me', {
        method: 'GET',
        signal: AbortSignal.timeout(7000),
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      });
      if (!meRes.ok) return;
      const meData = (await meRes.json()) as {
        data?: { mailboxes?: { resourceId?: string; address?: string }[] };
        mailboxes?: { resourceId?: string; address?: string }[];
      };
      const list = meData.data?.mailboxes ?? meData.mailboxes ?? [];
      const match = list.find((m) => (m.address ?? '').toLowerCase() === recipient) ?? list[0];
      mailboxId = match?.resourceId?.trim() ?? '';
    }
    if (!mailboxId) return;

    const subject = `[CRM Lead · ${lead.source}] ${lead.name}`.slice(0, 140);
    const plainText = [
      `New CRM Lead Captured (${lead.source})`,
      `Name: ${lead.name}`,
      lead.email ? `Email: ${lead.email}` : null,
      lead.phone ? `Phone: ${lead.phone}` : null,
      lead.company ? `Company: ${lead.company}` : null,
      lead.campaign ? `Campaign: ${lead.campaign}` : null,
      lead.service ? `Service: ${lead.service}` : null,
      lead.message ? `\nDetails:\n${lead.message}` : null,
      `\nOpen CRM: https://digitalzenx.com/crm`,
      `Lead ID: ${lead.id}`,
    ]
      .filter((x): x is string => x !== null)
      .join('\n');

    const htmlBody = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a">
      <h2 style="margin:0 0 12px;color:#0f172a">New CRM Lead — ${escapeHtml(lead.source)}</h2>
      <p><strong>Name:</strong> ${escapeHtml(lead.name)}<br>
         ${lead.email ? `<strong>Email:</strong> ${escapeHtml(lead.email)}<br>` : ''}
         ${lead.phone ? `<strong>Phone:</strong> ${escapeHtml(lead.phone)}<br>` : ''}
         ${lead.company ? `<strong>Company:</strong> ${escapeHtml(lead.company)}<br>` : ''}
         ${lead.campaign ? `<strong>Campaign:</strong> ${escapeHtml(lead.campaign)}<br>` : ''}
         ${lead.service ? `<strong>Service:</strong> ${escapeHtml(lead.service)}<br>` : ''}</p>
      ${lead.message ? `<p style="white-space:pre-wrap;background:#f4f7fb;padding:12px;border-radius:8px;border-left:3px solid #e50920">${escapeHtml(lead.message)}</p>` : ''}
      <p style="font-size:12px;color:#64748b;margin-top:16px">Manage this lead in <a href="https://digitalzenx.com/crm">DigitalZenX CRM</a>.</p>
    </div>`;

    await fetch(
      `https://api.mail.hostinger.com/api/v1/mailboxes/${encodeURIComponent(mailboxId)}/send`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(8000),
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          to: [recipient],
          fromName: 'DigitalZenX CRM',
          subject,
          text: plainText,
          html: htmlBody,
        }),
      },
    );
  } catch {
    // Email notification is best-effort; lead is already persisted in D1
  }
}

export async function syncWebsiteInquiryToCrm(
  db: D1DatabaseLike | undefined,
  inquiry: {
    id: string;
    name: string;
    email: string;
    company?: string;
    service: string;
    topic?: string;
    message: string;
  },
): Promise<void> {
  if (!db) return;
  try {
    const extId = `website:${inquiry.id}`;
    const leadId = crypto.randomUUID();
    const res = await db
      .prepare(
        `INSERT OR IGNORE INTO crm_leads
          (id, external_id, name, email, company, service, source, campaign, status, priority, message)
         VALUES (?, ?, ?, ?, ?, ?, 'website', ?, 'New', 'Medium', ?)`,
      )
      .bind(
        leadId,
        extId,
        inquiry.name.slice(0, 120),
        inquiry.email.slice(0, 180),
        inquiry.company?.slice(0, 160) || null,
        inquiry.service.slice(0, 120),
        inquiry.topic?.slice(0, 160) || 'Website Contact Form',
        inquiry.message.slice(0, 2000),
      )
      .run();

    if ((res.meta?.changes ?? 0) > 0) {
      await db
        .prepare(
          `INSERT INTO crm_activities (id, lead_id, actor, activity_type, body)
           VALUES (?, ?, 'System', 'system', ?)`,
        )
        .bind(crypto.randomUUID(), leadId, `Lead captured from Website Contact Form (${inquiry.service}).`)
        .run()
        .catch(() => {});
    }
  } catch {
    // Ignore silently if CRM table is unavailable during contact submission
  }
}

async function insertWebhookLead(
  db: D1DatabaseLike,
  env: CrmEnv,
  input: {
    externalId?: string;
    name: string;
    email?: string;
    phone?: string;
    company?: string;
    service?: string;
    source: string;
    campaign?: string;
    adset?: string;
    adName?: string;
    formName?: string;
    message?: string;
    rawPayload?: unknown;
  },
): Promise<{ id: string; duplicate: boolean }> {
  const leadId = crypto.randomUUID();
  const extId = input.externalId ? cleanStr(input.externalId, 200) : null;
  const safeName = cleanStr(input.name, 140) || 'Unnamed Lead';
  const safeEmail = cleanStr(input.email, 180) || null;
  const safePhone = cleanStr(input.phone, 50) || null;
  const safeCompany = cleanStr(input.company, 160) || null;
  const safeService = cleanStr(input.service, 140) || null;
  const safeCampaign = cleanStr(input.campaign, 180) || null;
  const safeAdset = cleanStr(input.adset, 180) || null;
  const safeAdName = cleanStr(input.adName, 180) || null;
  const safeFormName = cleanStr(input.formName, 180) || null;
  const safeMessage = cleanStr(input.message, 2500) || null;
  const rawJson = input.rawPayload ? JSON.stringify(input.rawPayload).slice(0, 8000) : null;

  const result = await db
    .prepare(
      `INSERT OR IGNORE INTO crm_leads
        (id, external_id, name, email, phone, company, service, source, campaign, adset, ad_name, form_name, status, priority, message, raw_payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New', 'High', ?, ?)`,
    )
    .bind(
      leadId,
      extId,
      safeName,
      safeEmail,
      safePhone,
      safeCompany,
      safeService,
      cleanStr(input.source, 60) || 'other',
      safeCampaign,
      safeAdset,
      safeAdName,
      safeFormName,
      safeMessage,
      rawJson,
    )
    .run();

  if ((result.meta?.changes ?? 0) === 0) {
    return { id: extId ?? leadId, duplicate: true };
  }

  await db
    .prepare(
      `INSERT INTO crm_activities (id, lead_id, actor, activity_type, body)
       VALUES (?, ?, 'Webhook', 'system', ?)`,
    )
    .bind(
      crypto.randomUUID(),
      leadId,
      `Lead received automatically from ${input.source}${safeCampaign ? ` (${safeCampaign})` : ''}.`,
    )
    .run()
    .catch(() => {});

  await notifyNewLeadEmail(env, {
    id: leadId,
    name: safeName,
    email: safeEmail ?? '',
    phone: safePhone ?? '',
    company: safeCompany ?? '',
    source: input.source,
    campaign: safeCampaign ?? '',
    service: safeService ?? '',
    message: safeMessage ?? '',
  });

  return { id: leadId, duplicate: false };
}

function mapLeadRow(row: Record<string, unknown>) {
  return {
    id: String(row.id ?? ''),
    externalId: row.external_id ? String(row.external_id) : null,
    name: String(row.name ?? ''),
    email: row.email ? String(row.email) : '',
    phone: row.phone ? String(row.phone) : '',
    company: row.company ? String(row.company) : '',
    service: row.service ? String(row.service) : '',
    source: String(row.source ?? 'manual'),
    campaign: row.campaign ? String(row.campaign) : '',
    adset: row.adset ? String(row.adset) : '',
    adName: row.ad_name ? String(row.ad_name) : '',
    formName: row.form_name ? String(row.form_name) : '',
    status: String(row.status ?? 'New'),
    priority: String(row.priority ?? 'Medium'),
    dealValue: Number(row.deal_value ?? 0),
    assignedTo: row.assigned_to ? String(row.assigned_to) : '',
    followUpDate: row.follow_up_date ? String(row.follow_up_date) : '',
    message: row.message ? String(row.message) : '',
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

function extractWebhookSecret(request: Request): string {
  const custom = request.headers.get('X-CRM-Webhook-Key')?.trim();
  if (custom) return custom;
  const auth = request.headers.get('Authorization')?.trim() ?? '';
  if (auth.toLowerCase().startsWith('bearer ')) return auth.slice(7).trim();
  return '';
}

export async function handleCrmRoute(
  request: Request,
  env: CrmEnv,
  pathname: string,
  corsHeaders: HeadersInit,
  jsonResponse: JsonResponder,
  ctx: { waitUntil(p: Promise<unknown>): void },
): Promise<Response> {
  const db = env.GROWTH_DB;
  if (!db) {
    return jsonResponse({ error: 'CRM database is not configured.' }, 503, corsHeaders);
  }

  const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const userAgent = request.headers.get('User-Agent') ?? '';

  // ------------------------------------------------------------------
  // 1. PUBLIC SIGNED AD WEBHOOKS (Meta, Google Ads, LinkedIn, Generic)
  // ------------------------------------------------------------------

  // Meta Lead Ads verification handshake (GET)
  if (request.method === 'GET' && pathname === '/api/crm/webhooks/meta') {
    const url = new URL(request.url);
    const mode = url.searchParams.get('hub.mode') ?? '';
    const verifyToken = url.searchParams.get('hub.verify_token') ?? '';
    const challenge = url.searchParams.get('hub.challenge') ?? '';
    const expected = env.META_VERIFY_TOKEN?.trim() ?? '';

    if (mode === 'subscribe' && expected && timingSafeEqualStr(verifyToken, expected)) {
      return new Response(challenge, { status: 200, headers: { 'Content-Type': 'text/plain' } });
    }
    return new Response('Forbidden', { status: 403 });
  }

  // Meta Lead Ads incoming lead webhook (POST)
  if (request.method === 'POST' && pathname === '/api/crm/webhooks/meta') {
    const appSecret = env.META_APP_SECRET?.trim() ?? '';
    const rawBody = await request.text();
    const signature = request.headers.get('X-Hub-Signature-256') ?? '';

    if (!appSecret) {
      await logWebhookEvent(db, 'meta_ads', 'unconfigured', 'META_APP_SECRET not configured.');
      return jsonResponse({ error: 'Meta webhook secret not configured.' }, 503, corsHeaders);
    }

    const valid = await verifyHmacSha256Hex(appSecret, rawBody, signature);
    if (!valid) {
      await logWebhookEvent(db, 'meta_ads', 'invalid_signature', 'Rejected invalid X-Hub-Signature-256.');
      return jsonResponse({ error: 'Invalid signature' }, 403, corsHeaders);
    }

    let payload: {
      entry?: {
        id?: string;
        changes?: {
          field?: string;
          value?: {
            leadgen_id?: string;
            form_id?: string;
            page_id?: string;
            ad_id?: string;
            adgroup_id?: string;
            campaign_id?: string;
            full_name?: string;
            email?: string;
            phone_number?: string;
          };
        }[];
      }[];
    };
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Invalid JSON' }, 400, corsHeaders);
    }

    const pageToken = env.META_PAGE_ACCESS_TOKEN?.trim() ?? '';
    let captured = 0;

    for (const entry of payload.entry ?? []) {
      for (const change of entry.changes ?? []) {
        if (change.field && change.field !== 'leadgen') continue;
        const val = change.value ?? {};
        const leadgenId = cleanStr(val.leadgen_id, 120);
        let name = cleanStr(val.full_name, 140) || 'Meta Lead';
        let email = cleanStr(val.email, 180);
        let phone = cleanStr(val.phone_number, 50);
        let company = '';
        let messageParts: string[] = [];

        // Enrich lead fields via Meta Graph API if META_PAGE_ACCESS_TOKEN is configured
        if (leadgenId && pageToken) {
          try {
            const gRes = await fetch(
              `https://graph.facebook.com/v21.0/${encodeURIComponent(leadgenId)}?fields=field_data,ad_name,adset_name,campaign_name,form_id&access_token=${encodeURIComponent(pageToken)}`,
              { method: 'GET', signal: AbortSignal.timeout(8000) },
            );
            if (gRes.ok) {
              const gData = (await gRes.json()) as {
                field_data?: { name?: string; values?: string[] }[];
                ad_name?: string;
                adset_name?: string;
                campaign_name?: string;
              };
              const extra: string[] = [];
              for (const f of gData.field_data ?? []) {
                const k = (f.name ?? '').toLowerCase();
                const v = (f.values?.[0] ?? '').trim();
                if (!v) continue;
                if (k === 'full_name' || k === 'name') name = v;
                else if (k === 'first_name') name = name === 'Meta Lead' ? v : `${v} ${name}`;
                else if (k === 'last_name') name = `${name} ${v}`.trim();
                else if (k.includes('email')) email = v;
                else if (k.includes('phone') || k.includes('mobile')) phone = v;
                else if (k.includes('company') || k.includes('business')) company = v;
                else extra.push(`${f.name}: ${v}`);
              }
              messageParts = extra;
              val.campaign_id = gData.campaign_name || val.campaign_id;
              val.adgroup_id = gData.adset_name || val.adgroup_id;
              val.ad_id = gData.ad_name || val.ad_id;
            }
          } catch {
            // Keep webhook record even if Graph API enrichment fails
          }
        }

        const res = await insertWebhookLead(db, env, {
          externalId: leadgenId ? `meta:${leadgenId}` : undefined,
          name,
          email,
          phone,
          company,
          source: 'meta_ads',
          campaign: val.campaign_id,
          adset: val.adgroup_id,
          adName: val.ad_id,
          formName: val.form_id ? `Form ${val.form_id}` : 'Meta Lead Form',
          message: messageParts.join('\n') || (leadgenId ? `Meta Leadgen ID: ${leadgenId}` : ''),
          rawPayload: val,
        });
        if (!res.duplicate) captured += 1;
      }
    }

    await logWebhookEvent(db, 'meta_ads', 'processed', `Captured ${captured} new lead(s).`);
    return jsonResponse({ ok: true, captured }, 200, corsHeaders);
  }

  // Google Ads Lead Form webhook (POST)
  if (request.method === 'POST' && pathname === '/api/crm/webhooks/google') {
    const expectedKey = env.GOOGLE_ADS_WEBHOOK_KEY?.trim() ?? '';
    if (!expectedKey) {
      await logWebhookEvent(db, 'google_ads', 'unconfigured', 'GOOGLE_ADS_WEBHOOK_KEY not configured.');
      return jsonResponse({ error: 'Google Ads webhook key not configured.' }, 503, corsHeaders);
    }

    const payload = await readJsonSafe<{
      lead_id?: string;
      google_key?: string;
      campaign_id?: number | string;
      adgroup_id?: number | string;
      creative_id?: number | string;
      form_id?: number | string;
      gcl_id?: string;
      user_column_data?: { column_id?: string; column_name?: string; string_value?: string }[];
    }>(request);

    if (!payload) {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400, corsHeaders);
    }

    if (!payload.google_key || !timingSafeEqualStr(payload.google_key, expectedKey)) {
      await logWebhookEvent(db, 'google_ads', 'invalid_signature', 'Rejected invalid google_key.');
      return jsonResponse({ error: 'Unauthorized' }, 403, corsHeaders);
    }

    let name = '';
    let email = '';
    let phone = '';
    let company = '';
    const extra: string[] = [];

    for (const col of payload.user_column_data ?? []) {
      const id = (col.column_id ?? '').toUpperCase();
      const val = cleanStr(col.string_value, 240);
      if (!val) continue;
      if (id === 'FULL_NAME' || id === 'FIRST_NAME') name = name ? `${name} ${val}` : val;
      else if (id === 'LAST_NAME') name = name ? `${name} ${val}` : val;
      else if (id === 'EMAIL' || id === 'WORK_EMAIL') email = val;
      else if (id === 'PHONE_NUMBER' || id === 'WORK_PHONE') phone = val;
      else if (id === 'COMPANY_NAME') company = val;
      else extra.push(`${col.column_name || col.column_id}: ${val}`);
    }

    if (payload.gcl_id) extra.push(`GCLID: ${payload.gcl_id}`);

    const res = await insertWebhookLead(db, env, {
      externalId: payload.lead_id ? `google:${payload.lead_id}` : undefined,
      name: name || 'Google Ads Lead',
      email,
      phone,
      company,
      source: 'google_ads',
      campaign: payload.campaign_id ? `Campaign ${payload.campaign_id}` : '',
      adset: payload.adgroup_id ? `AdGroup ${payload.adgroup_id}` : '',
      adName: payload.creative_id ? `Creative ${payload.creative_id}` : '',
      formName: payload.form_id ? `Form ${payload.form_id}` : 'Google Lead Form',
      message: extra.join('\n'),
      rawPayload: payload,
    });

    await logWebhookEvent(
      db,
      'google_ads',
      res.duplicate ? 'duplicate' : 'processed',
      res.duplicate ? 'Ignored duplicate lead_id.' : `Captured lead ${res.id}.`,
    );
    return jsonResponse({ ok: true, id: res.id, duplicate: res.duplicate }, 200, corsHeaders);
  }

  // LinkedIn Lead Gen Forms webhook (POST — accepts X-LI-Signature or CRM_WEBHOOK_KEY)
  if (request.method === 'POST' && pathname === '/api/crm/webhooks/linkedin') {
    const rawBody = await request.text();
    const liSig = request.headers.get('X-LI-Signature') ?? '';
    const liSecret = env.LINKEDIN_CLIENT_SECRET?.trim() ?? '';
    const webhookKey = env.CRM_WEBHOOK_KEY?.trim() ?? '';
    const providedKey = extractWebhookSecret(request);

    let authorized = false;
    if (liSig && liSecret) {
      authorized = await verifyHmacSha256Hex(liSecret, rawBody, liSig);
    } else if (providedKey && webhookKey) {
      authorized = timingSafeEqualStr(providedKey, webhookKey);
    }

    if (!liSecret && !webhookKey) {
      await logWebhookEvent(db, 'linkedin_ads', 'unconfigured', 'Set CRM_WEBHOOK_KEY or LINKEDIN_CLIENT_SECRET.');
      return jsonResponse({ error: 'LinkedIn webhook secret not configured.' }, 503, corsHeaders);
    }
    if (!authorized) {
      await logWebhookEvent(db, 'linkedin_ads', 'invalid_signature', 'Rejected unauthorized LinkedIn webhook.');
      return jsonResponse({ error: 'Unauthorized' }, 403, corsHeaders);
    }

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return jsonResponse({ error: 'Invalid JSON' }, 400, corsHeaders);
    }

    const firstName = cleanStr(payload.firstName ?? payload.first_name, 80);
    const lastName = cleanStr(payload.lastName ?? payload.last_name, 80);
    const fullName = cleanStr(payload.name ?? payload.fullName, 140) || `${firstName} ${lastName}`.trim() || 'LinkedIn Lead';
    const externalId = cleanStr(payload.leadId ?? payload.lead_id ?? payload.id, 120);

    const res = await insertWebhookLead(db, env, {
      externalId: externalId ? `linkedin:${externalId}` : undefined,
      name: fullName,
      email: cleanStr(payload.email ?? payload.emailAddress, 180),
      phone: cleanStr(payload.phone ?? payload.phoneNumber, 50),
      company: cleanStr(payload.company ?? payload.companyName, 160),
      service: cleanStr(payload.service ?? payload.jobTitle, 140),
      source: 'linkedin_ads',
      campaign: cleanStr(payload.campaign ?? payload.campaignName, 180),
      formName: cleanStr(payload.formName ?? payload.form_name, 180) || 'LinkedIn Lead Gen Form',
      message: cleanStr(payload.message ?? payload.notes, 2000),
      rawPayload: payload,
    });

    await logWebhookEvent(db, 'linkedin_ads', res.duplicate ? 'duplicate' : 'processed', `Lead ${fullName}`);
    return jsonResponse({ ok: true, id: res.id, duplicate: res.duplicate }, 200, corsHeaders);
  }

  // Generic / Zapier / Make / Other Ads Webhook (POST)
  if (request.method === 'POST' && pathname === '/api/crm/webhooks/generic') {
    const webhookKey = env.CRM_WEBHOOK_KEY?.trim() ?? '';
    if (!webhookKey) {
      await logWebhookEvent(db, 'generic', 'unconfigured', 'CRM_WEBHOOK_KEY not configured.');
      return jsonResponse({ error: 'CRM_WEBHOOK_KEY not configured.' }, 503, corsHeaders);
    }
    const provided = extractWebhookSecret(request);
    if (!provided || !timingSafeEqualStr(provided, webhookKey)) {
      await logWebhookEvent(db, 'generic', 'invalid_signature', 'Rejected invalid webhook key.');
      return jsonResponse({ error: 'Unauthorized' }, 403, corsHeaders);
    }

    const payload = await readJsonSafe<Record<string, unknown>>(request);
    if (!payload) return jsonResponse({ error: 'Invalid JSON payload' }, 400, corsHeaders);

    const name = cleanStr(payload.name ?? payload.full_name, 140);
    if (!name) return jsonResponse({ error: 'Lead name is required.' }, 400, corsHeaders);

    const source = cleanStr(payload.source, 60).toLowerCase() || 'other_ads';
    const extRaw = cleanStr(payload.external_id ?? payload.lead_id, 140);

    const res = await insertWebhookLead(db, env, {
      externalId: extRaw ? `${source}:${extRaw}` : undefined,
      name,
      email: cleanStr(payload.email, 180),
      phone: cleanStr(payload.phone ?? payload.mobile, 50),
      company: cleanStr(payload.company, 160),
      service: cleanStr(payload.service, 140),
      source,
      campaign: cleanStr(payload.campaign ?? payload.utm_campaign, 180),
      adset: cleanStr(payload.adset, 180),
      adName: cleanStr(payload.ad_name ?? payload.ad, 180),
      formName: cleanStr(payload.form_name, 180),
      message: cleanStr(payload.message ?? payload.notes, 2500),
      rawPayload: payload,
    });

    await logWebhookEvent(db, source, res.duplicate ? 'duplicate' : 'processed', `Lead ${name}`);
    return jsonResponse({ ok: true, id: res.id, duplicate: res.duplicate }, 200, corsHeaders);
  }

  // ------------------------------------------------------------------
  // 2. AUTHENTICATION ROUTES
  // ------------------------------------------------------------------

  if (request.method === 'GET' && pathname === '/api/crm/auth/status') {
    const countRow = await db.prepare('SELECT COUNT(*) AS cnt FROM crm_users').first<{ cnt: number }>();
    return jsonResponse({ needsSetup: (countRow?.cnt ?? 0) === 0 }, 200, corsHeaders);
  }

  // One-time initial admin creation — permanently disabled once ANY user exists
  if (request.method === 'POST' && pathname === '/api/crm/auth/setup') {
    const countRow = await db.prepare('SELECT COUNT(*) AS cnt FROM crm_users').first<{ cnt: number }>();
    if ((countRow?.cnt ?? 0) > 0) {
      return jsonResponse({ error: 'Setup is already completed. Please sign in.' }, 403, corsHeaders);
    }

    const payload = await readJsonSafe<{
      username?: string;
      password?: string;
      displayName?: string;
    }>(request);
    const username = cleanStr(payload?.username, 40);
    const password = typeof payload?.password === 'string' ? payload.password : '';
    const displayName = cleanStr(payload?.displayName, 80) || username;

    const uErr = validateUsername(username);
    if (uErr) return jsonResponse({ error: uErr }, 400, corsHeaders);
    const pErr = validatePasswordStrength(password);
    if (pErr) return jsonResponse({ error: pErr }, 400, corsHeaders);

    const userId = crypto.randomUUID();
    const passwordHash = await hashPassword(password);

    // Atomic guard against concurrent setup race condition
    const inserted = await db
      .prepare(
        `INSERT INTO crm_users (id, username, password_hash, display_name, role, is_active)
         SELECT ?, ?, ?, ?, 'admin', 1
         WHERE NOT EXISTS (SELECT 1 FROM crm_users)`,
      )
      .bind(userId, username, passwordHash, displayName)
      .run();

    if ((inserted.meta?.changes ?? 0) === 0) {
      return jsonResponse({ error: 'Setup is already completed. Please sign in.' }, 403, corsHeaders);
    }

    const session = await createSession(db, userId, userAgent);
    await db
      .prepare(`UPDATE crm_users SET last_login_at = datetime('now') WHERE id = ?`)
      .bind(userId)
      .run()
      .catch(() => {});

    return jsonResponse(
      {
        token: session.token,
        expiresAt: session.expiresAt,
        user: { id: userId, username, displayName, role: 'admin' },
      },
      201,
      corsHeaders,
    );
  }

  if (request.method === 'POST' && pathname === '/api/crm/auth/login') {
    const payload = await readJsonSafe<{ username?: string; password?: string }>(request);
    const username = cleanStr(payload?.username, 60);
    const password = typeof payload?.password === 'string' ? payload.password : '';

    if (!username || !password) {
      return jsonResponse({ error: 'Username and password are required.' }, 400, corsHeaders);
    }

    if (await isLoginRateLimited(db, clientIp, username)) {
      return jsonResponse(
        { error: 'Too many failed login attempts. Please wait 15 minutes and try again.' },
        429,
        corsHeaders,
      );
    }

    const row = await db
      .prepare(
        `SELECT id, username, password_hash, display_name, role, is_active
         FROM crm_users
         WHERE username = ?
         LIMIT 1`,
      )
      .bind(username)
      .first<{
        id: string;
        username: string;
        password_hash: string;
        display_name: string;
        role: 'admin' | 'member';
        is_active: number;
      }>();

    if (!row || row.is_active !== 1 || !(await verifyPassword(password, row.password_hash))) {
      await recordFailedLogin(db, clientIp, username);
      return jsonResponse({ error: 'Invalid username or password.' }, 401, corsHeaders);
    }

    await clearFailedLogins(db, clientIp, username);
    const session = await createSession(db, row.id, userAgent);
    await db
      .prepare(`UPDATE crm_users SET last_login_at = datetime('now') WHERE id = ?`)
      .bind(row.id)
      .run()
      .catch(() => {});

    return jsonResponse(
      {
        token: session.token,
        expiresAt: session.expiresAt,
        user: {
          id: row.id,
          username: row.username,
          displayName: row.display_name,
          role: row.role,
        },
      },
      200,
      corsHeaders,
    );
  }

  // ------------------------------------------------------------------
  // 3. PROTECTED ROUTES (Require valid CRM session Bearer token)
  // ------------------------------------------------------------------

  const auth = await authenticateRequest(db, request);
  if (!auth) {
    return jsonResponse({ error: 'Authentication required.' }, 401, corsHeaders);
  }
  const { user, tokenHash } = auth;

  if (request.method === 'POST' && pathname === '/api/crm/auth/logout') {
    await db.prepare('DELETE FROM crm_sessions WHERE token_hash = ?').bind(tokenHash).run();
    return jsonResponse({ ok: true }, 200, corsHeaders);
  }

  if (request.method === 'GET' && pathname === '/api/crm/auth/me') {
    return jsonResponse({ user }, 200, corsHeaders);
  }

  if (request.method === 'POST' && pathname === '/api/crm/auth/change-password') {
    const payload = await readJsonSafe<{ currentPassword?: string; newPassword?: string }>(request);
    const currentPassword = typeof payload?.currentPassword === 'string' ? payload.currentPassword : '';
    const newPassword = typeof payload?.newPassword === 'string' ? payload.newPassword : '';
    const pErr = validatePasswordStrength(newPassword);
    if (pErr) return jsonResponse({ error: pErr }, 400, corsHeaders);

    const row = await db
      .prepare('SELECT password_hash FROM crm_users WHERE id = ? LIMIT 1')
      .bind(user.id)
      .first<{ password_hash: string }>();

    if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
      return jsonResponse({ error: 'Current password is incorrect.' }, 400, corsHeaders);
    }

    const newHash = await hashPassword(newPassword);
    await db.prepare('UPDATE crm_users SET password_hash = ? WHERE id = ?').bind(newHash, user.id).run();
    // Revoke all other sessions for security
    await db
      .prepare('DELETE FROM crm_sessions WHERE user_id = ? AND token_hash != ?')
      .bind(user.id, tokenHash)
      .run()
      .catch(() => {});

    return jsonResponse({ ok: true, message: 'Password updated securely.' }, 200, corsHeaders);
  }

  // Team management (Admin only)
  if (request.method === 'GET' && pathname === '/api/crm/users') {
    if (user.role !== 'admin') return jsonResponse({ error: 'Admin access required.' }, 403, corsHeaders);
    const res = await db
      .prepare(
        `SELECT id, username, display_name, role, is_active, last_login_at, created_at
         FROM crm_users ORDER BY created_at ASC`,
      )
      .all<Record<string, unknown>>();
    return jsonResponse(
      {
        users: (res.results ?? []).map((u) => ({
          id: String(u.id),
          username: String(u.username),
          displayName: String(u.display_name),
          role: String(u.role),
          isActive: Number(u.is_active) === 1,
          lastLoginAt: u.last_login_at ? String(u.last_login_at) : null,
          createdAt: String(u.created_at),
        })),
      },
      200,
      corsHeaders,
    );
  }

  if (request.method === 'POST' && pathname === '/api/crm/users') {
    if (user.role !== 'admin') return jsonResponse({ error: 'Admin access required.' }, 403, corsHeaders);
    const payload = await readJsonSafe<{
      username?: string;
      password?: string;
      displayName?: string;
      role?: string;
    }>(request);
    const username = cleanStr(payload?.username, 40);
    const password = typeof payload?.password === 'string' ? payload.password : '';
    const displayName = cleanStr(payload?.displayName, 80) || username;
    const role = payload?.role === 'admin' ? 'admin' : 'member';

    const uErr = validateUsername(username);
    if (uErr) return jsonResponse({ error: uErr }, 400, corsHeaders);
    const pErr = validatePasswordStrength(password);
    if (pErr) return jsonResponse({ error: pErr }, 400, corsHeaders);

    const id = crypto.randomUUID();
    const hash = await hashPassword(password);
    try {
      await db
        .prepare(
          `INSERT INTO crm_users (id, username, password_hash, display_name, role, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`,
        )
        .bind(id, username, hash, displayName, role)
        .run();
    } catch {
      return jsonResponse({ error: 'Username already exists.' }, 409, corsHeaders);
    }

    return jsonResponse({ ok: true, id, username, displayName, role }, 201, corsHeaders);
  }

  if (request.method === 'PATCH' && pathname.startsWith('/api/crm/users/')) {
    if (user.role !== 'admin') return jsonResponse({ error: 'Admin access required.' }, 403, corsHeaders);
    const targetId = pathname.slice('/api/crm/users/'.length).trim();
    if (!targetId || targetId === user.id) {
      return jsonResponse({ error: 'Cannot disable your own active admin account.' }, 400, corsHeaders);
    }
    const payload = await readJsonSafe<{ isActive?: boolean }>(request);
    const activeInt = payload?.isActive ? 1 : 0;
    await db.prepare('UPDATE crm_users SET is_active = ? WHERE id = ?').bind(activeInt, targetId).run();
    if (activeInt === 0) {
      await db.prepare('DELETE FROM crm_sessions WHERE user_id = ?').bind(targetId).run().catch(() => {});
    }
    return jsonResponse({ ok: true }, 200, corsHeaders);
  }

  // Dashboard summary KPIs
  if (request.method === 'GET' && pathname === '/api/crm/dashboard') {
    const totals = await db
      .prepare(
        `SELECT
          COUNT(*) AS total,
          SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) AS new_count,
          SUM(CASE WHEN status = 'Contacted' THEN 1 ELSE 0 END) AS contacted_count,
          SUM(CASE WHEN status = 'Qualified' THEN 1 ELSE 0 END) AS qualified_count,
          SUM(CASE WHEN status = 'Proposal Sent' THEN 1 ELSE 0 END) AS proposal_count,
          SUM(CASE WHEN status = 'Won' THEN 1 ELSE 0 END) AS won_count,
          SUM(CASE WHEN status = 'Lost' THEN 1 ELSE 0 END) AS lost_count,
          SUM(CASE WHEN status = 'Won' THEN deal_value ELSE 0 END) AS won_value,
          SUM(CASE WHEN status NOT IN ('Won', 'Lost') THEN deal_value ELSE 0 END) AS pipeline_value
         FROM crm_leads`,
      )
      .first<Record<string, number | null>>();

    const bySource = await db
      .prepare(
        `SELECT source, COUNT(*) AS count FROM crm_leads GROUP BY source ORDER BY count DESC`,
      )
      .all<{ source: string; count: number }>();

    const recentLeads = await db
      .prepare(`SELECT * FROM crm_leads ORDER BY created_at DESC LIMIT 6`)
      .all<Record<string, unknown>>();

    const auditsCount = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM analysis_requests WHERE status = 'Completed'`)
      .first<{ cnt: number }>();

    const inquiriesCount = await db
      .prepare(`SELECT COUNT(*) AS cnt FROM contact_inquiries`)
      .first<{ cnt: number }>();

    const total = Number(totals?.total ?? 0);
    const won = Number(totals?.won_count ?? 0);

    return jsonResponse(
      {
        kpis: {
          totalLeads: total,
          newLeads: Number(totals?.new_count ?? 0),
          contactedLeads: Number(totals?.contacted_count ?? 0),
          qualifiedLeads: Number(totals?.qualified_count ?? 0),
          proposalLeads: Number(totals?.proposal_count ?? 0),
          wonLeads: won,
          lostLeads: Number(totals?.lost_count ?? 0),
          wonValue: Number(totals?.won_value ?? 0),
          pipelineValue: Number(totals?.pipeline_value ?? 0),
          conversionRate: total > 0 ? Math.round((won / total) * 100) : 0,
          completedAudits: Number(auditsCount?.cnt ?? 0),
          websiteInquiries: Number(inquiriesCount?.cnt ?? 0),
        },
        bySource: bySource.results ?? [],
        recentLeads: (recentLeads.results ?? []).map(mapLeadRow),
      },
      200,
      corsHeaders,
    );
  }

  // Import existing website contact inquiries into crm_leads (idempotent)
  if (request.method === 'POST' && pathname === '/api/crm/leads/import-inquiries') {
    const rows = await db
      .prepare(
        `SELECT id, name, email, company, service, topic, message, created_at
         FROM contact_inquiries ORDER BY created_at DESC LIMIT 500`,
      )
      .all<{
        id: string;
        name: string;
        email: string;
        company: string | null;
        service: string;
        topic: string | null;
        message: string;
        created_at: string;
      }>();

    let imported = 0;
    for (const inq of rows.results ?? []) {
      const leadId = crypto.randomUUID();
      const res = await db
        .prepare(
          `INSERT OR IGNORE INTO crm_leads
            (id, external_id, name, email, company, service, source, campaign, status, priority, message, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, 'website', ?, 'New', 'Medium', ?, ?, ?)`,
        )
        .bind(
          leadId,
          `website:${inq.id}`,
          inq.name,
          inq.email,
          inq.company,
          inq.service,
          inq.topic || 'Website Contact Form',
          inq.message,
          inq.created_at,
          inq.created_at,
        )
        .run();
      if ((res.meta?.changes ?? 0) > 0) imported += 1;
    }

    return jsonResponse({ ok: true, imported }, 200, corsHeaders);
  }

  // List leads with search + filter
  if (request.method === 'GET' && pathname === '/api/crm/leads') {
    const url = new URL(request.url);
    const search = cleanStr(url.searchParams.get('q'), 100);
    const status = cleanStr(url.searchParams.get('status'), 40);
    const source = cleanStr(url.searchParams.get('source'), 40);

    const where: string[] = [];
    const params: unknown[] = [];

    if (search) {
      const like = `%${search}%`;
      where.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR company LIKE ? OR campaign LIKE ?)');
      params.push(like, like, like, like, like);
    }
    if (status && status !== 'all' && VALID_STATUSES.has(status)) {
      where.push('status = ?');
      params.push(status);
    }
    if (source && source !== 'all') {
      where.push('source = ?');
      params.push(source);
    }

    const sql = `SELECT * FROM crm_leads${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY created_at DESC LIMIT 500`;
    const res = await db.prepare(sql).bind(...params).all<Record<string, unknown>>();
    return jsonResponse({ leads: (res.results ?? []).map(mapLeadRow) }, 200, corsHeaders);
  }

  // Manual lead creation
  if (request.method === 'POST' && pathname === '/api/crm/leads') {
    const payload = await readJsonSafe<Record<string, unknown>>(request);
    const name = cleanStr(payload?.name, 140);
    if (!name) return jsonResponse({ error: 'Lead name is required.' }, 400, corsHeaders);

    const id = crypto.randomUUID();
    const status = VALID_STATUSES.has(cleanStr(payload?.status, 30))
      ? cleanStr(payload?.status, 30)
      : 'New';
    const priority = VALID_PRIORITIES.has(cleanStr(payload?.priority, 20))
      ? cleanStr(payload?.priority, 20)
      : 'Medium';
    const dealValue = Math.max(0, Number(payload?.dealValue ?? 0) || 0);
    const source = cleanStr(payload?.source, 40) || 'manual';

    await db
      .prepare(
        `INSERT INTO crm_leads
          (id, name, email, phone, company, service, source, campaign, status, priority, deal_value, assigned_to, follow_up_date, message)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        id,
        name,
        cleanStr(payload?.email, 180) || null,
        cleanStr(payload?.phone, 50) || null,
        cleanStr(payload?.company, 160) || null,
        cleanStr(payload?.service, 140) || null,
        source,
        cleanStr(payload?.campaign, 180) || null,
        status,
        priority,
        dealValue,
        cleanStr(payload?.assignedTo, 80) || user.displayName,
        cleanStr(payload?.followUpDate, 30) || null,
        cleanStr(payload?.message, 2500) || null,
      )
      .run();

    await db
      .prepare(
        `INSERT INTO crm_activities (id, lead_id, actor, activity_type, body)
         VALUES (?, ?, ?, 'system', ?)`,
      )
      .bind(crypto.randomUUID(), id, user.displayName, `Lead created manually (${source}).`)
      .run()
      .catch(() => {});

    const created = await db.prepare('SELECT * FROM crm_leads WHERE id = ?').bind(id).first<Record<string, unknown>>();
    return jsonResponse({ lead: created ? mapLeadRow(created) : null }, 201, corsHeaders);
  }

  // Lead detail / update / delete / activities
  if (pathname.startsWith('/api/crm/leads/')) {
    const rest = pathname.slice('/api/crm/leads/'.length);
    const parts = rest.split('/');
    const leadId = parts[0]?.trim() ?? '';
    if (!leadId || !/^[a-zA-Z0-9-]+$/.test(leadId)) {
      return jsonResponse({ error: 'Invalid lead ID.' }, 400, corsHeaders);
    }

    if (request.method === 'POST' && parts[1] === 'activities') {
      const payload = await readJsonSafe<{ type?: string; body?: string }>(request);
      const body = cleanStr(payload?.body, 1500);
      if (!body) return jsonResponse({ error: 'Activity note is required.' }, 400, corsHeaders);
      const type = VALID_ACTIVITY_TYPES.has(cleanStr(payload?.type, 20))
        ? cleanStr(payload?.type, 20)
        : 'note';

      const actId = crypto.randomUUID();
      await db
        .prepare(
          `INSERT INTO crm_activities (id, lead_id, actor, activity_type, body)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(actId, leadId, user.displayName, type, body)
        .run();

      await db
        .prepare(`UPDATE crm_leads SET updated_at = datetime('now') WHERE id = ?`)
        .bind(leadId)
        .run()
        .catch(() => {});

      return jsonResponse(
        {
          activity: {
            id: actId,
            leadId,
            actor: user.displayName,
            activityType: type,
            body,
            createdAt: new Date().toISOString(),
          },
        },
        201,
        corsHeaders,
      );
    }

    if (request.method === 'GET' && parts.length === 1) {
      const lead = await db.prepare('SELECT * FROM crm_leads WHERE id = ?').bind(leadId).first<Record<string, unknown>>();
      if (!lead) return jsonResponse({ error: 'Lead not found.' }, 404, corsHeaders);
      const acts = await db
        .prepare('SELECT * FROM crm_activities WHERE lead_id = ? ORDER BY created_at DESC LIMIT 100')
        .bind(leadId)
        .all<Record<string, unknown>>();
      return jsonResponse(
        {
          lead: mapLeadRow(lead),
          activities: (acts.results ?? []).map((a) => ({
            id: String(a.id),
            leadId: String(a.lead_id),
            actor: String(a.actor),
            activityType: String(a.activity_type),
            body: String(a.body),
            createdAt: String(a.created_at),
          })),
        },
        200,
        corsHeaders,
      );
    }

    if (request.method === 'PATCH' && parts.length === 1) {
      const existing = await db.prepare('SELECT * FROM crm_leads WHERE id = ?').bind(leadId).first<Record<string, unknown>>();
      if (!existing) return jsonResponse({ error: 'Lead not found.' }, 404, corsHeaders);
      const payload = await readJsonSafe<Record<string, unknown>>(request);
      if (!payload) return jsonResponse({ error: 'Invalid JSON payload' }, 400, corsHeaders);

      const updates: string[] = [];
      const params: unknown[] = [];

      const setText = (field: string, col: string, maxLen = 180) => {
        if (field in payload) {
          updates.push(`${col} = ?`);
          params.push(cleanStr(payload[field], maxLen) || null);
        }
      };

      setText('name', 'name', 140);
      setText('email', 'email', 180);
      setText('phone', 'phone', 50);
      setText('company', 'company', 160);
      setText('service', 'service', 140);
      setText('campaign', 'campaign', 180);
      setText('assignedTo', 'assigned_to', 80);
      setText('followUpDate', 'follow_up_date', 30);
      setText('message', 'message', 2500);

      let statusChanged: string | null = null;
      if (typeof payload.status === 'string' && VALID_STATUSES.has(payload.status)) {
        if (payload.status !== existing.status) {
          statusChanged = `${existing.status} → ${payload.status}`;
        }
        updates.push('status = ?');
        params.push(payload.status);
      }

      if (typeof payload.priority === 'string' && VALID_PRIORITIES.has(payload.priority)) {
        updates.push('priority = ?');
        params.push(payload.priority);
      }

      if ('dealValue' in payload) {
        updates.push('deal_value = ?');
        params.push(Math.max(0, Number(payload.dealValue) || 0));
      }

      if (updates.length > 0) {
        updates.push(`updated_at = datetime('now')`);
        params.push(leadId);
        await db.prepare(`UPDATE crm_leads SET ${updates.join(', ')} WHERE id = ?`).bind(...params).run();
      }

      if (statusChanged) {
        await db
          .prepare(
            `INSERT INTO crm_activities (id, lead_id, actor, activity_type, body)
             VALUES (?, ?, ?, 'status', ?)`,
          )
          .bind(crypto.randomUUID(), leadId, user.displayName, `Status updated: ${statusChanged}`)
          .run()
          .catch(() => {});
      }

      const updated = await db.prepare('SELECT * FROM crm_leads WHERE id = ?').bind(leadId).first<Record<string, unknown>>();
      return jsonResponse({ lead: updated ? mapLeadRow(updated) : null }, 200, corsHeaders);
    }

    if (request.method === 'DELETE' && parts.length === 1) {
      await db.prepare('DELETE FROM crm_leads WHERE id = ?').bind(leadId).run();
      return jsonResponse({ ok: true }, 200, corsHeaders);
    }
  }

  // Growth Engine Website Audits (previously public history, now strictly private inside CRM!)
  if (request.method === 'GET' && pathname === '/api/crm/audits') {
    const res = await db
      .prepare(
        `SELECT id, normalized_url, status, overall_score, seo_score,
                performance_mobile_score, performance_desktop_score,
                security_status, created_at
         FROM analysis_requests
         WHERE status = 'Completed'
         ORDER BY created_at DESC
         LIMIT 100`,
      )
      .all<Record<string, unknown>>();

    return jsonResponse(
      {
        audits: (res.results ?? []).map((r) => ({
          id: String(r.id),
          url: String(r.normalized_url),
          overallScore: r.overall_score !== null ? Number(r.overall_score) : null,
          seoScore: r.seo_score !== null ? Number(r.seo_score) : null,
          mobileScore: r.performance_mobile_score !== null ? Number(r.performance_mobile_score) : null,
          desktopScore: r.performance_desktop_score !== null ? Number(r.performance_desktop_score) : null,
          securityStatus: r.security_status ? String(r.security_status) : 'Checked',
          createdAt: String(r.created_at),
        })),
      },
      200,
      corsHeaders,
    );
  }

  if (request.method === 'POST' && pathname.startsWith('/api/crm/audits/') && pathname.endsWith('/convert')) {
    const auditId = pathname.slice('/api/crm/audits/'.length, -'/convert'.length).trim();
    const audit = await db
      .prepare(
        `SELECT id, normalized_url, overall_score, seo_score, security_status
         FROM analysis_requests WHERE id = ? LIMIT 1`,
      )
      .bind(auditId)
      .first<{
        id: string;
        normalized_url: string;
        overall_score: number | null;
        seo_score: number | null;
        security_status: string | null;
      }>();

    if (!audit) return jsonResponse({ error: 'Audit not found.' }, 404, corsHeaders);

    let host = audit.normalized_url;
    try {
      host = new URL(audit.normalized_url).hostname.replace(/^www\./, '');
    } catch {
      // keep raw
    }

    const res = await insertWebhookLead(db, env, {
      externalId: `audit:${audit.id}`,
      name: host,
      company: host,
      service: 'SEO & Website Audit Follow-up',
      source: 'growth_audit',
      campaign: 'DigitalZenX Growth Engine',
      message: `Converted from website audit: ${audit.normalized_url}\nOverall Score: ${audit.overall_score ?? 'N/A'}/100 | SEO: ${audit.seo_score ?? 'N/A'} | Security: ${audit.security_status ?? 'Checked'}`,
    });

    ctx.waitUntil(Promise.resolve());
    return jsonResponse({ ok: true, id: res.id, duplicate: res.duplicate }, 200, corsHeaders);
  }

  // Ad Integrations Status & Recent Webhook Logs (boolean flags ONLY — never expose secrets!)
  if (request.method === 'GET' && pathname === '/api/crm/integrations') {
    const logs = await db
      .prepare('SELECT id, source, status, summary, received_at FROM crm_webhook_logs ORDER BY received_at DESC LIMIT 25')
      .all<Record<string, unknown>>();

    const base = new URL(request.url).origin;
    return jsonResponse(
      {
        integrations: [
          {
            id: 'meta_ads',
            name: 'Meta Ads (Facebook & Instagram Lead Forms)',
            webhookUrl: `${base}/api/crm/webhooks/meta`,
            connected: Boolean(env.META_APP_SECRET?.trim() && env.META_VERIFY_TOKEN?.trim()),
            requiredSecrets: ['META_APP_SECRET', 'META_VERIFY_TOKEN', 'META_PAGE_ACCESS_TOKEN (optional for field enrichment)'],
          },
          {
            id: 'google_ads',
            name: 'Google Ads (Lead Form Assets)',
            webhookUrl: `${base}/api/crm/webhooks/google`,
            connected: Boolean(env.GOOGLE_ADS_WEBHOOK_KEY?.trim()),
            requiredSecrets: ['GOOGLE_ADS_WEBHOOK_KEY'],
          },
          {
            id: 'linkedin_ads',
            name: 'LinkedIn Ads (Lead Gen Forms)',
            webhookUrl: `${base}/api/crm/webhooks/linkedin`,
            connected: Boolean(env.LINKEDIN_CLIENT_SECRET?.trim() || env.CRM_WEBHOOK_KEY?.trim()),
            requiredSecrets: ['CRM_WEBHOOK_KEY or LINKEDIN_CLIENT_SECRET'],
          },
          {
            id: 'generic',
            name: 'Any Other Ads / Zapier / Make / Landing Pages',
            webhookUrl: `${base}/api/crm/webhooks/generic`,
            connected: Boolean(env.CRM_WEBHOOK_KEY?.trim()),
            requiredSecrets: ['CRM_WEBHOOK_KEY'],
          },
        ],
        logs: (logs.results ?? []).map((l) => ({
          id: String(l.id),
          source: String(l.source),
          status: String(l.status),
          summary: String(l.summary),
          receivedAt: String(l.received_at),
        })),
      },
      200,
      corsHeaders,
    );
  }

  return jsonResponse({ error: 'CRM endpoint not found.' }, 404, corsHeaders);
}
