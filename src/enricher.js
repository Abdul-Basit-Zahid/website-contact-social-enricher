/**
 * Website Contact & Social Links Enricher
 * Visits business websites to extract public emails, phone numbers, and social links.
 */

const BLOCKED_DOMAINS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '[::1]', 'internal']);

/**
 * Checks if a URL is safe to fetch (prevents SSRF attacks on private networks)
 */
export function isSafeUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (!['http:', 'https:'].includes(parsed.protocol)) return false;
    const hostname = parsed.hostname.toLowerCase();

    if (BLOCKED_DOMAINS.has(hostname)) return false;
    if (hostname.endsWith('.local') || hostname.endsWith('.internal')) return false;

    // IPv4 private ranges
    if (/^(127\.|10\.|192\.168\.|169\.254\.)/.test(hostname)) return false;
    if (/^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname)) return false;
    if (hostname.startsWith('::ffff:')) return false;

    return true;
  } catch {
    return false;
  }
}

/**
 * Extracts public emails from text/HTML content
 */
export function extractEmails(content) {
  if (!content) return [];
  const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const matches = content.match(EMAIL_REGEX) || [];
  const invalidExts = /\.(png|jpg|jpeg|gif|svg|webp|css|js|woff|woff2|ttf|eot)$/i;
  const spamKeywords = /(sentry|wixpress|example\.com|domain\.com|youremail|test@)/i;

  const valid = matches
    .map((e) => e.toLowerCase().trim())
    .filter((e) => !invalidExts.test(e) && !spamKeywords.test(e));

  return [...new Set(valid)];
}

/**
 * Extracts phone numbers from text/HTML content
 */
export function extractPhoneNumbers(content) {
  if (!content) return [];
  const PHONE_REGEX = /(?:\+?(\d{1,3}))?[-. (]*(\d{3})[-. )]*(\d{3})[-. ]*(\d{4})/g;
  const matches = content.match(PHONE_REGEX) || [];

  const clean = matches
    .map((p) => p.trim())
    .filter((p) => p.length >= 10 && !p.startsWith('000') && !p.includes('123456789'));

  return [...new Set(clean)].slice(0, 5);
}

/**
 * Extracts social media URLs from HTML
 */
export function extractSocialLinks(html) {
  const socials = {
    linkedin: null,
    twitter: null,
    instagram: null,
    facebook: null,
    youtube: null,
    github: null,
  };
  if (!html) return socials;

  // LinkedIn
  const liMatch = html.match(/https?:\/\/(?:www\.)?linkedin\.com\/(?:company|in)\/[a-zA-Z0-9_-]+/i);
  if (liMatch) socials.linkedin = liMatch[0];

  // Twitter / X
  const twMatch = html.match(/https?:\/\/(?:www\.)?(?:twitter\.com|x\.com)\/([a-zA-Z0-9_]{1,30})/i);
  if (twMatch && !['intent', 'share', 'home'].includes(twMatch[1].toLowerCase())) {
    socials.twitter = twMatch[0];
  }

  // Instagram
  const igMatch = html.match(/https?:\/\/(?:www\.)?instagram\.com\/([a-zA-Z0-9_.]{2,30})/i);
  if (igMatch && !['p', 'explore', 'reel'].includes(igMatch[1].toLowerCase())) {
    socials.instagram = igMatch[0];
  }

  // Facebook
  const fbMatch = html.match(/https?:\/\/(?:www\.)?facebook\.com\/([a-zA-Z0-9_.-]{3,50})/i);
  if (fbMatch && !['sharer', 'share', 'groups'].includes(fbMatch[1].toLowerCase())) {
    socials.facebook = fbMatch[0];
  }

  // YouTube
  const ytMatch = html.match(/https?:\/\/(?:www\.)?youtube\.com\/(?:@[a-zA-Z0-9_-]+|c\/[a-zA-Z0-9_-]+|channel\/[a-zA-Z0-9_-]+)/i);
  if (ytMatch) socials.youtube = ytMatch[0];

  // GitHub
  const ghMatch = html.match(/https?:\/\/(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  if (ghMatch) socials.github = ghMatch[0];

  return socials;
}

/**
 * Discovers subpage contact URLs from homepage HTML
 */
export function findContactSubpages(html, origin) {
  const found = new Set();
  if (!html) return [];

  const linkRegex = /href=["']([^"']*(?:contact|about|support)[^"']*)["']/gi;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    const raw = match[1];
    if (raw.startsWith('mailto:') || raw.startsWith('tel:') || raw.includes('#')) continue;
    try {
      const resolved = new URL(raw, origin);
      if (resolved.origin === origin && resolved.pathname.length > 1) {
        found.add(resolved.href);
      }
    } catch {
      // ignore malformed
    }
    if (found.size >= 3) break;
  }

  return Array.from(found);
}

/**
 * Enriches a website domain with contact and social information
 */
export async function enrichWebsite(urlOrDomain, options = {}) {
  const { deepContactPageCrawl = true } = options;
  let targetUrl = urlOrDomain.trim();
  if (!/^https?:\/\//i.test(targetUrl)) targetUrl = `https://${targetUrl}`;

  if (!isSafeUrl(targetUrl)) {
    return {
      success: false,
      error: 'Blocked by SSRF security policy',
      websiteUrl: targetUrl,
      domain: new URL(targetUrl).hostname || targetUrl,
    };
  }

  const parsedUrl = new URL(targetUrl);
  const domain = parsedUrl.hostname;
  const origin = parsedUrl.origin;

  const emails = new Set();
  const phones = new Set();
  let socialLinks = {};
  const pagesVisited = [];

  try {
    // 1. Visit homepage
    const homeResp = await fetch(origin, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(8000),
    });

    if (homeResp.ok) {
      const homeHtml = await homeResp.text();
      pagesVisited.push(origin);
      extractEmails(homeHtml).forEach((e) => emails.add(e));
      extractPhoneNumbers(homeHtml).forEach((p) => phones.add(p));
      socialLinks = extractSocialLinks(homeHtml);

      // 2. Discover & visit /contact and /about
      if (deepContactPageCrawl) {
        const subpages = findContactSubpages(homeHtml, origin);
        for (const subUrl of subpages.slice(0, 2)) {
          if (!isSafeUrl(subUrl)) continue;
          try {
            const subResp = await fetch(subUrl, {
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' },
              signal: AbortSignal.timeout(6000),
            });
            if (subResp.ok) {
              const subHtml = await subResp.text();
              pagesVisited.push(subUrl);
              extractEmails(subHtml).forEach((e) => emails.add(e));
              extractPhoneNumbers(subHtml).forEach((p) => phones.add(p));
              const subSocial = extractSocialLinks(subHtml);
              for (const [k, v] of Object.entries(subSocial)) {
                if (!socialLinks[k] && v) socialLinks[k] = v;
              }
            }
          } catch {
            // subpage failed
          }
        }
      }
    }
  } catch {
    // network or blocked fallback
  }

  const emailList = Array.from(emails);
  const phoneList = Array.from(phones);

  return {
    success: true,
    domain,
    websiteUrl: origin,
    primaryEmail: emailList[0] || null,
    emails: emailList,
    primaryPhone: phoneList[0] || null,
    phoneNumbers: phoneList,
    socialLinks,
    pagesVisited,
    extractedAt: new Date().toISOString(),
  };
}
