import type { ExtractedEntities, RuleSignal } from '../../src/types/scamshield.ts';

interface RuleDefinition {
  id: string;
  category: RuleSignal['category'];
  title: string;
  description: string;
  weight: number;
  patterns: RegExp[];
}

const RULES: RuleDefinition[] = [
  {
    id: 'urgency_pressure',
    category: 'urgency',
    title: 'Urgency or threat of account loss',
    description:
      'Pressures you to act immediately with threats of account suspension, legal arrest, or expiring rewards.',
    weight: 22,
    patterns: [
      /\b(?:act\s+now|urgent(?:ly)?|immediate(?:ly)?|last\s+chance|final\s+(?:warning|notice)|within\s+\d+\s*(?:hours?|hrs?|minutes?)|account\s+(?:will\s+be|has\s+been)\s+(?:blocked|suspended|frozen|closed|terminated)|legal\s+action|arrest\s+warrant|disconnection\s+tonight)\b/i,
      /(?:तुरंत|अंतिम\s+चेतावनी|खाता\s+बंद|ब्लॉक\s+हो\s+जाएगा|बिजली\s+काट|गिरफ्तारी|आज\s+ही\s+करें)/i,
    ],
  },
  {
    id: 'credential_or_remote_access',
    category: 'credential_request',
    title: 'Asks for OTP, PIN, password, or remote-access app',
    description:
      'Legitimate banks and officials never ask for your OTP, PIN, CVV, password, or ask you to install screen-sharing apps.',
    weight: 35,
    patterns: [
      /\b(?:share|send|enter|verify|update)\s+(?:your\s+)?(?:otp|pin|cvv|password|passcode|mpin|upi\s*pin|atm\s*pin)\b/i,
      /\b(?:anydesk|teamviewer|quicksupport|rustdesk|screen\s*share)\b/i,
      /(?:ओटीपी|पिन\s+बताएं|पासवर्ड\s+डालें|एनीडेस्क)/i,
    ],
  },
  {
    id: 'advance_or_untraceable_payment',
    category: 'payment_trap',
    title: 'Requests advance fees, gift cards, crypto, or UPI collect',
    description:
      'Demands upfront "processing", "customs", or "registration" money, gift cards, or cryptocurrency—a classic advance-fee trap.',
    weight: 30,
    patterns: [
      /\b(?:gift\s*card|itunes\s*card|google\s*play\s*card|steam\s*card|bitcoin|usdt|crypto\s*wallet|processing\s+fee|customs?\s+(?:fee|duty|clearance)|registration\s+fee|security\s+deposit|pay\s+to\s+claim|approve\s+(?:the\s+)?upi\s+(?:collect|request)|enter\s+upi\s+pin\s+to\s+receive)\b/i,
      /(?:प्रोसेसिंग\s+फीस|रजिस्ट्रेशन\s+फीस|गिफ्ट\s+कार्ड|कस्टम\s+चार्ज|पैसे\s+पाने\s+के\s+लिए\s+पिन)/i,
    ],
  },
  {
    id: 'too_good_to_be_true',
    category: 'too_good_to_be_true',
    title: 'Too-good-to-be-true prize, return, or job offer',
    description:
      'Promises unexpected lottery winnings, guaranteed investment profits, or high pay for simple liking/review tasks.',
    weight: 26,
    patterns: [
      /\b(?:you\s+(?:have\s+)?won|congratulations[!,\s]+you|lottery|lucky\s+draw|kbc\s+(?:winner|prize)|guaranteed\s+(?:returns?|profit|income)|double\s+your\s+money|earn\s+(?:₹|\$|rs\.?)\s*\d[\d,]+\s*(?:daily|per\s+day|weekly)|like\s+youtube\s+videos|telegram\s+task|part[- ]time\s+job\s+from\s+home)\b/i,
      /(?:लॉटरी|केबीसी|इनाम\s+जीता|रोज़\s+कमाएं|गारंटीड\s+मुनाफा|घर\s+बैठे\s+काम)/i,
    ],
  },
  {
    id: 'brand_impersonation',
    category: 'impersonation',
    title: 'Claims to be a bank, delivery company, or government agency',
    description:
      'Names a trusted institution (bank, courier, tax/police authority, or tech brand) to gain quick trust or fear.',
    weight: 14,
    patterns: [
      /\b(?:sbi|hdfc|icici|axis\s*bank|rbi|reserve\s+bank|income\s+tax|irs|hmrc|india\s+post|fedex|dhl|ups|usps|amazon|paypal|whatsapp|netflix|cyber\s*(?:crime|cell)|police\s+department|customs\s+office|electricity\s+board|kyc\s+update)\b/i,
      /(?:भारतीय\s+रिजर्व\s+बैंक|इनकम\s+टैक्स|केवाईसी|बिजली\s+विभाग|पुलिस|सीबीआई|कस्टम्स)/i,
    ],
  },
  {
    id: 'formatting_oddities',
    category: 'formatting_oddity',
    title: 'Unusual formatting or anonymous forward markers',
    description:
      'Uses heavy ALL-CAPS shouting, multiple exclamation marks, or anonymous "forwarded as received" tags.',
    weight: 10,
    patterns: [
      /(?:forwarded\s+(?:many\s+times|as\s+received)|share\s+(?:with|to)\s+\d+\s+(?:people|groups|friends)|fwd:\s*urgent)/i,
      /!{3,}|[A-Z]{10,}/,
      /(?:ज्यादा\s+से\s+ज्यादा\s+शेयर|आगे\s+भेजें)/i,
    ],
  },
];

