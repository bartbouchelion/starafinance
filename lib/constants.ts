/**
 * Central copy + configuration.
 * Keeping these here means every page/component stays consistent and the
 * marketing wording is easy to tweak in one place.
 */

export const BRAND = {
  name: "starafinance",
  displayName: "Stara Finance",
  domain: "starafinance.com",
  supportEmail: "support@starafinance.com",
  tagline: "Money coaching that talks back.",
} as const;

export const NAV_LINKS = [
  { label: "Features", href: "/#features" },
  { label: "Pricing", href: "/#pricing" },
];

export type Feature = {
  icon: string; // glyph used in the design
  title: string;
  description: string;
  wide?: boolean; // spans two columns in the feature grid
};

export const FEATURES: Feature[] = [
  {
    icon: "💬",
    title: "AI budget chat",
    description:
      "Describe your income and expenses in your own words. The coach builds a monthly plan and explains every dollar — and remembers the conversation.",
  },
  {
    icon: "🎯",
    title: "Goal tracker",
    description:
      "Set goals like an emergency fund or a trip. Stara works out how much to set aside each week and shows your progress.",
  },
  {
    icon: "💸",
    title: "Spending analyzer",
    description:
      "Paste recent purchases. Stara spots the quiet leaks and gives you two or three painless fixes — no shame, just clarity.",
  },
  {
    icon: "💳",
    title: "Debt payoff planner",
    wide: true,
    description:
      "Enter your balances and rates. Choose avalanche (least interest) or snowball (quick wins) and get a clear, ordered plan to debt-free — with a payoff date you can actually see.",
  },
  {
    icon: "📬",
    title: "Weekly digest",
    description:
      "A short Monday email: how your spending is trending, whether you're on track, and one thing to do this week.",
  },
  {
    icon: "📈",
    title: "Stocks on the rise",
    description:
      "See which major stocks are up today at a glance — clean, organized, and refreshed daily.",
  },
  {
    icon: "💰",
    title: "Net worth percentile",
    description:
      "Enter your net worth and age to see exactly where you stand versus your peers, using real Federal Reserve data.",
  },
  {
    icon: "💯",
    title: "Credit score percentile",
    description:
      "Find out how your credit score ranks nationally — with an encouraging read on where you stand and where you're headed.",
  },
];

export const PRICING = {
  trialDays: 8,
  monthly: {
    priceLabel: "$8",
    per: "/ month",
    sub: "Billed monthly. Cancel anytime.",
    amount: 8,
  },
  yearly: {
    priceLabel: "$6",
    per: "/ month",
    sub: "Billed $72 per year — save 25%.",
    amount: 6,
    yearlyTotal: 72,
    savePct: 25,
  },
  features: [
    "Unlimited AI budget chat",
    "Unlimited goals + progress tracking",
    "Spending habit analyzer",
    "Debt payoff planner (avalanche & snowball)",
    "Personalized weekly money digest",
  ],
};

export const FOOTER_LINKS: Record<string, { label: string; href: string }[]> = {
  Product: [
    { label: "Features", href: "/#features" },
    { label: "Pricing", href: "/#pricing" },
  ],
  Company: [
    { label: "About", href: "/about" },
    { label: "Blog", href: "/blog" },
    { label: "Contact", href: "/contact" },
  ],
  Legal: [
    { label: "Privacy", href: "/privacy" },
    { label: "Terms", href: "/terms" },
    { label: "Security", href: "/security" },
  ],
};

/** Shown beneath every block of AI output (required by spec §9). */
export const AI_DISCLAIMER =
  "Stara Finance provides educational information only and is not financial advice. Always consult a licensed financial advisor for personalized guidance.";

/** Longer disclaimer for the site footer. */
export const FOOTER_DISCLAIMER =
  "Stara Finance provides educational guidance only and is not a licensed financial advisor, broker, or tax professional. Information is for general education and is not personalized investment, legal, or tax advice.";

/* --- Claude API config (used later when we wire chat / analyzer / digest) --- */

// Spec §2 pinned claude-sonnet-4-20250514 (now deprecated). Using the current Sonnet.
export const AI_MODEL = "claude-sonnet-4-6";

export const AI_SYSTEM_PROMPT =
  "You are Stara, a friendly and practical personal finance coach. You give clear, actionable budgeting, savings, and debt-payoff advice in plain English. You never give investment advice or recommend specific stocks, funds, or securities. Keep responses under 150 words. End every response with one specific action the user can take today.";
