import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Coins,
  Flame,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import dailyRoadmapBannerImg from '../assets/images/bropay_daily_roadmap_banner_1796407601347.jpg';
import usdtCommissionBannerImg from '../assets/images/bropay_usdt_commission_banner_1796407601722.jpg';
import bankSecurityBannerImg from '../assets/images/bropay_bank_security_banner_1796407602867.jpg';
import { useAndroidBackHandler } from '../utils/androidBack';
import {
  BonusAmountIcon,
  DailyRoadmapIcon,
  InrCoinIcon,
  RewardCrownIcon,
  TeamRewardsEmblemIcon,
  UsdtCoinIcon,
} from './BroPayStatusIcons';
import {
  ORDER_COMMISSION_PCT,
  USDT_BOOSTED_COMMISSION_PCT,
  USDT_CASH_BONUS_PER_STEP_INR,
  USDT_CASH_BONUS_STEP_INR,
  USDT_DISCOUNT_INR,
  USDT_ORDER_COMMISSION_PCT,
} from '../utils/orders';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
} from '../utils/referrals';
import {
  BOOSTED_ORDER_COMMISSION_PCT,
  ORDER_MILESTONES,
} from '../utils/rewardsPromo';

interface HowBroPayPaysModalProps {
  onOpenOrders: () => void;
  onOpenRewards: () => void;
  onOpenTeam: () => void;
  onOpenWithdrawals: () => void;
  onClose: () => void;
}

