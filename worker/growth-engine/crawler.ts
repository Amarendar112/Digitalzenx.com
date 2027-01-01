import { decodeHtmlEntities, safeBoundedFetch, type NormalizedTarget } from './security-utils';
import type { HeadingInfo, HomepageExtract, ImageInfo } from './types';

function getAttr(tag: string, name: string): string | null {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'=<>` + '`' + `]+))`, 'i');
  const match = re.exec(tag);
  if (!match) return null;
  const val = match[1] ?? match[2] ?? match[3] ?? '';
  return decodeHtmlEntities(val).trim();
}

function resolveUrl(baseUrl: string, raw: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('javascript:') || trimmed.startsWith('#')) {
    return null;
  }
  try {
    return new URL(trimmed, baseUrl).href;
  } catch {
    return null;
  }
}

function detectImageFormat(src: string): string {
  const clean = src.split('?')[0].split('#')[0].toLowerCase();
  if (clean.endsWith('.avif')) return 'avif';
  if (clean.endsWith('.webp')) return 'webp';
  if (clean.endsWith('.svg')) return 'svg';
  if (clean.endsWith('.png')) return 'png';
  if (clean.endsWith('.jpg') || clean.endsWith('.jpeg')) return 'jpeg';
  if (clean.endsWith('.gif')) return 'gif';
  if (src.startsWith('data:image/')) {
    const m = /^data:image\/([a-z+]+)/i.exec(src);
    return m?.[1] ?? 'inline';
  }
  return 'unknown';
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
}

async function checkFileAvailability(url: string): Promise<boolean | null> {
  try {
    const { response } = await safeBoundedFetch(url, {
      method: 'HEAD',
      timeoutMs: 4000,
      maxBytes: 1024,
      maxRedirects: 2,
    });
    if (response.status >= 200 && response.status < 300) return true;
    if (response.status === 405) {
      const getRes = await safeBoundedFetch(url, {
        method: 'GET',
        timeoutMs: 4000,
        maxBytes: 4096,
        maxRedirects: 2,
      });
      return getRes.response.status >= 200 && getRes.response.status < 300;
    }
    return false;
  } catch {
    return null;
  }
}

export async function crawlHomepageOnly(target: NormalizedTarget): Promise<HomepageExtract> {
  const { response, finalUrl, bodyText: html, byteLength, responseTimeMs } = await safeBoundedFetch(
    target.normalizedUrl,
    {
      timeoutMs: 10_000,
      maxBytes: 280_000,
      maxRedirects: 5,
    },
  );

  const finalParsed = new URL(finalUrl);
  const httpsEnabled = finalParsed.protocol === 'https:';
  const finalOrigin = `${finalParsed.protocol}//${finalParsed.hostname.toLowerCase()}`;
  const contentType = response.headers.get('Content-Type') ?? '';

  const responseHeaders: Record<string, string> = {};
  for (const [k, v] of response.headers.entries()) {
    responseHeaders[k.toLowerCase()] = v;
  }

  // Title
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  const title = stripTags(titleMatch?.[1] ?? '').slice(0, 200);

  // HTML lang
  const htmlTagMatch = /<html\b[^>]*>/i.exec(html);
  const lang = getAttr(htmlTagMatch?.[0] ?? '', 'lang') ?? '';

  // Meta tags
  let metaDescription = '';
  let robotsMeta = '';
  let viewport = '';
  const ogTags: Record<string, string> = {};
  const twitterTags: Record<string, string> = {};

  const metaRegex = /<meta\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  while ((m = metaRegex.exec(html)) !== null) {
    const tag = m[0];
    const name = (getAttr(tag, 'name') ?? '').toLowerCase();
    const prop = (getAttr(tag, 'property') ?? '').toLowerCase();
    const content = getAttr(tag, 'content') ?? '';
    if (!content) continue;

    if (name === 'description' && !metaDescription) metaDescription = content;
    if (name === 'robots' && !robotsMeta) robotsMeta = content;
    if (name === 'viewport' && !viewport) viewport = content;
    if (prop.startsWith('og:')) {
      ogTags[prop] =
        prop === 'og:image' || prop === 'og:image:secure_url'
          ? resolveUrl(finalUrl, content) ?? content
          : content;
    }
    if (name.startsWith('twitter:') || prop.startsWith('twitter:')) {
      twitterTags[name || prop] = content;
    }
  }

  // Canonical & favicon & stylesheets
  let canonicalUrl = '';
  let faviconUrl: string | null = null;
  const stylesheets: string[] = [];
  const mixedContentUrls: string[] = [];

  const linkRegex = /<link\b[^>]*>/gi;
  while ((m = linkRegex.exec(html)) !== null) {
    const tag = m[0];
    const rel = (getAttr(tag, 'rel') ?? '').toLowerCase();
    const href = getAttr(tag, 'href');
    const resolved = resolveUrl(finalUrl, href);
    if (!resolved) continue;

    if (rel.includes('canonical') && !canonicalUrl) canonicalUrl = resolved;
    if (rel.includes('icon') && !faviconUrl) faviconUrl = resolved;
    if (rel.includes('stylesheet')) {
      stylesheets.push(resolved);
      if (httpsEnabled && resolved.startsWith('http://')) {
        mixedContentUrls.push(resolved);
      }
    }
  }

  // Headings H1..H6
  const headings: HeadingInfo[] = [];
  const headingRegex = /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>/gi;
  while ((m = headingRegex.exec(html)) !== null && headings.length < 40) {
    const level = Number.parseInt(m[1][1], 10);
    const text = stripTags(m[2]).slice(0, 180);
    if (text) headings.push({ level, text });
  }
  const h1Count = headings.filter((h) => h.level === 1).length;
  const h2Count = headings.filter((h) => h.level === 2).length;
  const h3Count = headings.filter((h) => h.level === 3).length;

  // Images (inspected on homepage only)
  const images: ImageInfo[] = [];
  const imgRegex = /<img\b[^>]*>/gi;
  while ((m = imgRegex.exec(html)) !== null && images.length < 50) {
    const tag = m[0];
    const rawSrc = getAttr(tag, 'src') ?? getAttr(tag, 'data-src');
    const resolved = resolveUrl(finalUrl, rawSrc) ?? rawSrc ?? '';
    if (!resolved) continue;
    const altAttr = getAttr(tag, 'alt');
    const isInsecure = httpsEnabled && resolved.startsWith('http://');
    if (isInsecure) mixedContentUrls.push(resolved);

    images.push({
      src: resolved,
      alt: altAttr,
      hasAlt: altAttr !== null && altAttr.trim().length > 0,
      width: getAttr(tag, 'width'),
      height: getAttr(tag, 'height'),
      loading: getAttr(tag, 'loading'),
      format: detectImageFormat(resolved),
      isInsecure,
    });
  }
  const missingAltCount = images.filter((img) => !img.hasAlt).length;
  const lazyLoadedImagesCount = images.filter((img) => img.loading?.toLowerCase() === 'lazy').length;
  const modernFormatImagesCount = images.filter((img) =>
    ['webp', 'avif', 'svg'].includes(img.format),
  ).length;

  // Links (COUNT & extract labels only — NEVER crawl destinations!)
  let internalLinksCount = 0;
  let externalLinksCount = 0;
  let hiddenLinksCount = 0;
  const sampleNavLinks: { label: string; href: string }[] = [];
  const ctaTexts: string[] = [];
  const seenNav = new Set<string>();

  const anchorRegex = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  while ((m = anchorRegex.exec(html)) !== null) {
    const attrs = m[1];
    const label = stripTags(m[2]).slice(0, 60);
    const rawHref = getAttr(`<a ${attrs}>`, 'href');
    const style = (getAttr(`<a ${attrs}>`, 'style') ?? '').toLowerCase();

    if (
      /display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0(?:\D|$)|opacity\s*:\s*0(?:\D|$)|left\s*:\s*-\d{3,}/i.test(
        style,
      )
    ) {
      hiddenLinksCount += 1;
    }

    if (rawHref && /^https?:\/\//i.test(rawHref)) {
      try {
        const u = new URL(rawHref);
        if (u.hostname.toLowerCase() === finalParsed.hostname.toLowerCase()) internalLinksCount += 1;
        else externalLinksCount += 1;
      } catch {
        // ignore
      }
    } else if (rawHref && !rawHref.startsWith('#') && !rawHref.startsWith('mailto:') && !rawHref.startsWith('tel:') && !rawHref.startsWith('javascript:')) {
      internalLinksCount += 1;
    }

    if (label && label.length >= 2 && label.length <= 28 && !seenNav.has(label.toLowerCase()) && sampleNavLinks.length < 7) {
      seenNav.add(label.toLowerCase());
      sampleNavLinks.push({ label, href: rawHref ?? '#' });
    }

    if (
      label &&
      /(book|contact|call|get started|quote|enquir|consult|schedule|buy|shop|demo|free|sign up|learn more|explore)/i.test(
        label,
      ) &&
      ctaTexts.length < 8
    ) {
      ctaTexts.push(label);
    }
  }

  // Scripts (static inspection only — NEVER executed!)
  const externalScripts: string[] = [];
  const inlineScripts: string[] = [];
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  while ((m = scriptRegex.exec(html)) !== null) {
    const attrs = m[1];
    const type = (getAttr(`<script ${attrs}>`, 'type') ?? '').toLowerCase();
    if (type.includes('ld+json')) continue;
    const src = resolveUrl(finalUrl, getAttr(`<script ${attrs}>`, 'src'));
    if (src) {
      externalScripts.push(src);
      if (httpsEnabled && src.startsWith('http://')) {
        mixedContentUrls.push(src);
      }
    } else if (m[2].trim()) {
      inlineScripts.push(m[2].trim().slice(0, 2500));
    }
  }

  // Iframes
  const iframes: { src: string; hidden: boolean; sandbox: string | null }[] = [];
  const iframeRegex = /<iframe\b[^>]*>/gi;
  while ((m = iframeRegex.exec(html)) !== null && iframes.length < 20) {
    const tag = m[0];
    const src = resolveUrl(finalUrl, getAttr(tag, 'src')) ?? getAttr(tag, 'src') ?? '';
    const style = (getAttr(tag, 'style') ?? '').toLowerCase();
    const width = getAttr(tag, 'width');
    const height = getAttr(tag, 'height');
    const hidden =
      /display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\D|$)/i.test(style) ||
      width === '0' ||
      height === '0' ||
      width === '1' ||
      height === '1';
    if (httpsEnabled && src.startsWith('http://')) mixedContentUrls.push(src);
    iframes.push({ src, hidden, sandbox: getAttr(tag, 'sandbox') });
  }

  // JSON-LD Structured Data
  const schemaTypes: string[] = [];
  const jsonLdSummary: string[] = [];
  const ldRegex = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  while ((m = ldRegex.exec(html)) !== null && jsonLdSummary.length < 5) {
    const raw = m[1].replace(/\s+/g, ' ').trim();
    if (!raw) continue;
    const typeMatches = raw.match(/"@type"\s*:\s*"([^"]+)"/g) ?? [];
    for (const tm of typeMatches) {
      const val = /:\s*"([^"]+)"/.exec(tm)?.[1];
      if (val && !schemaTypes.includes(val)) schemaTypes.push(val);
    }
    jsonLdSummary.push(raw.slice(0, 1200));
  }

  // Brand hex color hints from inline CSS / theme-color meta
  const brandColors: string[] = [];
  const themeColorMatch = /<meta[^>]+name=["']theme-color["'][^>]+content=["']([^"']+)["']/i.exec(html);
  if (themeColorMatch?.[1]) brandColors.push(themeColorMatch[1].trim());
  const hexMatches = html.match(/#(?:[0-9a-fA-F]{6})\b/g) ?? [];
  for (const hex of hexMatches) {
    const lower = hex.toLowerCase();
    if (lower !== '#ffffff' && lower !== '#000000' && !brandColors.includes(lower)) {
      brandColors.push(lower);
    }
    if (brandColors.length >= 5) break;
  }

  // Clean visible body text (strip scripts/styles/svgs/comments)
  const visibleHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const visibleText = decodeHtmlEntities(
    visibleHtml
      .replace(/<\/(p|div|li|h[1-6]|br|tr|section|article)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .split('\n')
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter((line) => line.length >= 4)
    .slice(0, 140)
    .join('\n')
    .slice(0, 7500);

  const wordCount = visibleText ? visibleText.split(/\s+/).filter(Boolean).length : 0;

  // Displayed contact signals (only what is literally visible on the homepage!)
  const displayedEmails = Array.from(
    new Set((visibleText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? []).slice(0, 4)),
  );
  const displayedPhones = Array.from(
    new Set((visibleText.match(/(?:\+?\d[\d\s\-().]{7,}\d)/g) ?? []).map((p) => p.trim()).slice(0, 4)),
  );

  // Best-effort hero & service snippets directly from homepage
  const heroHeadline = headings.find((h) => h.level === 1)?.text || title.split(/[|\-–—]/)[0]?.trim() || finalParsed.hostname;
  const heroSubheading = metaDescription || visibleText.split('\n').find((l) => l.length > 45 && l.length < 220) || '';
  const serviceSnippets = headings
    .filter((h) => h.level === 2 || h.level === 3)
    .map((h) => h.text)
    .slice(0, 8);

  // Check robots.txt and sitemap.xml AVAILABILITY ONLY (never crawl their listed pages!)
  const [robotsTxtAvailable, sitemapXmlAvailable] = await Promise.all([
    checkFileAvailability(`${finalOrigin}/robots.txt`),
    checkFileAvailability(`${finalOrigin}/sitemap.xml`),
  ]);

  return {
    submittedUrl: target.submittedUrl,
    normalizedUrl: target.normalizedUrl,
    finalUrl,
    origin: finalOrigin,
    hostname: finalParsed.hostname.toLowerCase(),
    httpStatus: response.status,
    httpsEnabled,
    contentType,
    responseTimeMs,
    htmlBytes: byteLength,
    title,
    metaDescription,
    canonicalUrl,
    robotsMeta,
    viewport,
    lang,
    ogTags,
    twitterTags,
    headings,
    h1Count,
    h2Count,
    h3Count,
    images,
    missingAltCount,
    lazyLoadedImagesCount,
    modernFormatImagesCount,
    internalLinksCount,
    externalLinksCount,
    sampleNavLinks,
    externalScripts: Array.from(new Set(externalScripts)).slice(0, 40),
    inlineScripts: inlineScripts.slice(0, 25),
    stylesheets: Array.from(new Set(stylesheets)).slice(0, 30),
    iframes,
    hiddenLinksCount,
    mixedContentUrls: Array.from(new Set(mixedContentUrls)).slice(0, 20),
    schemaTypes,
    jsonLdSummary,
    faviconUrl,
    brandColors,
    displayedPhones,
    displayedEmails,
    ctaTexts: Array.from(new Set(ctaTexts)).slice(0, 6),
    serviceSnippets,
    heroHeadline,
    heroSubheading,
    wordCount,
    visibleText,
    robotsTxtAvailable,
    sitemapXmlAvailable,
    responseHeaders,
    htmlSnippetForSecurity: html.slice(0, 120_000),
  };
}
