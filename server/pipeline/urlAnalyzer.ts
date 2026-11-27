import dns from 'node:dns/promises';
import net from 'node:net';
import type { UrlReport } from '../../src/types/scamshield.ts';

const SHORTENERS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'cutt.ly',
  'ow.ly',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
  'buff.ly',
  'goo.gl',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'tk',
  'gq',
  'ml',
  'cf',
  'ga',
  'zip',
  'mov',
  'club',
  'vip',
  'icu',
  'work',
  'loan',
  'win',
  'bid',
]);

const KNOWN_BRAND_HOSTS = [
  { brand: 'PayPal', domain: 'paypal.com' },
  { brand: 'Amazon', domain: 'amazon.com' },
  { brand: 'Amazon India', domain: 'amazon.in' },
  { brand: 'Google', domain: 'google.com' },
  { brand: 'Microsoft', domain: 'microsoft.com' },
  { brand: 'Apple', domain: 'apple.com' },
  { brand: 'Netflix', domain: 'netflix.com' },
  { brand: 'SBI', domain: 'sbi.co.in' },
  { brand: 'HDFC Bank', domain: 'hdfcbank.com' },
  { brand: 'ICICI Bank', domain: 'icicibank.com' },
  { brand: 'FedEx', domain: 'fedex.com' },
  { brand: 'DHL', domain: 'dhl.com' },
  { brand: 'India Post', domain: 'indiapost.gov.in' },
  { brand: 'Income Tax India', domain: 'incometax.gov.in' },
  { brand: 'WhatsApp', domain: 'whatsapp.com' },
];

// Simple bounded TTL cache for URL reputation & RDAP lookups (no user submission history stored)
const urlCache = new Map<string, { report: UrlReport; expiresAt: number }>();
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_SIZE = 300;

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a >= 224) return true; // Multicast / reserved
    return false;
  }

  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // ULA
    if (lower.startsWith('fe80:')) return true; // Link-local
    if (lower.startsWith('::ffff:')) {
      return isPrivateOrReservedIp(lower.slice(7));
    }
    return false;
  }

  return true;
}

async function assertSafePublicUrl(rawUrl: string): Promise<URL> {
  const parsed = new URL(rawUrl);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only http and https links are allowed.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.localhost')
  ) {
    throw new Error('Private or local network addresses cannot be scanned.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or internal IP addresses cannot be scanned.');
    }
    return parsed;
  }

  const resolved = await Promise.race([
    dns.lookup(host, { all: true }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('DNS lookup timed out')), 1200)
    ),
  ]);
  if (!resolved.length || resolved.some((entry) => isPrivateOrReservedIp(entry.address))) {
    throw new Error('Link resolves to a private or non-public network address.');
  }

  return parsed;
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function normalizeConfusables(value: string): string {
  return value
    .replace(/0/g, 'o')
    .replace(/1/g, 'l')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/rn/g, 'm');
}

function detectLookalike(hostname: string): string | null {
  const cleanHost = hostname.toLowerCase().replace(/^www\./, '');
  const parts = cleanHost.split('.');
  const rootLabel = parts.length >= 2 ? parts[parts.length - 2] : cleanHost;
  const hostTokens = rootLabel.split('-').filter(Boolean);

  for (const target of KNOWN_BRAND_HOSTS) {
    if (cleanHost === target.domain || cleanHost.endsWith(`.${target.domain}`)) {
      return null; // Official domain
    }
    const targetLabel = target.domain.split('.')[0];
    const normalizedHost = normalizeConfusables(cleanHost);
    if (
      targetLabel.length >= 3 &&
      (cleanHost.includes(targetLabel) || normalizedHost.includes(targetLabel)) &&
      !cleanHost.endsWith(`.${target.domain}`)
    ) {
      return `${target.brand} (${target.domain})`;
    }
    for (const token of [rootLabel, ...hostTokens]) {
      const normToken = normalizeConfusables(token);
      if (
        targetLabel.length >= 4 &&
        (levenshtein(token, targetLabel) <= 2 || levenshtein(normToken, targetLabel) <= 1) &&
        token !== targetLabel
      ) {
        return `${target.brand} (${target.domain})`;
      }
    }
  }
  return null;
}