interface RoadmapStep {
  step: number;
  id: string;
  shortTitle: string;
  title: string;
  badgeText: string;
  summary: string;
  points: string[];
  accentBg: string;
  accentBorder: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const ROADMAP_STEPS: RoadmapStep[] = [
  {
    step: 1,
    id: 'orders',
    shortTitle: 'Buy Orders',
    title: '1. Catch Live INR & Discounted USDT Orders',
    badgeText: `Up to ${BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% + ₹${USDT_DISCOUNT_INR}/USDT Off`,
    summary:
      'Pick any live INR order or buy USDT OTC below market rate. Pay via verified UPI QR and submit your unique 12-digit UTR.',
    points: [
      `INR Orders pay ${ORDER_COMMISSION_PCT}% base (${BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% during 48h Welcome Boost on ₹4,600+).`,
      `USDT Orders trade ₹${USDT_DISCOUNT_INR}/USDT below market & pay ${USDT_ORDER_COMMISSION_PCT}%–${USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% + ₹${USDT_CASH_BONUS_PER_STEP_INR} cash per ₹${USDT_CASH_BONUS_STEP_INR}.`,
      'Every order locks a unique 12-digit UTR for fast automated verification.',
    ],
    accentBg: 'from-amber-50 via-white to-white dark:from-amber-950/30 dark:via-[#151922] dark:to-[#151922]',
    accentBorder: 'border-amber-300 dark:border-amber-500/35',
    Icon: UsdtCoinIcon,
  },
  {
    step: 2,
    id: 'instant-credit',
    shortTitle: 'Instant Profit',
    title: '2. Automatic Wallet Credit + First Buy Bonus',
    badgeText: `+₹${NEWBIE_FIRST_ORDER_BONUS_INR} First Order Bonus`,
    summary:
      'Once your UTR settles, principal plus full commission land directly in your withdrawable BroPay INR balance.',
    points: [
      `100% principal + instant profit credited automatically to INR Wallet.`,
      `New accounts receive +₹${NEWBIE_FIRST_ORDER_BONUS_INR} extra cash bonus on their very 1st approved order.`,
      'Zero hidden platform fee on buying, holding, or P2P transfers.',
    ],
    accentBg: 'from-emerald-50 via-white to-white dark:from-emerald-950/30 dark:via-[#151922] dark:to-[#151922]',
    accentBorder: 'border-emerald-300 dark:border-emerald-500/35',
    Icon: InrCoinIcon,
  },
  {
    step: 3,
    id: 'daily-rewards',
    shortTitle: 'Milestones',
    title: '3. Daily Check-In & One-Time Order Milestones',
    badgeText: 'Up to +₹400 Order Milestones',
    summary:
      'Collect Daily Check-In cash every day plus one-time cash milestones as you complete 3 to 100 settled buy orders.',
    points: [
      '7-Day Daily Check-In streak credits ₹2 → ₹10 instant cash daily.',
      `One-Time Milestones (3–100 orders): ${ORDER_MILESTONES.map((m) => `${m.count} (+₹${m.bonusInr})`).join(' · ')}.`,
      'Each milestone unlocks once per account upon reaching total completed buy orders.',
    ],
    accentBg: 'from-amber-50 via-yellow-50/40 to-white dark:from-amber-950/30 dark:via-[#151922] dark:to-[#151922]',
    accentBorder: 'border-amber-300 dark:border-amber-500/35',
    Icon: RewardCrownIcon,
  },
  {
    step: 4,
    id: 'referrals',
    shortTitle: 'Team Income',
    title: '4. Build Your Team & Earn Lifetime Commissions',
    badgeText: `₹${REFERRAL_FIRST_ORDER_FLAT_INR} + ${(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% Forever`,
    summary:
      'Share your auto-track referral link on WhatsApp or Telegram. Your code auto-fills when friends join.',
    points: [
      `Earn ₹${REFERRAL_FIRST_ORDER_FLAT_INR} flat + ${(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% when a friend finishes their 1st approved buy order.`,
      `Earn ${(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% automatically on every future buy order your team completes.`,
      'Commissions credit straight into your withdrawable INR cash wallet.',
    ],
    accentBg: 'from-emerald-50 via-white to-white dark:from-emerald-950/30 dark:via-[#151922] dark:to-[#151922]',
    accentBorder: 'border-emerald-300 dark:border-emerald-500/35',
    Icon: TeamRewardsEmblemIcon,
  },
  {
    step: 5,
    id: 'bank-security',
    shortTitle: 'Settlement Window',
    title: '5. Settlement Window & Multi-Layer Security',
    badgeText: 'Bank-Only · ₹0 Fee · Fingerprint Lock',
    summary:
      'Settle earnings directly to your verified Bank Account via the Settlement Window in multiples of ₹10 with full privacy masking.',
    points: [
      'Bank Account details require double-entry confirmation and display only the last 4 digits.',
      'Settlement Window processes strictly to verified Bank Accounts (UPI payouts paused for safety).',
      'Protected by Fingerprint App Lock, 4-digit backup PIN, and Unique UTR deduplication.',
    ],
    accentBg: 'from-slate-50 via-white to-white dark:from-slate-900/50 dark:via-[#151922] dark:to-[#151922]',
    accentBorder: 'border-neutral-300 dark:border-[#2B3242]',
    Icon: BonusAmountIcon,
  },
];

const DAILY_PLANS = [
  {
    id: 'starter',
    label: 'Starter Day',
    ordersText: '3 INR orders (₹3,000 avg)',
    orderProfitInr: 333,
    milestoneInr: 12,
    checkInInr: 4,
    teamInr: 0,
  },
  {
    id: 'pro',
    label: 'Active Trader',
    ordersText: '5 INR + 100 USDT orders',
    orderProfitInr: 1185,
    milestoneInr: 21,
    checkInInr: 6,
    teamInr: 120,
  },
  {
    id: 'leader',
    label: 'Team Leader',
    ordersText: '10 Orders + Active Team',
    orderProfitInr: 2250,
    milestoneInr: 38,
    checkInInr: 10,
    teamInr: 480,
  },
];

export const HowBroPayPaysModal: React.FC<HowBroPayPaysModalProps> = ({
  onOpenOrders,
  onOpenRewards,
  onOpenTeam,
  onOpenWithdrawals,
  onClose,
}) => {
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [selectedPlanId, setSelectedPlanId] = useState<'starter' | 'pro' | 'leader'>('pro');
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  useAndroidBackHandler(true, onClose);

  const currentStep = ROADMAP_STEPS[activeStepIdx] ?? ROADMAP_STEPS[0];
  const CurrentStepIcon = currentStep.Icon;
  const activePlan = DAILY_PLANS.find((p) => p.id === selectedPlanId) ?? DAILY_PLANS[1];
  const estimatedDailyTotal =
    activePlan.orderProfitInr +
    activePlan.milestoneInr +
    activePlan.checkInInr +
    activePlan.teamInr;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F8FA] dark:bg-[#0B0D12] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-bropay-pays-title"
      data-testid="how-bropay-pays-modal"
    >
      {/* Sticky Full-Screen Header */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151922]/95 backdrop-blur-md border-b border-neutral-200 dark:border-[#2B3242]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back from Daily Earning Guide"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 hover:text-neutral-950 hover:border-amber-400 flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <DailyRoadmapIcon className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <h2
                id="how-bropay-pays-title"
                className="text-base sm:text-lg font-extrabold text-neutral-950 truncate"
              >
                How BroPay Pays You Daily
              </h2>
              <p className="text-[11px] font-semibold text-amber-700 truncate">
                Complete Earning Roadmap · Orders, USDT, Team &amp; Security
              </p>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-14 space-y-5">
          {/* Hero Visual Program Banner */}
          <section className="relative rounded-2xl overflow-hidden border border-emerald-500/30 bg-[#0A1815] text-white shadow-sm">
            {!imgErrors.hero ? (
              <div className="relative h-44 sm:h-52 w-full">
                <img
                  src={dailyRoadmapBannerImg}
                  alt="BroPay automated daily earning ecosystem connecting USDT, INR orders, referrals, and secure bank vault"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, hero: true }))}
                  className="w-full h-full object-cover object-center opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07110E] via-[#07110E]/60 to-transparent" />
              </div>
            ) : (
              <div className="h-36 bg-gradient-to-br from-[#0F2A24] via-[#131A16] to-[#0A0A0A]" />
            )}

            <div className="p-4 sm:p-5 -mt-14 relative z-10 space-y-2.5">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFD600] uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Automated Daily Payout Loop</span>
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold leading-tight">
                Buy Orders → Stack Streaks → Invite Team → Settlement Window
              </h3>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                  <p className="text-[10px] text-emerald-200 uppercase font-semibold">INR Orders</p>
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-[#FFD600] mt-0.5">
                    {ORDER_COMMISSION_PCT}% – {BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}%
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                  <p className="text-[10px] text-emerald-200 uppercase font-semibold">USDT OTC</p>
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-emerald-300 mt-0.5">
                    -₹{USDT_DISCOUNT_INR} + {USDT_ORDER_COMMISSION_PCT}%
                  </p>
                </div>
                <div className="p-2 rounded-xl bg-white/10 backdrop-blur-sm border border-white/15">
                  <p className="text-[10px] text-emerald-200 uppercase font-semibold">Referrals</p>
                  <p className="text-xs sm:text-sm font-extrabold font-mono text-white mt-0.5">
                    ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Interactive 5-Step Animated Program Map */}
          <section aria-label="5-Step Earning Program Map" className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-extrabold text-neutral-950 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-amber-600" />
                <span>Interactive Earning Map (Tap Any Step)</span>
              </h3>
              <span className="text-[11px] font-mono font-bold text-amber-700">
                Step {currentStep.step} / {ROADMAP_STEPS.length}
              </span>
            </div>

            {/* Connected Progress Map Nodes */}
            <div className="relative grid grid-cols-5 gap-1.5 items-center">
              <div
                aria-hidden="true"
                className="absolute left-5 right-5 top-5 h-0.5 bg-neutral-200 -z-0"
              />
              <div
                aria-hidden="true"
                className="absolute left-5 top-5 h-0.5 bg-emerald-500 transition-all duration-300 -z-0"
                style={{ width: `calc(${(activeStepIdx / (ROADMAP_STEPS.length - 1)) * 100}% - 2.5rem)` }}
              />
              {ROADMAP_STEPS.map((st, idx) => {
                const active = idx === activeStepIdx;
                const passed = idx < activeStepIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setActiveStepIdx(idx)}
                    data-testid={`roadmap-step-btn-${st.step}`}
                    className="relative z-10 flex flex-col items-center gap-1.5 group"
                  >
                    <span
                      className={`w-10 h-10 rounded-full font-mono text-xs font-extrabold flex items-center justify-center border-2 transition-all duration-200 ${
                        active
                          ? 'bg-[#FFD600] border-[#0A0A0A] text-[#0A0A0A] scale-110 shadow-md'
                          : passed
                          ? 'bg-emerald-500 border-emerald-600 text-white'
                          : 'bg-white border-neutral-300 text-neutral-600 group-hover:border-amber-400'
                      }`}
                    >
                      {st.step}
                    </span>
                    <span
                      className={`text-[10px] font-bold text-center leading-tight truncate max-w-full ${
                        active ? 'text-neutral-950' : 'text-neutral-500'
                      }`}
                    >
                      {st.shortTitle}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Step Detail Card */}
            <div
              data-testid={`roadmap-step-panel-${currentStep.step}`}
              className={`p-4 rounded-2xl bg-gradient-to-br ${currentStep.accentBg} border ${currentStep.accentBorder} shadow-xs space-y-3 transition-all duration-200`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <CurrentStepIcon className="w-10 h-10 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-amber-800 uppercase tracking-wide">
                      {currentStep.badgeText}
                    </p>
                    <h4 className="text-sm sm:text-base font-extrabold text-neutral-950 leading-snug">
                      {currentStep.title}
                    </h4>
                  </div>
                </div>
              </div>

              <p className="text-xs text-neutral-700 leading-relaxed">{currentStep.summary}</p>

              <ul className="space-y-1.5 text-xs text-neutral-800">
                {currentStep.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="flex items-center justify-between pt-2 border-t border-neutral-200/80">
                <button
                  type="button"
                  disabled={activeStepIdx === 0}
                  onClick={() => setActiveStepIdx((i) => Math.max(0, i - 1))}
                  className="min-h-[34px] px-3 rounded-lg bg-white border border-neutral-200 text-xs font-bold text-neutral-700 disabled:opacity-40"
                >
                  ← Previous
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveStepIdx((i) => (i + 1) % ROADMAP_STEPS.length)
                  }
                  className="min-h-[34px] px-3.5 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center gap-1"
                >
                  <span>
                    {activeStepIdx === ROADMAP_STEPS.length - 1 ? 'Restart Map' : 'Next Step'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </section>

          {/* Visual Pillar Banners: USDT/Orders + Bank Security */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <article className="rounded-2xl border border-emerald-200 bg-white overflow-hidden shadow-xs flex flex-col">
              {!imgErrors.usdt ? (
                <img
                  src={usdtCommissionBannerImg}
                  alt="USDT OTC discount buying and automated order commission growth"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, usdt: true }))}
                  className="w-full h-32 object-cover"
                />
              ) : (
                <div className="h-24 bg-gradient-to-r from-emerald-50 to-amber-50" />
              )}
              <div className="p-3.5 space-y-1.5 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                  <Coins className="w-4 h-4 shrink-0" />
                  <span>USDT Buying + Bonus Stack</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Buy USDT via Orders at ₹{USDT_DISCOUNT_INR} below market, earn {USDT_ORDER_COMMISSION_PCT}%–{USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% plus +₹{USDT_CASH_BONUS_PER_STEP_INR} per ₹{USDT_CASH_BONUS_STEP_INR} order, and transfer on-chain with ₹0 fee.
                </p>
              </div>
            </article>

            <article className="rounded-2xl border border-neutral-200 bg-white overflow-hidden shadow-xs flex flex-col">
              {!imgErrors.security ? (
                <img
                  src={bankSecurityBannerImg}
                  alt="Verified bank account settlement with fingerprint lock and security shield"
                  referrerPolicy="no-referrer"
                  onError={() => setImgErrors((p) => ({ ...p, security: true }))}
                  className="w-full h-32 object-cover"
                />
              ) : (
                <div className="h-24 bg-gradient-to-r from-slate-800 to-emerald-900" />
              )}
              <div className="p-3.5 space-y-1.5 flex-1">
                <div className="flex items-center gap-1.5 text-xs font-extrabold text-neutral-950">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Bank Payouts &amp; Vault Protection</span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Masked Bank Account cards reveal only last 4 digits. Protected by Unique 12-digit UTR Lock, Fingerprint App Lock, and zero-fee ×10 ₹ Settlement Window payouts.
                </p>
              </div>
            </article>
          </div>

          {/* Interactive Daily Income Breakdown */}
          <section className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-extrabold text-neutral-950">
                  Daily Earning Potential Example
                </h3>
              </div>
              <span className="text-sm font-mono font-extrabold text-emerald-700 tabular-nums">
                +₹{estimatedDailyTotal.toLocaleString('en-IN')} / day
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {DAILY_PLANS.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  onClick={() => setSelectedPlanId(plan.id as 'starter' | 'pro' | 'leader')}
                  className={`min-h-[36px] px-2 rounded-xl text-xs font-bold transition-colors ${
                    selectedPlanId === plan.id
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'bg-white border border-neutral-200 text-neutral-700 hover:border-amber-400'
                  }`}
                >
                  {plan.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-white border border-neutral-200">
                <p className="text-[10px] text-neutral-500 truncate">{activePlan.ordersText}</p>
                <p className="font-mono font-extrabold text-neutral-950 mt-0.5 tabular-nums">
                  +₹{activePlan.orderProfitInr.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-neutral-200">
                <p className="text-[10px] text-neutral-500 truncate">Order Milestones</p>
                <p className="font-mono font-extrabold text-amber-700 mt-0.5 tabular-nums">
                  +₹{activePlan.milestoneInr}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-neutral-200">
                <p className="text-[10px] text-neutral-500 truncate">Daily Check-In</p>
                <p className="font-mono font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                  +₹{activePlan.checkInInr}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-white border border-neutral-200">
                <p className="text-[10px] text-neutral-500 truncate">Team Referrals</p>
                <p className="font-mono font-extrabold text-emerald-700 mt-0.5 tabular-nums">
                  +₹{activePlan.teamInr}
                </p>
              </div>
            </div>
          </section>

          {/* Direct Action Shortcuts */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOrders();
              }}
              className="min-h-[42px] px-3 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
            >
              <span>Live Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRewards();
              }}
              className="min-h-[42px] px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Rewards</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTeam();
              }}
              className="min-h-[42px] px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Team</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenWithdrawals();
              }}
              className="min-h-[42px] px-3 rounded-xl bg-neutral-100 hover:bg-neutral-200 border border-neutral-200 text-neutral-900 text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Settlement Window</span>
            </button>
          </div>
        </div>
    </div>
  );
};
