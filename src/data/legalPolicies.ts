export type LegalPolicySlug =
  | 'privacy-policy'
  | 'terms-of-service'
  | 'community-guidelines'
  | 'copyright-takedown'
  | 'cookie-policy'
  | 'data-retention-deletion'
  | 'age-safety'
  | 'reporting-appeals'
  | 'content-streaming'
  | 'contact-grievance';

export interface PolicySection {
  heading: string;
  body: string;
}

export interface LegalPolicyDoc {
  slug: LegalPolicySlug;
  title: string;
  shortDesc: string;
  category: 'Privacy & Data' | 'Platform Rules' | 'Safety & Rights';
  draftStatus: string;
  sections: PolicySection[];
}

export const LEGAL_PLACEHOLDERS = [
  '[PLACEHOLDER: Legal Entity Name / Operator Name]',
  '[PLACEHOLDER: Registered Business / Correspondence Address in India]',
  '[PLACEHOLDER: Data Protection / Privacy Contact Email]',
  '[PLACEHOLDER: Grievance Officer Name, Designation & Email (India IT Rules / DPDPA)]',
  '[PLACEHOLDER: Copyright & Takedown Agent Email]',
  '[PLACEHOLDER: Security Vulnerability Disclosure Contact (e.g., security@...)]',
  '[PLACEHOLDER: Minimum Age / Verifiable Parental Consent Age Threshold]',
  '[PLACEHOLDER: Governing Law City / Jurisdiction Courts in India]',
] as const;