function getRegistrableDomain(hostname: string): string {
  const parts = hostname.toLowerCase().split('.').filter(Boolean);
  if (parts.length <= 2) return parts.join('.');
  const lastTwo = parts.slice(-2).join('.');
  // Handle common 2-level ccTLDs like co.in, gov.in, co.uk
  if (/^(co|gov|org|ac|net)\.[a-z]{2}$/.test(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return lastTwo;
}

async function fetchRdapDomainAge(hostname: string): Promise<{ ageDays: number | null; createdAt: string | null }> {
  try {
    if (net.isIP(hostname)) return { ageDays: null, createdAt: null };
    const domain = getRegistrableDomain(hostname);
    const res = await fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      signal: AbortSignal.timeout(1400),
      headers: { Accept: 'application/rdap+json, application/json' },
    });
    if (!res.ok) return { ageDays: null, createdAt: null };
    const data = (await res.json()) as {
      events?: Array<{ eventAction?: string; eventDate?: string }>;
    };
    const regEvent = data.events?.find(
      (e) => e.eventAction === 'registration' || e.eventAction === 'created'
    );
    if (!regEvent?.eventDate) return { ageDays: null, createdAt: null };
    const createdMs = Date.parse(regEvent.eventDate);
    if (Number.isNaN(createdMs)) return { ageDays: null, createdAt: null };
    const ageDays = Math.max(0, Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24)));
    return { ageDays, createdAt: regEvent.eventDate.slice(0, 10) };
  } catch {
    return { ageDays: null, createdAt: null };
  }
}

async function checkGoogleSafeBrowsing(url: string): Promise<boolean | null> {
  const apiKey = process.env.GOOGLE_SAFE_BROWSING_API_KEY;
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(2500),
        body: JSON.stringify({
          client: { clientId: 'scamshield', clientVersion: '1.0.0' },
          threatInfo: {
            threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
            platformTypes: ['ANY_PLATFORM'],
            threatEntryTypes: ['URL'],
            threatEntries: [{ url }],
          },
        }),
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as { matches?: unknown[] };
    return Array.isArray(data.matches) && data.matches.length > 0;
  } catch {
    return null;
  }
}

async function checkVirusTotal(url: string): Promise<number | null> {
  const apiKey = process.env.VIRUSTOTAL_API_KEY;
  if (!apiKey) return null;
  try {
    const urlId = Buffer.from(url).toString('base64url');
    const res = await fetch(`https://www.virustotal.com/api/v3/urls/${urlId}`, {
      headers: { 'x-apikey': apiKey },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: { attributes?: { last_analysis_stats?: { malicious?: number; suspicious?: number } } };
    };
    const stats = data.data?.attributes?.last_analysis_stats;
    if (!stats) return null;
    return (stats.malicious ?? 0) + (stats.suspicious ?? 0);
  } catch {
    return null;
  }
}

async function followRedirectsSafely(
  startUrl: string
): Promise<{ finalUrl: string; chain: string[]; pageTitle: string | null; fetchError: string | null }> {
  const chain: string[] = [startUrl];
  let current = startUrl;
  let pageTitle: string | null = null;

  for (let hop = 0; hop < 3; hop++) {
    let parsed: URL;
    try {
      parsed = await assertSafePublicUrl(current);
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Blocked unsafe URL';
      return {
        finalUrl: current,
        chain,
        pageTitle,
        fetchError: `Currently issues are there detecting this link live (${reason}), it will be fixing soon. Structural checks still ran.`,
      };
    }

    try {
      const res = await fetch(parsed.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(1600),
        headers: {
          'User-Agent': 'ScamShield-SafeInspector/1.0',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
        },
      });

      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get('location');
        if (!location) break;
        const nextUrl = new URL(location, parsed).toString();
        if (chain.includes(nextUrl)) break;
        chain.push(nextUrl);
        current = nextUrl;
        continue;
      }

      const contentType = res.headers.get('content-type') ?? '';
      if (contentType.includes('text/html')) {
        const reader = res.body?.getReader();
        if (reader) {
          let bytesRead = 0;
          let htmlSnippet = '';
          const decoder = new TextDecoder('utf-8', { fatal: false });
          while (bytesRead < 65536) {
            const { done, value } = await reader.read();
            if (done) break;
            bytesRead += value.byteLength;
            htmlSnippet += decoder.decode(value, { stream: true });
          }
          reader.cancel().catch(() => {});
          const titleMatch = htmlSnippet.match(/<title[^>]*>([^<]{1,140})<\/title>/i);
          if (titleMatch) {
            pageTitle = titleMatch[1].replace(/\s+/g, ' ').trim();
          }
        }
      }
      break;
    } catch {
      return {
        finalUrl: current,
        chain,
        pageTitle,
        fetchError:
          'Currently issues are there detecting this link live — it will be fixing soon. Structural domain checks still ran.',
      };
    }
  }

  return { finalUrl: current, chain, pageTitle, fetchError: null };
}

