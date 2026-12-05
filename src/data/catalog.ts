import type { InvestmentPlan } from '../types/bropay';

export const ONBOARDING_SLIDES = [
  {
    id: 'slide-1',
    eyebrow: '01 · Instant Digital Wallet',
    title: 'Move money at lightning speed.',
    description:
      'Add funds via UPI in seconds, pay friends seamlessly, and settle directly to your bank account via the Settlement Window with zero hidden fees.',
    highlightMetric: '0% Fee on UPI Top-Ups',
  },
  {
    id: 'slide-2',
    eyebrow: '02 · Curated Wealth Plans',
    title: 'Grow every rupee with clarity.',
    description:
      'Choose from fixed-yield vaults, 24K digital gold, and high-conviction index funds with transparent ROI and lock-in terms.',
    highlightMetric: 'Up to 18.4% Historical ROI',
  },
  {
    id: 'slide-3',
    eyebrow: '03 · Real-Time Portfolio',
    title: 'Track P&L down to the decimal.',
    description:
      'Monitor your daily returns, asset allocation, and maturity timeline in a crisp, distraction-free dark fintech command center.',
    highlightMetric: 'Live Gain & XIRR Insights',
  },
  {
    id: 'slide-4',
    eyebrow: '04 · Protected by Design',
    title: 'Bank-grade security, Google verified.',
    description:
      'One-tap Google sign-in, verified settlement pools, and biometric app lock keep your wallet and investments safeguarded 24/7.',
    highlightMetric: '256-Bit Encrypted Vault',
  },
];

