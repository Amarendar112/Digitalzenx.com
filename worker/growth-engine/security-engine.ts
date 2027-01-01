import { safeBoundedFetch } from './security-utils';
import type {
  FindingItem,
  HeaderCheck,
  HomepageExtract,
  SecurityAssessmentResult,
  SecurityStatusCategory,
  ThreatIntelCheck,
} from './types';

async function checkHttpRedirectsToHttps(hostname: string): Promise<boolean | null> {
  try {
    const res = await fetch(`http://${hostname}/`, {
      method: 'HEAD',
      redirect: 'manual',
      signal: AbortSignal.timeout(4500),
    });
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('Location') ?? '';
      return /^https:\/\//i.test(loc);
    }
    if (res.status >= 200 && res.status < 300) return false;
    return null;
  } catch {
    return null;
  }
}

async function checkDnsOverHttps(hostname: string): Promise<{ resolved: boolean; records: string[]; provider: string }> {
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(hostname)}&type=A`,
      {
        headers: { Accept: 'application/dns-json' },
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!res.ok) return { resolved: false, records: [], provider: 'Cloudflare DoH' };
    const data = (await res.json()) as {
      Answer?: { data?: string; type?: number }[];
    };
    const records = (data.Answer ?? [])
      .filter((a) => a.type === 1 && typeof a.data === 'string')
      .map((a) => a.data as string)
      .slice(0, 6);
    return { resolved: records.length > 0, records, provider: 'Cloudflare DoH' };
  } catch {
    return { resolved: false, records: [], provider: 'Cloudflare DoH' };
  }
}

async function checkGoogleSafeBrowsing(
  url: string,
  apiKey?: string,
): Promise<ThreatIntelCheck> {
  const key = apiKey?.trim();
  if (!key) {
    return {
      provider: 'Google Safe Browsing',
      status: 'unable_to_verify',
      details: 'SAFE_BROWSING_API_KEY secret not configured on backend.',
    };
  }
  try {
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        signal: AbortSignal.timeout(5000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client: { clientId: 'digitalzenx-growth-engine', clientVersion: '1.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url }],
          },
        }),
      },
    );
    if (!res.ok) {
      return {
        provider: 'Google Safe Browsing',
        status: 'unable_to_verify',
        details: `Returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as { matches?: { threatType?: string }[] };
    if (data.matches && data.matches.length > 0) {
      const types = Array.from(new Set(data.matches.map((m) => m.threatType ?? 'THREAT')));
      return {
        provider: 'Google Safe Browsing',
        status: 'match',
        details: `Confirmed threat match: ${types.join(', ')}.`,
      };
    }
    return {
      provider: 'Google Safe Browsing',
      status: 'clean',
      details: 'No matches in checked Safe Browsing threat lists.',
    };
  } catch {
    return {
      provider: 'Google Safe Browsing',
      status: 'unable_to_verify',
      details: 'Request timed out or unreachable.',
    };
  }
}

async function checkUrlhausHost(hostname: string): Promise<ThreatIntelCheck> {
  try {
    const body = new URLSearchParams({ host: hostname });
    const res = await fetch('https://urlhaus-api.abuse.ch/v1/host/', {
      method: 'POST',
      signal: AbortSignal.timeout(4500),
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'DigitalZenX-GrowthEngine/1.0',
      },
      body: body.toString(),
    });
    if (!res.ok) {
      return {
        provider: 'URLhaus (abuse.ch)',
        status: 'unable_to_verify',
        details: `Public lookup unavailable (HTTP ${res.status}).`,
      };
    }
    const data = (await res.json()) as {
      query_status?: string;
      urls_count?: number;
      blacklists?: Record<string, string>;
    };
    if (data.query_status === 'ok' && (data.urls_count ?? 0) > 0) {
      return {
        provider: 'URLhaus (abuse.ch)',
        status: 'match',
        details: `Public database lists ${data.urls_count} malware-associated URL record(s) for this host.`,
      };
    }
    if (data.query_status === 'no_results' || data.query_status === 'ok') {
      return {
        provider: 'URLhaus (abuse.ch)',
        status: 'clean',
        details: 'No active malware distribution records found for this host.',
      };
    }
    return {
      provider: 'URLhaus (abuse.ch)',
      status: 'unable_to_verify',
      details: `Lookup returned status: ${data.query_status ?? 'unknown'}.`,
    };
  } catch {
    return {
      provider: 'URLhaus (abuse.ch)',
      status: 'unable_to_verify',
      details: 'Public threat lookup timed out or unavailable.',
    };
  }
}

