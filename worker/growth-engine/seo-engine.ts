import type { FindingItem, HomepageExtract, SeoAuditResult, SeoBreakdownItem } from './types';

export function runSeoAudit(crawl: HomepageExtract): SeoAuditResult {
  const findings: FindingItem[] = [];
  const breakdown: SeoBreakdownItem[] = [];

  // 1. Metadata (25 pts)
  let metaEarned = 0;
  if (crawl.title) {
    if (crawl.title.length >= 30 && crawl.title.length <= 65) {
      metaEarned += 8;
    } else {
      metaEarned += 4;
      findings.push({
        id: 'seo-title-length',
        category: 'Metadata',
        issue: 'Homepage title length is suboptimal',
        evidence: `Title length is ${crawl.title.length} characters ("${crawl.title.slice(0, 75)}").`,
        severity: 'Medium',
        solution: 'Keep the homepage <title> between 30 and 65 characters with primary service and brand name.',
        expectedBenefit: 'Improves click-through readability in search results without truncation.',
        label: 'Verified',
      });
    }
  } else {
    findings.push({
      id: 'seo-title-missing',
      category: 'Metadata',
      issue: 'Missing <title> tag',
      evidence: 'No non-empty <title> element found in homepage HTML.',
      severity: 'Critical',
      solution: 'Add a unique, descriptive <title> summarizing the business and primary service.',
      expectedBenefit: 'Helps search engines and visitors understand the page topic immediately.',
      label: 'Verified',
    });
  }

  if (crawl.metaDescription) {
    if (crawl.metaDescription.length >= 90 && crawl.metaDescription.length <= 165) {
      metaEarned += 7;
    } else {
      metaEarned += 4;
      findings.push({
        id: 'seo-desc-length',
        category: 'Metadata',
        issue: 'Meta description length needs refinement',
        evidence: `Meta description is ${crawl.metaDescription.length} characters.`,
        severity: 'Low',
        solution: 'Aim for 120–160 characters summarizing value proposition and a clear action.',
        expectedBenefit: 'Produces cleaner search snippets and better visitor clarity.',
        label: 'Verified',
      });
    }
  } else {
    findings.push({
      id: 'seo-desc-missing',
      category: 'Metadata',
      issue: 'Missing meta description',
      evidence: 'No <meta name="description"> tag detected on the homepage.',
      severity: 'High',
      solution: 'Write a concise 120–160 character meta description matching the core service.',
      expectedBenefit: 'Improves search snippet relevance and social previews.',
      label: 'Verified',
    });
  }

  if (crawl.canonicalUrl) {
    metaEarned += 4;
  } else {
    findings.push({
      id: 'seo-canonical-missing',
      category: 'Metadata',
      issue: 'Missing canonical URL tag',
      evidence: 'No <link rel="canonical"> element detected on the homepage.',
      severity: 'Medium',
      solution: `Add <link rel="canonical" href="${crawl.origin}/" /> to consolidate URL variants.`,
      expectedBenefit: 'Reduces duplicate-URL ambiguity across http/https/www variations.',
      label: 'Verified',
    });
  }

  if (Object.keys(crawl.ogTags).length >= 2) {
    metaEarned += 3;
  } else {
    findings.push({
      id: 'seo-og-missing',
      category: 'Metadata',
      issue: 'Incomplete Open Graph social tags',
      evidence: `Found ${Object.keys(crawl.ogTags).length} og:* tag(s) on the homepage.`,
      severity: 'Low',
      solution: 'Add og:title, og:description, og:image, and og:url for clean sharing previews.',
      expectedBenefit: 'Makes links shared on WhatsApp, LinkedIn, and Facebook look trustworthy.',
      label: 'Verified',
    });
  }

  if (crawl.robotsMeta && /noindex/i.test(crawl.robotsMeta)) {
    findings.push({
      id: 'seo-noindex',
      category: 'Metadata',
      issue: 'Homepage contains noindex directive',
      evidence: `meta robots = "${crawl.robotsMeta}"`,
      severity: 'Critical',
      solution: 'Remove "noindex" from the homepage if it should appear in search engines.',
      expectedBenefit: 'Allows search engines to index the primary business page.',
      label: 'Verified',
    });
  } else {
    metaEarned += 3;
  }

  breakdown.push({
    category: 'Metadata & Social',
    earned: metaEarned,
    max: 25,
    notes: 'Title, description, canonical URL, Open Graph tags, and robots indexability.',
  });

  // 2. Heading Structure (15 pts)
  let headingEarned = 0;
  if (crawl.h1Count === 1) {
    headingEarned += 9;
  } else if (crawl.h1Count === 0) {
    findings.push({
      id: 'seo-h1-missing',
      category: 'Heading Structure',
      issue: 'Missing H1 heading',
      evidence: '0 <h1> headings found on the homepage.',
      severity: 'High',
      solution: 'Add one clear primary <h1> describing what your business offers.',
      expectedBenefit: 'Strengthens topical hierarchy for both readers and crawlers.',
      label: 'Verified',
    });
  } else {
    headingEarned += 5;
    findings.push({
      id: 'seo-h1-multiple',
      category: 'Heading Structure',
      issue: 'Multiple H1 headings detected',
      evidence: `Found ${crawl.h1Count} <h1> elements on the homepage.`,
      severity: 'Medium',
      solution: 'Reserve <h1> for the main hero headline and change secondary ones to <h2>.',
      expectedBenefit: 'Creates a clearer document outline and visual hierarchy.',
      label: 'Verified',
    });
  }

  if (crawl.h2Count >= 2) {
    headingEarned += 6;
  } else {
    headingEarned += Math.min(3, crawl.h2Count * 2);
    findings.push({
      id: 'seo-h2-sparse',
      category: 'Heading Structure',
      issue: 'Limited H2 section structure',
      evidence: `Found ${crawl.h2Count} <h2> and ${crawl.h3Count} <h3> headings.`,
      severity: 'Low',
      solution: 'Organize key homepage sections (services, process, FAQs, contact) under descriptive <h2> tags.',
      expectedBenefit: 'Improves scannability and keyword coverage.',
      label: 'Verified',
    });
  }

  breakdown.push({
    category: 'Heading Structure',
    earned: headingEarned,
    max: 15,
    notes: 'Single clear H1 plus balanced H2/H3 section hierarchy.',
  });

  // 3. Images & Media (15 pts)
  let imgEarned = 0;
  if (crawl.images.length === 0) {
    imgEarned += 8;
    findings.push({
      id: 'seo-no-images',
      category: 'Images',
      issue: 'No homepage images detected in initial HTML',
      evidence: '0 <img> tags found in fetched homepage HTML (images may load via client JS or CSS).',
      severity: 'Low',
      solution: 'Include descriptive, properly sized hero and service photography with alt text.',
      expectedBenefit: 'Increases visual credibility and enables image search discovery.',
      label: 'Verified',
    });
  } else {
    const altRatio = (crawl.images.length - crawl.missingAltCount) / crawl.images.length;
    imgEarned += Math.round(altRatio * 7);
    if (crawl.missingAltCount > 0) {
      findings.push({
        id: 'seo-img-alt',
        category: 'Images',
        issue: 'Images missing alt attributes',
        evidence: `${crawl.missingAltCount} of ${crawl.images.length} homepage images lack descriptive alt text.`,
        severity: crawl.missingAltCount > 3 ? 'High' : 'Medium',
        solution: 'Add concise, descriptive alt text to every informative image.',
        expectedBenefit: 'Improves accessibility for screen readers and image search relevance.',
        label: 'Verified',
      });
    }

    const withDims = crawl.images.filter((i) => i.width && i.height).length;
    if (withDims >= crawl.images.length * 0.7) {
      imgEarned += 3;
    } else {
      findings.push({
        id: 'seo-img-dims',
        category: 'Images',
        issue: 'Images missing explicit width/height attributes',
        evidence: `Only ${withDims} of ${crawl.images.length} images declare both width and height.`,
        severity: 'Medium',
        solution: 'Specify width and height attributes (or CSS aspect-ratio) on homepage images.',
        expectedBenefit: 'Prevents layout shift (CLS) while pages load on mobile.',
        label: 'Verified',
      });
    }

    if (crawl.modernFormatImagesCount > 0) {
      imgEarned += 3;
    } else {
      findings.push({
        id: 'seo-img-format',
        category: 'Images',
        issue: 'No modern image formats detected (WebP/AVIF)',
        evidence: `0 of ${crawl.images.length} images use WebP/AVIF/SVG extensions.`,
        severity: 'Medium',
        solution: 'Serve photos in WebP or AVIF format with responsive compression.',
        expectedBenefit: 'Reduces page weight and speeds up Largest Contentful Paint.',
        label: 'Verified',
      });
    }

    if (crawl.lazyLoadedImagesCount > 0 || crawl.images.length <= 2) {
      imgEarned += 2;
    } else {
      findings.push({
        id: 'seo-img-lazy',
        category: 'Images',
        issue: 'Below-the-fold images lack lazy loading',
        evidence: `${crawl.lazyLoadedImagesCount} of ${crawl.images.length} images include loading="lazy".`,
        severity: 'Low',
        solution: 'Keep the hero image eager and add loading="lazy" to below-the-fold images.',
        expectedBenefit: 'Speeds up initial mobile paint time.',
        label: 'Verified',
      });
    }
  }

  breakdown.push({
    category: 'Images & Media',
    earned: imgEarned,
    max: 15,
    notes: 'Alt text coverage, explicit dimensions, modern formats, and lazy loading.',
  });

  // 4. Technical SEO & Crawlability (25 pts)
  let techEarned = 0;
  if (crawl.httpsEnabled) {
    techEarned += 6;
  } else {
    findings.push({
      id: 'seo-no-https',
      category: 'Technical SEO',
      issue: 'Homepage does not enforce HTTPS',
      evidence: `Final URL protocol is ${crawl.finalUrl.split(':')[0]}.`,
      severity: 'Critical',
      solution: 'Install a valid TLS certificate and redirect all HTTP traffic permanently to HTTPS.',
      expectedBenefit: 'Essential for browser trust, security, and search engine signals.',
      label: 'Verified',
    });
  }

  if (crawl.viewport && /width=device-width/i.test(crawl.viewport)) {
    techEarned += 5;
  } else {
    findings.push({
      id: 'seo-viewport-missing',
      category: 'Technical SEO',
      issue: 'Missing mobile viewport meta tag',
      evidence: crawl.viewport ? `viewport = "${crawl.viewport}"` : 'No viewport meta tag found.',
      severity: 'High',
      solution: 'Add <meta name="viewport" content="width=device-width, initial-scale=1.0" />.',
      expectedBenefit: 'Ensures proper mobile scaling and usability.',
      label: 'Verified',
    });
  }

  if (crawl.robotsTxtAvailable === true) {
    techEarned += 4;
  } else if (crawl.robotsTxtAvailable === false) {
    findings.push({
      id: 'seo-robots-missing',
      category: 'Technical SEO',
      issue: 'robots.txt not accessible',
      evidence: `${crawl.origin}/robots.txt did not return HTTP 2xx.`,
      severity: 'Low',
      solution: 'Publish a clean robots.txt referencing your XML sitemap.',
      expectedBenefit: 'Provides clear crawl guidance to search engines.',
      label: 'Verified',
    });
  }

  if (crawl.sitemapXmlAvailable === true) {
    techEarned += 4;
  } else if (crawl.sitemapXmlAvailable === false) {
    findings.push({
      id: 'seo-sitemap-missing',
      category: 'Technical SEO',
      issue: 'sitemap.xml not accessible at default path',
      evidence: `${crawl.origin}/sitemap.xml did not return HTTP 2xx.`,
      severity: 'Medium',
      solution: 'Generate and publish sitemap.xml and reference it in robots.txt and Search Console.',
      expectedBenefit: 'Improves discovery of important website pages.',
      label: 'Verified',
    });
  }

  if (crawl.schemaTypes.length > 0) {
    techEarned += 4;
  } else {
    findings.push({
      id: 'seo-schema-missing',
      category: 'Technical SEO',
      issue: 'No JSON-LD structured data detected',
      evidence: '0 application/ld+json blocks found on the homepage.',
      severity: 'Medium',
      solution: 'Add Organization / LocalBusiness JSON-LD schema with verified business details.',
      expectedBenefit: 'Helps search engines and answer engines parse business identity accurately.',
      label: 'Verified',
    });
  }

  if (crawl.lang) techEarned += 2;

  breakdown.push({
    category: 'Technical SEO',
    earned: techEarned,
    max: 25,
    notes: 'HTTPS, mobile viewport, robots.txt, sitemap.xml availability, JSON-LD schema, and lang.',
  });

  // 5. Content Depth & Linking (20 pts)
  let contentEarned = 0;
  if (crawl.wordCount >= 250) {
    contentEarned += 10;
  } else if (crawl.wordCount >= 100) {
    contentEarned += 6;
    findings.push({
      id: 'seo-thin-content',
      category: 'Content & Links',
      issue: 'Homepage copy appears concise / light',
      evidence: `Extracted ~${crawl.wordCount} visible words from homepage HTML.`,
      severity: 'Low',
      solution: 'Expand core service summaries, FAQs, and value propositions with clear buyer-focused copy.',
      expectedBenefit: 'Helps visitors evaluate credibility faster and strengthens topical relevance.',
      label: 'Verified',
    });
  } else {
    contentEarned += 2;
    findings.push({
      id: 'seo-very-thin-content',
      category: 'Content & Links',
      issue: 'Very little static text detected on homepage',
      evidence: `Extracted ~${crawl.wordCount} visible words (site may render heavily via client-side JavaScript).`,
      severity: 'High',
      solution: 'Ensure key headings, services, and business details render cleanly in server HTML.',
      expectedBenefit: 'Ensures both search crawlers and fast mobile connections receive core copy.',
      label: 'Verified',
    });
  }

  if (crawl.internalLinksCount >= 3) {
    contentEarned += 6;
  } else {
    contentEarned += Math.min(3, crawl.internalLinksCount);
    findings.push({
      id: 'seo-internal-links',
      category: 'Content & Links',
      issue: 'Few internal homepage links detected',
      evidence: `Found ${crawl.internalLinksCount} internal and ${crawl.externalLinksCount} external links (destinations not crawled).`,
      severity: 'Low',
      solution: 'Link clearly to core service, about, and contact pages directly from navigation and body CTAs.',
      expectedBenefit: 'Helps users and crawlers reach conversion pages easily.',
      label: 'Verified',
    });
  }

  if (crawl.ctaTexts.length >= 1) {
    contentEarned += 4;
  } else {
    findings.push({
      id: 'seo-cta-missing',
      category: 'Content & Links',
      issue: 'No prominent call-to-action link label detected',
      evidence: 'Anchor texts did not match standard action patterns (Contact, Book, Quote, etc.).',
      severity: 'Medium',
      solution: 'Add a clear primary action button above the fold (e.g., Book a Call, Request Quote).',
      expectedBenefit: 'Reduces friction for ready-to-buy visitors.',
      label: 'Verified',
    });
  }

  breakdown.push({
    category: 'Content & Linking',
    earned: contentEarned,
    max: 20,
    notes: 'Static visible word count, internal/external homepage link structure, and CTAs.',
  });

  const score = Math.max(0, Math.min(100, metaEarned + headingEarned + imgEarned + techEarned + contentEarned));

  return {
    score,
    isOfficialGoogleScore: false,
    methodologyNote:
      'Custom transparent Technical SEO score (0–100) calculated solely from observable homepage signals (Metadata 25, Headings 15, Images 15, Technical 25, Content/Links 20). Not an official Google ranking score.',
    breakdown,
    findings,
  };
}