export const INVESTMENT_PLANS: InvestmentPlan[] = [
  {
    id: 'plan-prime-yield',
    name: 'BroPay Prime Fixed Yield',
    shortName: 'Prime Yield',
    category: 'Fixed Yield',
    roiPct: 11.4,
    unitPrice: 1000,
    unitLabel: 'Bond Face',
    durationMonths: 12,
    durationLabel: '12 Months',
    risk: 'Low',
    minAmount: 1000,
    lockInLabel: 'No early exit penalty after 90 days',
    rating: 'AAA Rated',
    investorsCount: 'Fixed Yield Vault',
    description:
      'Corporate treasury-backed fixed yield instrument offering predictable monthly or maturity interest payouts with low volatility.',
    highlights: [
      'Fixed 11.4% p.a. target annualized return',
      'Backed by A+ and AAA rated short-term commercial paper',
      'Instant redemption to BroPay Wallet post 90-day window',
    ],
    payoutFrequency: 'On Maturity / Monthly',
  },
  {
    id: 'plan-sovereign-gold',
    name: '24K Digital Gold Vault',
    shortName: '24K Gold Vault',
    category: 'Digital Gold',
    roiPct: 13.2,
    unitPrice: 7420,
    unitLabel: 'per gram',
    durationMonths: 24,
    durationLabel: '24 Months',
    risk: 'Low',
    minAmount: 500,
    lockInLabel: 'Zero lock-in · Sell anytime',
    rating: '99.9% Pure',
    investorsCount: 'Insured Bullion',
    description:
      'Accumulate 24K 999.9 pure insured gold stored in Brink’s vaults, paired with a +2.5% annual gold lease bonus.',
    highlights: [
      '100% insured physical gold backing every milligram',
      'Instant sell back to BroPay Wallet at live bullion rates',
      'Start with as little as ₹500',
    ],
    payoutFrequency: 'Market Linked',
  },
  {
    id: 'plan-nifty-alpha',
    name: 'Nifty 50 Momentum Index',
    shortName: 'Nifty Alpha',
    category: 'Equity',
    roiPct: 16.8,
    unitPrice: 248.6,
    unitLabel: 'NAV',
    durationMonths: 36,
    durationLabel: '36 Months',
    risk: 'High',
    minAmount: 1500,
    lockInLabel: 'Flexible · Recommended 3Y+',
    rating: '5-Star Direct',
    investorsCount: 'Large-Cap Equity',
    description:
      'Direct growth equity basket tracking top 30 high-momentum large-cap leaders with 0% platform fee and 3.7% order commission.',
    highlights: [
      '0% platform fee · 3.7% instant order commission',
      'Quarterly automatic momentum rebalancing',
      'Ideal for long-term wealth compounding',
    ],
    payoutFrequency: 'Compounded Growth',
  },
  {
    id: 'plan-balanced-advantage',
    name: 'Dynamic Hybrid Advantage',
    shortName: 'Dynamic Hybrid',
    category: 'Mutual Funds',
    roiPct: 14.1,
    unitPrice: 134.2,
    unitLabel: 'NAV',
    durationMonths: 18,
    durationLabel: '18 Months',
    risk: 'Moderate',
    minAmount: 1000,
    lockInLabel: 'Zero exit load after 12 months',
    rating: '4.8 / 5',
    investorsCount: 'Balanced Allocation',
    description:
      'Automatically shifts between blue-chip equities and sovereign bonds based on market valuations to cushion drawdowns.',
    highlights: [
      'Balanced 60/40 equity-to-debt allocation',
      'Tax-efficient hybrid mutual fund taxation',
      'Dynamic rebalancing across market cycles',
    ],
    payoutFrequency: 'Compounded Growth',
  },
  {
    id: 'plan-liquid-turbo',
    name: 'Turbo Liquid Cash Fund',
    shortName: 'Turbo Liquid',
    category: 'Fixed Yield',
    roiPct: 7.9,
    unitPrice: 1042.5,
    unitLabel: 'NAV',
    durationMonths: 3,
    durationLabel: '3 Months',
    risk: 'Low',
    minAmount: 500,
    lockInLabel: 'Instant T+0 Settlement Window',
    rating: 'Sovereign Grade',
    investorsCount: 'T-Bill Liquidity',
    description:
      'Park idle wallet cash in overnight treasury bills and earn 7.9% p.a. with instant 24x7 transfer back to your wallet.',
    highlights: [
      'Higher yield than traditional savings accounts',
      'Instant liquidity up to ₹50,000 per day',
      'Invested in RBI T-Bills & sovereign money market',
    ],
    payoutFrequency: 'Daily Accrual',
  },
  {
    id: 'plan-global-tech',
    name: 'Global Tech Leaders Index',
    shortName: 'Global Tech',
    category: 'Mutual Funds',
    roiPct: 18.4,
    unitPrice: 312.8,
    unitLabel: 'NAV',
    durationMonths: 36,
    durationLabel: '36 Months',
    risk: 'High',
    minAmount: 2000,
    lockInLabel: 'Zero exit load after 12 months',
    rating: '4.9 / 5',
    investorsCount: 'Global Equities',
    description:
      'Diversified exposure to global semiconductor, cloud infrastructure, and enterprise software compounders.',
    highlights: [
      'Geographic currency diversification in USD equities',
      'Low-cost 0.35% direct expense ratio',
      'Quarterly automated index rebalancing',
    ],
    payoutFrequency: 'Compounded Growth',
  },
];

export const HELP_FAQS = [
  {
    q: 'How fast is the BroPay Settlement Window?',
    a: 'Settlement Window payouts to your linked primary bank account via IMPS complete within 5–15 seconds, 24x7 including weekends.',
  },
  {
    q: 'How is my BroPay account secured?',
    a: 'BroPay uses Google OAuth 2.0 authentication, device-level biometric lock, and 256-bit TLS encryption for all wallet and investment orders.',
  },
  {
    q: 'Can I redeem an investment plan before maturity?',
    a: 'Yes. Digital Gold and Turbo Liquid plans have zero lock-in. Fixed Yield plans allow instant redemption after a 90-day holding window.',
  },
  {
    q: 'Are there any hidden fees on UPI deposits?',
    a: 'No. Adding money via UPI to your BroPay Wallet is 100% free with zero platform surcharge.',
  },
];