export async function analyzeUrlSafely(rawInput: string): Promise<UrlReport> {
  const normalized = /^https?:\/\//i.test(rawInput.trim())
    ? rawInput.trim()
    : `https://${rawInput.trim()}`;

  const cached = urlCache.get(normalized);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.report;
  }

  const riskNotes: string[] = [];
  let initialHost = '';
  try {
    initialHost = new URL(normalized).hostname.toLowerCase();
  } catch {
    return {
      originalUrl: rawInput,
      finalUrl: rawInput,
      hostname: '',
      redirectChain: [],
      isIpAddress: false,
      isShortener: false,
      suspiciousTld: null,
      excessiveSubdomains: false,
      hasPunycodeOrHomoglyph: false,
      lookalikeTarget: null,
      domainAgeDays: null,
      domainCreatedAt: null,
      safeBrowsingFlagged: null,
      virusTotalPositives: null,
      fetchError: 'Invalid link format.',
      pageTitle: null,
      riskNotes: ['The link format looks malformed.'],
    };
  }

  const [redirectInfo, initialRdap, safeBrowsingFlagged, virusTotalPositives] = await Promise.all([
    followRedirectsSafely(normalized),
    fetchRdapDomainAge(initialHost),
    checkGoogleSafeBrowsing(normalized),
    checkVirusTotal(normalized),
  ]);
  let finalHost = initialHost;
  try {
    finalHost = new URL(redirectInfo.finalUrl).hostname.toLowerCase();
  } catch {
    // Keep initialHost
  }

  const isIpAddress = net.isIP(finalHost) !== 0;
  const isShortener = SHORTENERS.has(initialHost.replace(/^www\./, ''));
  const tld = finalHost.split('.').pop() ?? '';
  const suspiciousTld = SUSPICIOUS_TLDS.has(tld) ? `.${tld}` : null;
  const subdomainParts = finalHost.split('.').filter(Boolean);
  const excessiveSubdomains = subdomainParts.length >= 4 && !isIpAddress;
  const hasPunycodeOrHomoglyph =
    finalHost.includes('xn--') || /[^\x00-\x7F]/.test(finalHost);
  const lookalikeTarget = detectLookalike(finalHost);

  const rdap =
    finalHost !== initialHost
      ? await fetchRdapDomainAge(finalHost)
      : initialRdap;

  if (isIpAddress) riskNotes.push('Uses a raw IP address instead of a normal website name.');
  if (isShortener) riskNotes.push('Uses a link shortener that hides the true destination.');
  if (suspiciousTld) riskNotes.push(`Uses a high-risk domain ending (${suspiciousTld}) often seen in spam.`);
  if (excessiveSubdomains) riskNotes.push('Contains unusually many subdomains to disguise the real website.');
  if (hasPunycodeOrHomoglyph) riskNotes.push('Contains special look-alike characters (punycode/homoglyph).');
  if (lookalikeTarget) riskNotes.push(`Looks like a copycat of ${lookalikeTarget}.`);
  if (rdap.ageDays !== null && rdap.ageDays < 45) {
    riskNotes.push(`Very new website: registered only ${rdap.ageDays} days ago (${rdap.createdAt}).`);
  }
  if (redirectInfo.chain.length > 2) {
    riskNotes.push(`Redirects through ${redirectInfo.chain.length - 1} hops before landing.`);
  }
  if (safeBrowsingFlagged === true) {
    riskNotes.push('Flagged as dangerous by Google Safe Browsing.');
  }
  if (virusTotalPositives !== null && virusTotalPositives > 0) {
    riskNotes.push(`Flagged by ${virusTotalPositives} security scanners on VirusTotal.`);
  }

  const report: UrlReport = {
    originalUrl: rawInput,
    finalUrl: redirectInfo.finalUrl,
    hostname: finalHost,
    redirectChain: redirectInfo.chain,
    isIpAddress,
    isShortener,
    suspiciousTld,
    excessiveSubdomains,
    hasPunycodeOrHomoglyph,
    lookalikeTarget,
    domainAgeDays: rdap.ageDays,
    domainCreatedAt: rdap.createdAt,
    safeBrowsingFlagged,
    virusTotalPositives,
    fetchError: redirectInfo.fetchError,
    pageTitle: redirectInfo.pageTitle,
    riskNotes,
  };

  if (urlCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = urlCache.keys().next().value;
    if (oldestKey) urlCache.delete(oldestKey);
  }
  urlCache.set(normalized, { report, expiresAt: Date.now() + CACHE_TTL_MS });

  return report;
}
