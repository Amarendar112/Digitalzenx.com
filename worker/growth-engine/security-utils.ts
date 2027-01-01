export interface NormalizedTarget {
  submittedUrl: string;
  normalizedUrl: string;
  origin: string;
  hostname: string;
}

export function isBlockedHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().trim().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (
    h === 'localhost' ||
    h.endsWith('.localhost') ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h === '::' ||
    h.startsWith('fc') ||
    h.startsWith('fd') ||
    h.startsWith('fe80:')
  ) {
    return true;
  }

  // IPv4 literal checks (private, loopback, link-local, carrier-grade NAT, multicast)
  const ipv4Match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (ipv4Match) {
    const [a, b, c, d] = ipv4Match.slice(1).map((n) => Number.parseInt(n, 10));
    if ([a, b, c, d].some((oct) => oct < 0 || oct > 255)) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
  }

  // Require at least one dot in public hostnames
  if (!h.includes('.')) return true;

  return false;
}

export function validateAndNormalizeHomepageUrl(rawInput: string): NormalizedTarget | { error: string } {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.length > 512) {
    return { error: 'Please enter a valid website URL (for example, https://example.com).' };
  }

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return { error: 'The URL format looks invalid. Include a domain like example.com or https://example.com.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { error: 'Only http:// and https:// public website URLs are supported.' };
  }

  if (parsed.username || parsed.password) {
    return { error: 'URLs containing embedded credentials are not allowed.' };
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return { error: 'Only standard web ports (80 and 443) are permitted.' };
  }

  if (isBlockedHostname(parsed.hostname)) {
    return { error: 'Private, local, or internal network addresses cannot be analyzed.' };
  }

  // Homepage-only enforcement: always normalize path to `/` and strip fragments/query
  const origin = `${parsed.protocol}//${parsed.hostname.toLowerCase()}`;
  return {
    submittedUrl: trimmed,
    normalizedUrl: `${origin}/`,
    origin,
    hostname: parsed.hostname.toLowerCase(),
  };
}

export async function safeBoundedFetch(
  url: string,
  options: {
    timeoutMs?: number;
    maxBytes?: number;
    maxRedirects?: number;
    accept?: string;
    method?: 'GET' | 'HEAD';
  } = {},
): Promise<{
  response: Response;
  finalUrl: string;
  bodyText: string;
  byteLength: number;
  responseTimeMs: number;
}> {
  const timeoutMs = options.timeoutMs ?? 9000;
  const maxBytes = options.maxBytes ?? 260_000;
  const maxRedirects = options.maxRedirects ?? 5;
  const method = options.method ?? 'GET';
  const start = Date.now();

  let currentUrl = url;
  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    const parsed = new URL(currentUrl);
    if (
      (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') ||
      isBlockedHostname(parsed.hostname)
    ) {
      throw new Error('Blocked unsafe redirect target');
    }

    const res = await fetch(currentUrl, {
      method,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DigitalZenX-GrowthEngine/1.0; +https://digitalzenx.com)',
        Accept: options.accept ?? 'text/html,application/xhtml+xml,*/*;q=0.8',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('Location');
      if (!location || hop === maxRedirects) {
        return {
          response: res,
          finalUrl: currentUrl,
          bodyText: '',
          byteLength: 0,
          responseTimeMs: Date.now() - start,
        };
      }
      currentUrl = new URL(location, currentUrl).href;
      continue;
    }

    if (method === 'HEAD' || !res.body) {
      return {
        response: res,
        finalUrl: currentUrl,
        bodyText: '',
        byteLength: 0,
        responseTimeMs: Date.now() - start,
      };
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (total + value.byteLength > maxBytes) {
        chunks.push(value.subarray(0, Math.max(0, maxBytes - total)));
        total = maxBytes;
        await reader.cancel();
        break;
      }
      chunks.push(value);
      total += value.byteLength;
    }

    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }

    return {
      response: res,
      finalUrl: currentUrl,
      bodyText: new TextDecoder().decode(merged),
      byteLength: total,
      responseTimeMs: Date.now() - start,
    };
  }

  throw new Error('Exceeded maximum redirects');
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number.parseInt(num, 10);
      return Number.isFinite(code) && code >= 32 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : ' ';
    });
}