const BRAND_DOMAIN_MAP: Array<{ brandPattern: RegExp; brandName: string; officialDomains: string[] }> = [
  { brandPattern: /\bsbi\b|state bank of india/i, brandName: 'SBI', officialDomains: ['sbi.co.in', 'onlinesbi.sbi'] },
  { brandPattern: /\bhdfc\b/i, brandName: 'HDFC Bank', officialDomains: ['hdfcbank.com'] },
  { brandPattern: /\bicici\b/i, brandName: 'ICICI Bank', officialDomains: ['icicibank.com'] },
  { brandPattern: /\bpaypal\b/i, brandName: 'PayPal', officialDomains: ['paypal.com'] },
  { brandPattern: /\bamazon\b/i, brandName: 'Amazon', officialDomains: ['amazon.com', 'amazon.in'] },
  { brandPattern: /\bfedex\b/i, brandName: 'FedEx', officialDomains: ['fedex.com'] },
  { brandPattern: /\bdhl\b/i, brandName: 'DHL', officialDomains: ['dhl.com'] },
  { brandPattern: /\bindia\s*post\b/i, brandName: 'India Post', officialDomains: ['indiapost.gov.in'] },
  { brandPattern: /\bincome\s*tax\b/i, brandName: 'Income Tax Dept', officialDomains: ['incometax.gov.in'] },
  { brandPattern: /\birs\b/i, brandName: 'IRS', officialDomains: ['irs.gov'] },
];

const FREE_EMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
]);

export function runRuleSignals(
  text: string,
  entities: ExtractedEntities
): RuleSignal[] {
  const signals: RuleSignal[] = [];

  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      const match = text.match(pattern);
      if (match) {
        signals.push({
          id: rule.id,
          category: rule.category,
          title: rule.title,
          description: rule.description,
          matchedText: match[0].trim(),
          weight: rule.weight,
        });
        break;
      }
    }
  }

  // Check mismatched sender email / URL domain vs claimed brand
  for (const brand of BRAND_DOMAIN_MAP) {
    if (!brand.brandPattern.test(text)) continue;

    for (const email of entities.emails) {
      const domain = email.split('@')[1]?.toLowerCase() ?? '';
      const isOfficial = brand.officialDomains.some(
        (d) => domain === d || domain.endsWith(`.${d}`)
      );
      if (!isOfficial && (FREE_EMAIL_DOMAINS.has(domain) || domain.length > 0)) {
        signals.push({
          id: `sender_mismatch_email_${brand.brandName.toLowerCase()}`,
          category: 'sender_mismatch',
          title: `Claims to be ${brand.brandName}, but uses unrelated email domain`,
          description: `Official ${brand.brandName} messages come from ${brand.officialDomains.join(' / ')}, not @${domain}.`,
          matchedText: `@${domain}`,
          weight: 28,
        });
        break;
      }
    }

    for (const url of entities.urls) {
      try {
        const hostname = new URL(url).hostname.toLowerCase();
        const isOfficial = brand.officialDomains.some(
          (d) => hostname === d || hostname.endsWith(`.${d}`)
        );
        if (!isOfficial) {
          signals.push({
            id: `sender_mismatch_url_${brand.brandName.toLowerCase()}`,
            category: 'sender_mismatch',
            title: `Mentions ${brand.brandName}, but links to ${hostname}`,
            description: `The link points to "${hostname}", which does not match official ${brand.brandName} domains.`,
            matchedText: hostname,
            weight: 30,
          });
          break;
        }
      } catch {
        // Ignore malformed URLs here; handled in URL analyzer
      }
    }
  }

  return signals;
}