export async function runSecurityAssessment(
  crawl: HomepageExtract,
  safeBrowsingApiKey?: string,
): Promise<SecurityAssessmentResult> {
  const findings: FindingItem[] = [];
  const h = crawl.responseHeaders;

  // Run passive external checks in parallel
  const [httpRedirectsHttps, dnsInfo, safeBrowsing, urlhaus] = await Promise.all([
    crawl.httpsEnabled ? checkHttpRedirectsToHttps(crawl.hostname) : Promise.resolve(false),
    checkDnsOverHttps(crawl.hostname),
    checkGoogleSafeBrowsing(crawl.finalUrl, safeBrowsingApiKey),
    checkUrlhausHost(crawl.hostname),
  ]);

  const threatIntel: ThreatIntelCheck[] = [safeBrowsing, urlhaus];

  // HTTPS check
  if (!crawl.httpsEnabled) {
    findings.push({
      id: 'sec-no-https',
      category: 'Transport Security',
      issue: 'HTTPS not active on homepage',
      evidence: `Final URL loaded over unencrypted HTTP (${crawl.finalUrl}).`,
      severity: 'Critical',
      solution: 'Enable a valid TLS/SSL certificate and enforce HTTPS across all traffic.',
      expectedBenefit: 'Protects visitor data and removes "Not Secure" browser warnings.',
      label: 'Verified',
    });
  } else if (httpRedirectsHttps === false) {
    findings.push({
      id: 'sec-http-no-redirect',
      category: 'Transport Security',
      issue: 'HTTP version does not redirect to HTTPS',
      evidence: `http://${crawl.hostname}/ responded without redirecting to HTTPS.`,
      severity: 'High',
      solution: 'Configure a 301 permanent redirect from http:// to https://.',
      expectedBenefit: 'Prevents visitors from accidentally browsing an unencrypted version.',
      label: 'Verified',
    });
  }

  // Security headers check
  const headerDefs: {
    name: string;
    key: string;
    severity: FindingItem['severity'];
    recommendation: string;
  }[] = [
    {
      name: 'Strict-Transport-Security',
      key: 'strict-transport-security',
      severity: 'High',
      recommendation: 'Add HSTS (e.g., max-age=31536000; includeSubDomains) after verifying HTTPS across subdomains.',
    },
    {
      name: 'Content-Security-Policy',
      key: 'content-security-policy',
      severity: 'High',
      recommendation: 'Deploy a scoped CSP header restricting scripts, styles, and frames to trusted origins.',
    },
    {
      name: 'X-Content-Type-Options',
      key: 'x-content-type-options',
      severity: 'Medium',
      recommendation: 'Set X-Content-Type-Options: nosniff to prevent MIME-sniffing attacks.',
    },
    {
      name: 'Referrer-Policy',
      key: 'referrer-policy',
      severity: 'Low',
      recommendation: 'Set Referrer-Policy: strict-origin-when-cross-origin.',
    },
    {
      name: 'Permissions-Policy',
      key: 'permissions-policy',
      severity: 'Low',
      recommendation: 'Restrict unused browser APIs (camera, microphone, geolocation) via Permissions-Policy.',
    },
    {
      name: 'X-Frame-Options',
      key: 'x-frame-options',
      severity: 'Medium',
      recommendation: 'Set X-Frame-Options: DENY or SAMEORIGIN (or CSP frame-ancestors) to reduce clickjacking risk.',
    },
  ];

  const headers: HeaderCheck[] = [];
  for (const def of headerDefs) {
    const val = h[def.key] ?? null;
    if (val) {
      const isWeak =
        def.key === 'x-content-type-options' && val.trim().toLowerCase() !== 'nosniff';
      headers.push({
        header: def.name,
        present: true,
        value: val.slice(0, 160),
        status: isWeak ? 'warning' : 'pass',
        recommendation: isWeak ? def.recommendation : 'Configured.',
      });
    } else {
      headers.push({
        header: def.name,
        present: false,
        value: null,
        status: 'missing',
        recommendation: def.recommendation,
      });
      findings.push({
        id: `sec-hdr-${def.key}`,
        category: 'Configuration Weakness',
        issue: `Missing ${def.name} header`,
        evidence: `Response header "${def.name}" was not present on homepage response.`,
        severity: def.severity,
        solution: def.recommendation,
        expectedBenefit: 'Hardens browser defenses against injection, sniffing, and framing attacks.',
        label: 'Verified',
      });
    }
  }

  // Mixed content
  if (crawl.mixedContentUrls.length > 0) {
    findings.push({
      id: 'sec-mixed-content',
      category: 'Configuration Weakness',
      issue: 'Mixed content (insecure HTTP resources on HTTPS page)',
      evidence: `Found ${crawl.mixedContentUrls.length} http:// asset reference(s), e.g. ${crawl.mixedContentUrls[0].slice(0, 80)}.`,
      severity: 'High',
      solution: 'Update all script, stylesheet, image, and iframe URLs to HTTPS.',
      expectedBenefit: 'Prevents blocked assets and man-in-the-middle tampering.',
      label: 'Verified',
    });
  }

  // Static malware / suspicious compromise indicator checks (NEVER execute scripts!)
  let hasSuspicious = false;
  let hasConfirmedThreat = threatIntel.some((t) => t.status === 'match');

  for (const check of threatIntel) {
    if (check.status === 'match') {
      findings.push({
        id: `sec-ti-${check.provider}`,
        category: 'Confirmed Threat Match',
        issue: `Threat intelligence match reported by ${check.provider}`,
        evidence: check.details,
        severity: 'Critical',
        solution: 'Immediately isolate the site, inspect server files/database/CMS admins, and request clean recovery.',
        expectedBenefit: 'Prevents visitor compromise, blacklisting, and brand damage.',
        label: 'Verified',
      });
    }
  }

  const allInlineJs = crawl.inlineScripts.join('\n');
  const suspiciousPatterns: { label: string; regex: RegExp; severity: FindingItem['severity'] }[] = [
    {
      label: 'Obfuscated eval(atob(...)) pattern',
      regex: /eval\s*\(\s*atob\s*\(/i,
      severity: 'High',
    },
    {
      label: 'Obfuscated String.fromCharCode decode chain',
      regex: /eval\s*\(\s*.*String\.fromCharCode/i,
      severity: 'High',
    },
    {
      label: 'Potential cryptominer script reference',
      regex: /\b(coinhive|cryptonight|webminepool|minero\.cc)\b/i,
      severity: 'Critical',
    },
    {
      label: 'Unverified document.write script injection',
      regex: /document\.write\s*\(\s*['"][^'"]*<script/i,
      severity: 'Medium',
    },
  ];

  for (const pat of suspiciousPatterns) {
    if (pat.regex.test(allInlineJs)) {
      hasSuspicious = true;
      findings.push({
        id: `sec-pattern-${pat.label.slice(0, 12)}`,
        category: 'Observed Suspicious Indicator',
        issue: pat.label,
        evidence: 'Static pattern matched inside homepage inline <script> (passive inspection; code not executed).',
        severity: pat.severity,
        solution: 'Review the flagged script with a developer to confirm it is legitimate or remove if injected.',
        expectedBenefit: 'Rules out injected malware, redirects, or unauthorized scripts.',
        label: 'Verified',
      });
    }
  }

  // Hidden iframes
  const hiddenIframes = crawl.iframes.filter((f) => f.hidden);
  if (hiddenIframes.length > 0) {
    hasSuspicious = true;
    findings.push({
      id: 'sec-hidden-iframe',
      category: 'Observed Suspicious Indicator',
      issue: 'Hidden iframe detected on homepage',
      evidence: `Found ${hiddenIframes.length} hidden/0px iframe(s), e.g. ${hiddenIframes[0].src.slice(0, 80) || '(no src)'}.`,
      severity: 'Medium',
      solution: 'Confirm each hidden iframe belongs to an authorized analytics/tag tool or remove it.',
      expectedBenefit: 'Reduces drive-by redirect or hidden-frame abuse risk.',
      label: 'Verified',
    });
  }

  // Hidden spam links
  if (crawl.hiddenLinksCount >= 3) {
    hasSuspicious = true;
    findings.push({
      id: 'sec-hidden-links',
      category: 'Observed Suspicious Indicator',
      issue: 'Multiple hidden anchor links detected',
      evidence: `${crawl.hiddenLinksCount} links appear styled hidden (display:none, font-size:0, or far off-screen).`,
      severity: 'Medium',
      solution: 'Audit homepage HTML and CMS plugins to verify none are injected SEO spam links.',
      expectedBenefit: 'Protects search trust and removes potential spam injection footprints.',
      label: 'Verified',
    });
  }

  // Exposed sensitive credential patterns in public HTML
  const secretChecks: { label: string; regex: RegExp }[] = [
    { label: 'Potential AWS Access Key literal', regex: /\bAKIA[0-9A-Z]{16}\b/ },
    { label: 'Potential private key block', regex: /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/ },
    { label: 'Potential hardcoded Stripe live secret', regex: /\bsk_live_[0-9a-zA-Z]{16,}\b/ },
  ];
  for (const sc of secretChecks) {
    if (sc.regex.test(crawl.htmlSnippetForSecurity)) {
      hasSuspicious = true;
      findings.push({
        id: `sec-secret-${sc.label.slice(0, 12)}`,
        category: 'Observed Suspicious Indicator',
        issue: sc.label,
        evidence: 'Pattern matched in publicly delivered homepage source (value redacted).',
        severity: 'Critical',
        solution: 'Immediately rotate the exposed credential and move secrets server-side.',
        expectedBenefit: 'Prevents unauthorized cloud or payment account access.',
        label: 'Verified',
      });
    }
  }

  // Third-party script domain summary (informational)
  const externalDomains = new Set<string>();
  for (const s of crawl.externalScripts) {
    try {
      const host = new URL(s).hostname.toLowerCase();
      if (host !== crawl.hostname && !host.endsWith(`.${crawl.hostname}`)) {
        externalDomains.add(host);
      }
    } catch {
      // ignore
    }
  }
  if (externalDomains.size > 0) {
    findings.push({
      id: 'sec-3p-scripts',
      category: 'Unverified / Review',
      issue: `${externalDomains.size} external script domain(s) loaded`,
      evidence: Array.from(externalDomains).slice(0, 6).join(', '),
      severity: 'Info',
      solution: 'Periodically confirm every third-party script is still needed and comes from a trusted vendor.',
      expectedBenefit: 'Shrinks supply-chain risk and improves page load speed.',
      label: 'Verified',
    });
  }

  // Keep TLS verification note transparent
  if (crawl.httpsEnabled) {
    // Attempt light confirm via safeBoundedFetch isn't exposing cert expiry inside Workers runtime
    findings.push({
      id: 'sec-tls-expiry-note',
      category: 'Unverified / Review',
      issue: 'Full TLS certificate chain & expiry date inspection',
      evidence: 'HTTPS handshake succeeded; raw certificate expiry date is not exposed inside the standard Workers fetch API.',
      severity: 'Info',
      solution: 'Verify certificate auto-renewal inside your CDN/hosting dashboard or SSL monitoring tool.',
      expectedBenefit: 'Avoids unexpected expired-certificate downtime.',
      label: 'Not Available',
    });
  }

  // Determine exact status category requested
  const configWeaknesses = findings.filter(
    (f) => f.category === 'Configuration Weakness' || f.id === 'sec-no-https' || f.id === 'sec-http-no-redirect',
  );
  const allThreatUnable = threatIntel.every((t) => t.status === 'unable_to_verify');

  let statusCategory: SecurityStatusCategory;
  if (hasConfirmedThreat) {
    statusCategory = 'Possible compromise indicators detected';
  } else if (hasSuspicious) {
    statusCategory = 'Suspicious activity detected';
  } else if (allThreatUnable && configWeaknesses.length === 0) {
    statusCategory = 'Unable to verify';
  } else if (configWeaknesses.length > 0) {
    statusCategory = 'Security issues identified';
  } else {
    statusCategory = 'No known indicators detected';
  }

  // Keep unused import clean if safeBoundedFetch isn't used elsewhere
  void safeBoundedFetch;

  return {
    statusCategory,
    httpsEnabled: crawl.httpsEnabled,
    httpRedirectsHttps,
    headers,
    findings,
    threatIntel,
    dnsInfo,
    caveat:
      'Public homepage inspection cannot prove that an entire website is malware-free or has never been hacked. Deeper malware detection requires authorized server file, database, hosting log, or CMS administrator access.',
  };
}