export const LEGAL_POLICIES: LegalPolicyDoc[] = [
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    shortDesc: 'Data categories, processing purposes, API secrets, user rights & Indian privacy draft.',
    category: 'Privacy & Data',
    draftStatus: 'DRAFT FOR REVIEW (DPDP Act, 2023 / IT Act, 2000)',
    sections: [
      {
        heading: '1. Operator & Scope (Draft for Review)',
        body: 'ANIFLIX is operated by [PLACEHOLDER: Legal Entity Name / Operator Name], located at [PLACEHOLDER: Registered Business / Correspondence Address in India]. This draft policy is prepared for legal review under applicable Indian privacy and consumer laws, including the Digital Personal Data Protection Act, 2023 (DPDPA) and Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules. No legal compliance certification is claimed until reviewed by qualified counsel.',
      },
      {
        heading: '2. Categories of User Data',
        body: 'Depending on whether you browse as Guest or sign in optionally:\n• Account Identifiers (authenticated users): email address, display name, handle, avatar initial, role.\n• Anime Watch & Preference Data: anime watchlist IDs, anime watch-progress timestamps, playback resolution/audio preferences, and privacy consent choices.\n• Community Contributions: comments, episode discussions, ratings, likes, and moderation reports.\n• Custom API Configurations: user-supplied HTTPS endpoints, protocol types, declarative JSON mappings, and masked secret hints (e.g., ••••94a2). Raw API secrets are never stored in browser localStorage or frontend logs.',
      },
      {
        heading: '3. Purpose of Processing',
        body: 'Data is processed strictly to provide watchlist persistence, resume-watching synchronization across sessions, community discussion moderation, user-configured anime metadata/subtitle/authorized video integrations, security rate limiting, and incident diagnostics.',
      },
      {
        heading: '4. API Provider Data Handling & Third-Party Services',
        body: 'When Supabase backend mode is enabled, data is hosted via Supabase (PostgreSQL with Row Level Security, Supabase Auth, Supabase Vault, and Supabase Edge Functions). User-configured external APIs (such as AniList, OpenSubtitles, or official YouTube channels) only receive outbound requests explicitly configured by that user via server-side Edge Proxy with SSRF and redirect protections.',
      },
      {
        heading: '5. Security Practices & Your Rights',
        body: 'We implement HTTPS validation, server-side secret isolation, Row Level Security (RLS), HTML/script comment sanitization, and audit logging. Under applicable Indian law (subject to legal verification), users may request access/export, correction, consent withdrawal, grievance redressal, or account deletion from Settings -> Privacy & Security. Contact: [PLACEHOLDER: Data Protection / Privacy Contact Email].',
      },
    ],
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    shortDesc: 'Acceptable use, anime-only platform scope, user API responsibility & liability limits.',
    category: 'Platform Rules',
    draftStatus: 'DRAFT FOR LEGAL REVIEW',
    sections: [
      {
        heading: '1. Platform Scope (Anime Only)',
        body: 'ANIFLIX is exclusively an anime platform supporting anime series, anime movies, OVAs, ONAs, and specials. General live-action films or non-anime television catalogues are excluded.',
      },
      {
        heading: '2. Optional Accounts & Guest Browsing',
        body: 'You may browse public anime metadata, read approved discussions, and store non-secret local preferences as a Guest without registering. Authenticated features (cloud sync, posting comments, and private credentialed API providers) require accurate account details and responsible credential hygiene.',
      },
      {
        heading: '3. User-Configured API Responsibility',
        body: 'If you add custom REST or GraphQL API providers, you represent that you hold valid authorization and comply with each upstream service’s terms of use and rate limits. Attempting SSRF, private-network probing, scraping, or unauthorized stream extraction is strictly prohibited.',
      },
      {
        heading: '4. Governing Law & Placeholders',
        body: 'These Terms are drafted for review under the laws of India, with exclusive jurisdiction subject to verification at [PLACEHOLDER: Governing Law City / Jurisdiction Courts in India]. Operator: [PLACEHOLDER: Legal Entity Name / Operator Name].',
      },
    ],
  },
  {
    slug: 'community-guidelines',
    title: 'Community Guidelines',
    shortDesc: 'Anime review etiquette, mandatory spoiler tags, anti-spam & harassment standards.',
    category: 'Platform Rules',
    draftStatus: 'DRAFT FOR REVIEW',
    sections: [
      {
        heading: '1. Respectful Anime Discussions',
        body: 'ANIFLIX discussions exist for constructive anime reviews and episode reactions. Harassment, hate speech, personal attacks, doxxing, or threats result in immediate removal and account suspension.',
      },
      {
        heading: '2. Spoiler Controls',
        body: 'Mark plot twists, manga endings, and un-aired details using the Spoiler toggle so fellow anime viewers are protected from accidental reveals.',
      },
      {
        heading: '3. Zero Code, Spam & Unsolicited Links',
        body: 'Comments reject HTML tags, script payloads, phishing/airdrop spam, and rapid-fire flooding. Violations trigger automated rate limits and moderator review.',
      },
    ],
  },
  {
    slug: 'copyright-takedown',
    title: 'Copyright & Takedown Policy',
    shortDesc: 'Rights respect, informational metadata rules & copyright complaint workflow.',
    category: 'Safety & Rights',
    draftStatus: 'DRAFT FOR LEGAL REVIEW (Indian Copyright Act / IT Rules)',
    sections: [
      {
        heading: '1. Authorized Sources & Metadata Separation',
        body: 'Metadata, release schedules (including Anime Tosho informational references), and subtitle integrations do not grant video streaming rights. ANIFLIX does not host pirated video files, torrent indexes, or unauthorized stream extractors.',
      },
      {
        heading: '2. Copyright Complaint Workflow',
        body: 'Rights holders or authorized agents may submit a written takedown notice identifying: (a) copyrighted anime work, (b) exact route or identifier on ANIFLIX, (c) proof of authority, and (d) contact details to [PLACEHOLDER: Copyright & Takedown Agent Email] at [PLACEHOLDER: Registered Business / Correspondence Address in India].',
      },
    ],
  },
  {
    slug: 'cookie-policy',
    title: 'Cookie & Local Storage Policy',
    shortDesc: 'Essential client storage, preference toggles & optional analytics disclosure.',
    category: 'Privacy & Data',
    draftStatus: 'DRAFT FOR REVIEW',
    sections: [
      {
        heading: '1. Essential Storage Only by Default',
        body: 'ANIFLIX uses essential local storage / AsyncStorage keys solely to keep your watchlist, continue-watching progress, playback preferences, optional authenticated session, and non-secret public provider settings working reliably across reloads.',
      },
      {
        heading: '2. Analytics & Advertising Disclosure',
        body: 'Third-party advertising slots are disabled by default (`adBannerEnabled: false`) and optional analytics consent defaults to Off. Manage your consent preferences anytime in Settings -> Privacy & Security.',
      },
    ],
  },
  {
    slug: 'data-retention-deletion',
    title: 'Data Retention & Deletion Policy',
    shortDesc: 'Storage timelines, self-service JSON export & account deletion workflow.',
    category: 'Privacy & Data',
    draftStatus: 'DRAFT FOR REVIEW',
    sections: [
      {
        heading: '1. Retention Timelines',
        body: '• Guest Local Data: remains on your device until cleared via Settings -> Reset Local Storage.\n• Authenticated Account Data (Watchlist, History, Providers): retained until you delete items or submit an account deletion request.\n• Security & Provider Health Logs: retained for [PLACEHOLDER: Security Log Retention Window, e.g., 90 days] for abuse prevention and diagnostics.',
      },
      {
        heading: '2. Self-Service Export & Account Deletion',
        body: 'Authenticated users can export non-secret account data (`export_my_user_data`) and submit an account deletion request (`account_deletion_requests`) directly from Settings -> Privacy & Security. Stored API secrets in Vault are purged when a provider or account is deleted.',
      },
    ],
  },
  {
    slug: 'age-safety',
    title: 'Age & Safety Policy',
    shortDesc: 'Age eligibility notice, anime maturity labels & youth protection safeguards.',
    category: 'Safety & Rights',
    draftStatus: 'DRAFT FOR LEGAL REVIEW',
    sections: [
      {
        heading: '1. Age Eligibility',
        body: 'Account registration and community participation require meeting the minimum age / parental consent requirement under applicable Indian law: [PLACEHOLDER: Minimum Age / Verifiable Parental Consent Age Threshold (e.g., 18 years or verifiable parental consent under DPDPA)].',
      },
      {
        heading: '2. Content Ratings & Community Safeguards',
        body: 'Anime entries display maturity classifications (`TV-PG`, `TV-14`, `TV-MA`). Users can report inappropriate comments, spoilers, or harassment directly on any review or episode thread.',
      },
    ],
  },
  {
    slug: 'reporting-appeals',
    title: 'Reporting & Appeals Policy',
    shortDesc: 'How content reports are triaged and how users appeal moderation decisions.',
    category: 'Safety & Rights',
    draftStatus: 'DRAFT FOR REVIEW',
    sections: [
      {
        heading: '1. Submitting a Report',
        body: 'Users may report comments for spoilers, harassment, spam, inappropriate content, or off-topic abuse, or submit general problem/privacy reports in Settings -> Privacy & Security.',
      },
      {
        heading: '2. Moderation Review & Appeals',
        body: 'Reported items are flagged for moderator review with audit logging (`admin_audit_logs`). Users seeking review or appeal of a moderation action may contact [PLACEHOLDER: Grievance Officer Name, Designation & Email (India IT Rules / DPDPA)] with their account handle and comment reference.',
      },
    ],
  },
  {
    slug: 'content-streaming',
    title: 'Content & Streaming Policy',
    shortDesc: 'Exclusive anime catalogue rules, official channels & authorized playback boundary.',
    category: 'Platform Rules',
    draftStatus: 'DRAFT FOR REVIEW',
    sections: [
      {
        heading: '1. Anime-Exclusive Catalogue',
        body: 'ANIFLIX supports anime series, anime movies, OVAs, ONAs, and specials only. Non-anime live-action movies or general television series are outside platform scope.',
      },
      {
        heading: '2. Authorized Playback vs. Metadata',
        body: 'Only providers categorized as Authorized Playback Provider or Official Video Provider (with manually configured official channels such as YouTube Official embeds) appear as playback sources in the player. Metadata presets (e.g., AniList) and subtitle presets (e.g., OpenSubtitles) do not confer streaming rights.',
      },
    ],
  },
  {
    slug: 'contact-grievance',
    title: 'Contact & Grievance Policy',
    shortDesc: 'Grievance Officer placeholder (India IT Rules / DPDPA) & security disclosure contact.',
    category: 'Safety & Rights',
    draftStatus: 'DRAFT FOR LEGAL REVIEW',
    sections: [
      {
        heading: '1. Grievance Redressal Officer (India)',
        body: 'In accordance with Indian Information Technology Rules and Consumer Protection requirements (subject to counsel verification):\n• Grievance Officer: [PLACEHOLDER: Grievance Officer Name & Designation]\n• Email: [PLACEHOLDER: Grievance Officer Email]\n• Address: [PLACEHOLDER: Registered Business / Correspondence Address in India]\n• Target Acknowledgment / Resolution SLA: [PLACEHOLDER: Response SLA per applicable law]',
      },
      {
        heading: '2. Security Vulnerability Disclosure',
        body: 'To report suspected security vulnerabilities, SSRF vectors, or credential exposure responsibly, contact: [PLACEHOLDER: Security Vulnerability Disclosure Contact (e.g., security@...)]. Do not run unauthorized automated load tests against production infrastructure.',
      },
    ],
  },
];

export function getLegalPolicyBySlug(slug?: string): LegalPolicyDoc | undefined {
  return LEGAL_POLICIES.find((p) => p.slug === slug);
}
