import React, { useEffect, useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Send,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import bannerFullDailyEarnImg from '../assets/images/banner_full_daily_earn_1796409257721.jpg';
import bannerFullReferralTeamImg from '../assets/images/banner_full_referral_team_1796409259552.jpg';
import bannerFullHighRewardsImg from '../assets/images/banner_full_high_rewards_1796409259096.jpg';
import bannerFullUsdtRateImg from '../assets/images/banner_full_usdt_rate_1796409260893.jpg';
import bannerFullBankPayoutImg from '../assets/images/banner_full_bank_payout_1796409260352.jpg';
import {
  DailyRoadmapIcon,
  FirstBuyRewardIcon,
  InrCoinIcon,
  PendingHourglassIcon,
  PendingTimerIcon,
  RealClaimedBadgeIcon,
  RewardCrownIcon,
  SuccessTickIcon,
  TeamRewardsEmblemIcon,
  UsdtCoinIcon,
} from '../components/BroPayStatusIcons';
import {
  TELEGRAM_COMMUNITY_URL,
  openTelegramCommunity,
} from '../components/FloatingTelegramSupport';
import type { WalletActionKind } from '../components/WalletModals';
import type {
  MainTab,
  OrderFeedConfig,
  Transaction,
  UserProfile,
} from '../types/bropay';
import {
  computeLifetimeCompletedBuyOrders,
  computeTodayOrderCounts,
} from '../utils/bropaySections';
import type { PortfolioSummary } from '../utils/finance';
import { formatCurrency } from '../utils/finance';
import {
  ORDER_COMMISSION_PCT,
  USDT_BOOSTED_COMMISSION_PCT,
  USDT_CASH_BONUS_PER_STEP_INR,
  USDT_CASH_BONUS_STEP_INR,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  USDT_ORDER_COMMISSION_PCT,
} from '../utils/orders';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
} from '../utils/referrals';
import {
  BOOSTED_ORDER_COMMISSION_PCT,
  DAILY_CHECKIN_REWARDS_INR,
  NEW_USER_BOOST_EXTRA_PCT,
  NEW_USER_BOOST_MIN_ORDER_INR,
  evaluateDailyCheckIn,
  formatCountdownHms,
  getWelcomeOfferRemaining,
} from '../utils/rewardsPromo';

interface HomeScreenProps {
  user: UserProfile;
  walletBalance: number;
  usdtBalance: number;
  maskBalances: boolean;
  onToggleMask: () => void;
  portfolioSummary: PortfolioSummary;
  recentTransactions: Transaction[];
  firstBuyClaimed: boolean;
  orderFeedConfig?: OrderFeedConfig;
  onOpenRewards: () => void;
  onOpenUsdtWallet: () => void;
  onOpenDailyGuide: () => void;
  onNavigateTab: (tab: MainTab, planId?: string) => void;
  onOpenWalletAction: (kind: WalletActionKind) => void;
}

type HeroSlideAction = 'order' | 'team' | 'rewards' | 'usdt' | 'guide';

interface HeroSlideItem {
  id: string;
  kicker: string;
  heroValue: string;
  summary: string;
  ctaLabel: string;
  fallbackBgClass: string;
  leftScrimClass: string;
  kickerClass: string;
  heroValueClass: string;
  summaryClass: string;
  ctaClass: string;
  action: HeroSlideAction;
  imageSrc: string;
  imageAlt: string;
}

const HERO_SLIDES: HeroSlideItem[] = [
  {
    id: 'hero-1',
    kicker: '01 · Daily Earning Model',
    heroValue: 'Earn ₹2,000+ / Day',
    summary: '3.7%–5.0% instant profit on verified UPI QR orders',
    ctaLabel: 'Start Orders',
    fallbackBgClass: 'bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#F59E0B]',
    leftScrimClass: 'from-[#2A1500]/75 via-[#2A1500]/35 to-transparent',
    kickerClass: 'text-amber-100',
    heroValueClass: 'text-[#FFD600]',
    summaryClass: 'text-white/95',
    ctaClass: 'bg-[#FFD600] text-neutral-950 hover:bg-[#FFC107]',
    action: 'order',
    imageSrc: bannerFullDailyEarnImg,
    imageAlt: 'Full banner showing gold Indian Rupee coin stacks, rising emerald bars, and upward arrow',
  },
  {
    id: 'hero-2',
    kicker: '02 · Team & Referral Income',
    heroValue: '₹17 + 0.7% Forever',
    summary: 'Flat ₹17 on friend’s 1st order + 0.7% lifetime + ₹30 bonus',
    ctaLabel: 'Invite Team',
    fallbackBgClass: 'bg-gradient-to-br from-[#065F46] via-[#047857] to-[#059669]',
    leftScrimClass: 'from-[#022C22]/55 via-[#022C22]/20 to-transparent',
    kickerClass: 'text-emerald-100',
    heroValueClass: 'text-[#FFD600]',
    summaryClass: 'text-white/95',
    ctaClass: 'bg-[#FFD600] text-neutral-950 hover:bg-[#FFC107]',
    action: 'team',
    imageSrc: bannerFullReferralTeamImg,
    imageAlt: 'Full emerald banner showing gold Rupee coin linked to referral team member medallions',
  },
  {
    id: 'hero-3',
    kicker: '03 · High Commission & Milestones',
    heroValue: 'Up to 5.0% + ₹400',
    summary: '48h +1.3% boost on ₹4,600+ orders & one-time order milestones',
    ctaLabel: 'View Rewards',
    fallbackBgClass: 'bg-gradient-to-br from-[#0F2C7E] via-[#1D4ED8] to-[#1E40AF]',
    leftScrimClass: 'from-[#071645]/55 via-[#071645]/20 to-transparent',
    kickerClass: 'text-blue-100',
    heroValueClass: 'text-[#FFD600]',
    summaryClass: 'text-white/95',
    ctaClass: 'bg-[#FFD600] text-neutral-950 hover:bg-[#FFC107]',
    action: 'rewards',
    imageSrc: bannerFullHighRewardsImg,
    imageAlt: 'Full sapphire banner showing gold crown trophy, stacked Rupee coins, and emerald crystals',
  },
  {
    id: 'hero-4',
    kicker: '04 · USDT Below Market Rate',
    heroValue: '₹3 OFF / USDT + 3.0%',
    summary: 'Plus ₹5 cash per ₹500 order · TRC20, BEP20 & ERC20 wallet',
    ctaLabel: 'Open USDT',
    fallbackBgClass: 'bg-gradient-to-br from-[#0F766E] via-[#0D9488] to-[#115E59]',
    leftScrimClass: 'from-[#042F2E]/55 via-[#042F2E]/20 to-transparent',
    kickerClass: 'text-teal-100',
    heroValueClass: 'text-[#FDE047]',
    summaryClass: 'text-white/95',
    ctaClass: 'bg-white text-teal-950 hover:bg-teal-50',
    action: 'usdt',
    imageSrc: bannerFullUsdtRateImg,
    imageAlt: 'Full teal banner showing Tether USDT metallic coin beside stacked gold Rupee coins',
  },
  {
    id: 'hero-5',
    kicker: '05 · Settlement Window',
    heroValue: '0% Fee · Instant Payout',
    summary: 'Settle principal + rewards anytime via Settlement Window in ₹10 multiples',
    ctaLabel: 'See Earning Map',
    fallbackBgClass: 'bg-gradient-to-br from-[#102A2C] via-[#14373B] to-[#0C2124]',
    leftScrimClass: 'from-[#081618]/65 via-[#081618]/25 to-transparent',
    kickerClass: 'text-emerald-200',
    heroValueClass: 'text-[#34D399]',
    summaryClass: 'text-white/95',
    ctaClass: 'bg-[#FFD600] text-neutral-950 hover:bg-[#FFC107]',
    action: 'guide',
    imageSrc: bannerFullBankPayoutImg,
    imageAlt: 'Full banking banner showing glass and gold bank vault, verified green shield, and upward arrows',
  },
];

const HERO_TRANSLATE_CLASSES = [
  'translate-x-0',
  '-translate-x-[100%]',
  '-translate-x-[200%]',
  '-translate-x-[300%]',
  '-translate-x-[400%]',
] as const;

export const HomeScreen: React.FC<HomeScreenProps> = ({
  user,
  walletBalance,
  usdtBalance,
  maskBalances,
  onToggleMask,
  portfolioSummary: _portfolioSummary,
  recentTransactions,
  firstBuyClaimed,
  orderFeedConfig,
  onOpenRewards,
  onOpenUsdtWallet,
  onOpenDailyGuide,
  onNavigateTab,
  onOpenWalletAction,
}) => {
  const [heroSlideIdx, setHeroSlideIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState<Record<string, boolean>>({});
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setHeroSlideIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  const handleHeroSlideClick = (action: HeroSlideAction) => {
    if (action === 'order') onNavigateTab('order');
    else if (action === 'team') onNavigateTab('team');
    else if (action === 'rewards') onOpenRewards();
    else if (action === 'usdt') onOpenUsdtWallet();
    else onOpenDailyGuide();
  };

  const stepHeroSlide = (delta: number) => {
    setHeroSlideIdx((prev) => (prev + delta + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const todayCounts = useMemo(
    () => computeTodayOrderCounts(recentTransactions),
    [recentTransactions]
  );

  const lifetimeBuyOrders = useMemo(
    () => computeLifetimeCompletedBuyOrders(recentTransactions),
    [recentTransactions]
  );

  const welcomeOffer = useMemo(
    () => getWelcomeOfferRemaining(user.welcomeOfferExpiresAt, nowMs),
    [user.welcomeOfferExpiresAt, nowMs]
  );

  const dailyCheckIn = useMemo(() => {
    const res = evaluateDailyCheckIn({
      lastCheckInDate: user.dailyCheckInDate,
      currentStreak: user.dailyCheckInStreak,
      now: new Date(nowMs),
    });
    const displayStreakDay =
      ((Math.max(1, res.nextStreak) - 1) % DAILY_CHECKIN_REWARDS_INR.length) + 1;
    return {
      ...res,
      canClaim: res.canClaimToday,
      claimedToday: !res.canClaimToday,
      displayStreakDay,
      todayRewardInr: res.rewardInr,
    };
  }, [user.dailyCheckInDate, user.dailyCheckInStreak, nowMs]);

  const usdtMarketRate = orderFeedConfig?.usdtMarketRateInr ?? USDT_MARKET_PRICE_INR;
  const usdtBuyRate =
    orderFeedConfig?.usdtBuyRateInr ?? Math.max(1, usdtMarketRate - USDT_DISCOUNT_INR);
  const usdtSellRate = orderFeedConfig?.usdtSellRateInr ?? usdtMarketRate;
  const usdtInrValue = Math.round(usdtBalance * usdtSellRate * 100) / 100;

  const quickActions: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    onClick: () => void;
    highlight?: boolean;
  }[] = [
    {
      id: 'add-money',
      label: 'Add',
      icon: ArrowDownLeft,
      onClick: () => onNavigateTab('order'),
      highlight: true,
    },
    {
      id: 'order-now',
      label: 'Orders',
      icon: ShoppingBag,
      onClick: () => onNavigateTab('order'),
    },
    {
      id: 'withdraw',
      label: 'Settlement',
      icon: ArrowUpRight,
      onClick: () => onOpenWalletAction('withdraw'),
    },
    {
      id: 'transfer',
      label: 'Send',
      icon: Send,
      onClick: () => onOpenWalletAction('transfer'),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Greeting row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 min-w-0 text-xs text-neutral-500 leading-tight">
            <span className="truncate min-w-0 font-mono">{user.upiId}</span>
            <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
            <span className="shrink-0 whitespace-nowrap font-semibold text-emerald-600">Verified</span>
            <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
            <span
              data-testid="home-daily-limit"
              className="shrink-0 whitespace-nowrap font-mono font-semibold text-neutral-700 tabular-nums"
            >
              Limit ₹{(user.dailyWithdrawalAmountLimit ?? 200000).toLocaleString('en-IN')}/day
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-neutral-950 tracking-tight leading-tight truncate mt-0.5">
            {user.name}
          </h1>
        </div>
      </div>

      {/* SECTION 0: Compact 48-Hour Welcome Boost Strip */}
      {welcomeOffer.active && (
        <section
          aria-label="48 Hour Welcome Commission Boost"
          data-testid="welcome-boost-banner"
          className="px-3.5 py-2 rounded-xl bg-neutral-950 text-white border border-amber-400/50 shadow-xs flex items-center justify-between gap-2.5"
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className="w-7 h-7 rounded-lg bg-[#FFD600]/15 border border-[#FFD600]/40 flex items-center justify-center shrink-0">
              <Flame className="w-3.5 h-3.5 text-[#FFD600]" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0 text-xs leading-tight">
                <span className="font-extrabold text-[#FFD600] whitespace-nowrap">
                  {BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% Boost
                </span>
                <span aria-hidden="true" className="text-neutral-600">·</span>
                <span className="text-neutral-200 truncate">
                  +{NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% on ₹{NEW_USER_BOOST_MIN_ORDER_INR.toLocaleString('en-IN')}+
                </span>
              </div>
              <div
                data-testid="welcome-boost-timer"
                className="flex items-center gap-1 text-[11px] font-mono font-bold text-amber-300 tabular-nums mt-0.5 leading-none"
              >
                <PendingTimerIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Ends in {formatCountdownHms(welcomeOffer.remainingMs)}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('order')}
            data-testid="welcome-boost-cta"
            className="min-h-[34px] px-3 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center gap-1 shrink-0 whitespace-nowrap transition-colors"
          >
            <span>Order</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* SECTION 1: Full-Bleed 16:9 Earning-Model Hero Carousel */}
      <section
        aria-label="BroPay Earning Model Highlights"
        data-testid="home-hero-carousel"
        data-active-slide={heroSlideIdx}
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        onTouchStart={(e) => {
          setHeroPaused(true);
          setTouchStartX(e.touches[0]?.clientX ?? null);
        }}
        onTouchEnd={(e) => {
          const endX = e.changedTouches[0]?.clientX;
          if (touchStartX !== null && typeof endX === 'number') {
            const deltaX = endX - touchStartX;
            if (deltaX > 36) stepHeroSlide(-1);
            else if (deltaX < -36) stepHeroSlide(1);
          }
          setTouchStartX(null);
          setHeroPaused(false);
        }}
        className="group relative w-full overflow-hidden rounded-2xl border border-neutral-200/80 shadow-sm aspect-[16/9] sm:aspect-[16/7.2] lg:aspect-auto lg:h-[300px]"
      >
        <div
          className={`flex h-full w-full transform-gpu will-change-transform transition-transform duration-500 ease-out ${
            HERO_TRANSLATE_CLASSES[heroSlideIdx] ?? 'translate-x-0'
          }`}
        >
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => handleHeroSlideClick(slide.action)}
              data-testid={`hero-slide-${idx}`}
              aria-label={`${slide.kicker} ${slide.heroValue} ${slide.summary}`}
              className={`relative w-full h-full shrink-0 text-left block overflow-hidden ${slide.fallbackBgClass} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFD600]`}
            >
              {/* Full-Bleed Edge-to-Edge Banner Artwork */}
              {!heroImgFailed[slide.id] && (
                <img
                  src={slide.imageSrc}
                  alt={slide.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setHeroImgFailed((prev) => ({ ...prev, [slide.id]: true }))
                  }
                  className="absolute inset-0 w-full h-full object-cover object-right opacity-100 pointer-events-none select-none"
                />
              )}

              {/* Left-Edge Contrast Feather Only (Right Graphic Remains 100% Untouched) */}
              <div
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-[68%] bg-gradient-to-r ${slide.leftScrimClass} pointer-events-none`}
              />

              {/* Crisp Left Copy Zone */}
              <div className="relative z-10 h-full px-4 sm:px-7 lg:px-9 pt-2.5 pb-6 flex flex-col justify-center items-start max-w-[60%] sm:max-w-[55%]">
                <p
                  className={`text-[10px] sm:text-xs font-bold leading-tight tracking-tight truncate max-w-full ${slide.kickerClass}`}
                >
                  {slide.kicker}
                </p>
                <p
                  className={`text-base sm:text-[28px] lg:text-[32px] font-extrabold leading-tight tracking-tight tabular-nums mt-0.5 ${slide.heroValueClass}`}
                >
                  {slide.heroValue}
                </p>
                <p
                  className={`text-[11px] sm:text-sm font-medium leading-snug mt-1 line-clamp-2 max-w-md ${slide.summaryClass}`}
                >
                  {slide.summary}
                </p>
                <span
                  className={`mt-2 sm:mt-2.5 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-extrabold whitespace-nowrap shadow-xs transition-colors ${slide.ctaClass}`}
                >
                  <span>{slide.ctaLabel}</span>
                  <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Desktop Prev / Next Arrow Controls */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            stepHeroSlide(-1);
          }}
          aria-label="Previous banner"
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-neutral-200 text-neutral-900 shadow-sm absolute left-3 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            stepHeroSlide(1);
          }}
          aria-label="Next banner"
          className="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-neutral-200 text-neutral-900 shadow-sm absolute right-3 top-1/2 -translate-y-1/2 z-20 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Pagination Dots */}
        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1"
          role="group"
          aria-label="Hero banner slides"
        >
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show banner ${idx + 1}`}
              aria-pressed={heroSlideIdx === idx}
              data-testid={`hero-dot-${idx}`}
              onClick={() => setHeroSlideIdx(idx)}
              className="p-1 flex items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD600]"
            >
              <span
                className={`block h-1.5 rounded-full transition-all duration-200 ${
                  heroSlideIdx === idx
                    ? 'w-5 bg-[#FFD600]'
                    : 'w-1.5 bg-white/55 hover:bg-white/85'
                }`}
              />
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 2: Separated INR Wallet & USDT Wallet Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 items-stretch">
        {/* INR Wallet Card */}
        <section
          aria-label="INR Wallet"
          data-testid="home-inr-wallet-card"
          className="min-w-0 p-4 sm:p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs flex flex-col justify-between overflow-hidden"
        >
          <div className="flex items-start justify-between gap-2 min-w-0">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-xs leading-none text-neutral-500 min-w-0">
                <span className="font-bold text-neutral-700 shrink-0">INR Wallet</span>
                <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                <span className="font-mono truncate">1 BROPAY = 1 INR</span>
              </div>
              <div className="flex items-center gap-2.5 mt-2.5 min-w-0">
                <InrCoinIcon className="w-8 h-8 shrink-0" />
                <p
                  data-testid="home-wallet-balance"
                  className="text-2xl sm:text-[28px] font-extrabold font-mono text-neutral-950 tracking-tight tabular-nums leading-none truncate min-w-0"
                >
                  {formatCurrency(walletBalance, maskBalances)}
                </p>
              </div>
              <p className="text-xs text-neutral-500 leading-tight mt-2 truncate">
                IMPS &amp; UPI enabled · Zero top-up fee
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleMask}
              aria-label={maskBalances ? 'Show wallet balance' : 'Hide wallet balance'}
              className="min-h-[38px] min-w-[38px] rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-600 hover:text-amber-700 transition-colors shrink-0"
            >
              {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            </button>
          </div>

          <div className="grid grid-cols-4 gap-1.5 sm:gap-2 mt-4">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.id}
                  type="button"
                  onClick={action.onClick}
                  className={`min-h-[50px] px-1 sm:px-2 py-2 rounded-xl flex flex-col items-center justify-center gap-1.5 transition-colors min-w-0 ${
                    action.highlight
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : 'bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-950'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      action.highlight ? 'text-[#0A0A0A]' : 'text-amber-600'
                    }`}
                  />
                  <span className="text-[10.5px] sm:text-xs font-semibold leading-tight tracking-tight text-center whitespace-nowrap">
                    {action.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* USDT Wallet Card (BroPay Sunset Orange Accent) */}
        <section
          aria-label="USDT Wallet"
          data-testid="home-usdt-wallet-card"
          className="relative min-w-0 p-4 sm:p-5 rounded-2xl bg-[#F97316] bg-gradient-to-br from-[#FF9A2E] via-[#F97316] to-[#EA580C] text-[#0A0A0A] border border-orange-600/75 shadow-sm flex flex-col justify-between gap-3.5 overflow-hidden"
        >
          {/* Ambient warm highlight & depth */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-white/25 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-orange-950/20 blur-2xl"
          />

          {/* Top Row: Label + Live Discount Rate */}
          <div className="relative z-10 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 text-xs leading-none min-w-0">
              <span className="font-extrabold text-[#0A0A0A] shrink-0">USDT Wallet</span>
              <span aria-hidden="true" className="text-[#0A0A0A]/40 shrink-0">·</span>
              <span className="font-mono text-[11px] font-semibold text-[#431407] truncate">
                TRC20 / BEP20 / ERC20
              </span>
            </div>
            <div className="px-2 py-1 rounded-lg bg-[#0A0A0A] text-[11px] font-mono tabular-nums inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap shadow-xs">
              <span className="line-through text-neutral-400">
                ₹{usdtMarketRate.toFixed(0)}
              </span>
              <span className="font-extrabold text-[#FF9A2E]">
                ₹{usdtBuyRate.toFixed(2).replace(/\.00$/, '')}/USDT
              </span>
            </div>
          </div>

          {/* Middle Row: Balance + Valuation & Commission Strip */}
          <div className="relative z-10 space-y-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-[#0A0A0A] flex items-center justify-center shrink-0 shadow-xs">
                <UsdtCoinIcon className="w-7 h-7" />
              </div>
              <div className="min-w-0 flex-1">
                <p
                  data-testid="home-usdt-balance"
                  className="text-2xl sm:text-[30px] font-extrabold font-mono text-[#0A0A0A] tracking-tight tabular-nums leading-none truncate"
                >
                  {maskBalances ? '••••• USDT' : `${usdtBalance.toFixed(2)} USDT`}
                </p>
                <p className="text-[11px] font-semibold text-[#431407] leading-tight mt-1 truncate">
                  ₹{Math.max(0, usdtMarketRate - usdtBuyRate).toFixed(0)} below market rate · Instant credit
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#FFF7ED]/85 border border-[#0A0A0A]/10 px-3 py-2 grid grid-cols-2 divide-x divide-[#0A0A0A]/12">
              <div className="pr-2.5 min-w-0">
                <p className="text-[10px] font-bold text-[#431407] leading-none truncate">
                  INR Value
                </p>
                <p className="text-xs sm:text-sm font-mono font-extrabold text-[#0A0A0A] tabular-nums mt-1 truncate">
                  {formatCurrency(usdtInrValue, maskBalances)}
                </p>
              </div>
              <div className="pl-2.5 min-w-0">
                <p className="text-[10px] font-bold text-[#431407] leading-none truncate">
                  Order Reward
                </p>
                <p className="text-xs sm:text-sm font-mono font-extrabold text-[#065F46] tabular-nums mt-1 truncate">
                  {welcomeOffer.active ? `${USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}%` : `${USDT_ORDER_COMMISSION_PCT}%`} + ₹{USDT_CASH_BONUS_PER_STEP_INR}/₹{USDT_CASH_BONUS_STEP_INR}
                </p>
              </div>
            </div>
          </div>

          {/* Bottom Row: Clean Dual CTAs */}
          <div className="relative z-10 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onOpenUsdtWallet}
              data-testid="home-open-usdt-wallet-btn"
              className="min-h-[44px] px-3 rounded-xl bg-[#0A0A0A] hover:bg-neutral-900 text-[#FF9A2E] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-xs transition-colors"
            >
              <span>Open Wallet</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('order', 'usdt')}
              data-testid="home-usdt-buy-btn"
              className="min-h-[44px] px-3 rounded-xl bg-[#FFF7ED]/90 hover:bg-[#FFF7ED] border border-[#0A0A0A]/15 text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <ShoppingBag className="w-4 h-4 shrink-0 text-[#0A0A0A]" />
              <span>Buy @ ₹{usdtBuyRate.toFixed(0)}</span>
            </button>
          </div>
        </section>
      </div>

      {/* SECTION 2B: Rewards Hub Shortcut (Full Width) */}
      <section
        aria-label="Rewards Hub"
        data-testid="home-rewards-hub-card"
        className="min-w-0 p-4 rounded-2xl bg-white border border-amber-300/80 shadow-xs flex flex-col justify-between gap-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <RewardCrownIcon className="w-10 h-10 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-700 truncate">
                Rewards Hub · Day {dailyCheckIn.displayStreakDay} Streak
              </p>
              <h2 className="text-base font-extrabold text-neutral-950 truncate mt-0.5">
                Daily Check-In &amp; Order Milestones
              </h2>
            </div>
          </div>
          {dailyCheckIn.claimedToday ? (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 shrink-0 whitespace-nowrap">
              <RealClaimedBadgeIcon className="w-4 h-4 shrink-0" />
              <span>Claimed</span>
            </span>
          ) : (
            <span className="text-xs font-mono font-extrabold text-amber-700 shrink-0 whitespace-nowrap">
              +₹{dailyCheckIn.todayRewardInr} Ready
            </span>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-neutral-100">
          <p className="text-xs text-neutral-600 truncate">
            {lifetimeBuyOrders}/100 lifetime orders · One-time cash ₹12 to ₹400
          </p>
          <button
            type="button"
            onClick={onOpenRewards}
            data-testid="home-open-rewards-btn"
            className="min-h-[38px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
          >
            <span>Open Rewards</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* SECTION 4: How To Use BroPay to Pay You Daily */}
      <section
        aria-label="How To Use BroPay to Pay You Daily"
        data-testid="home-daily-guide-bar"
        className="px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-emerald-50/40 dark:bg-none dark:bg-[#151922] border border-amber-300 dark:border-amber-500/35 shadow-xs flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <DailyRoadmapIcon className="w-10 h-10 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-neutral-950 dark:text-white leading-tight truncate">
              How To Use BroPay to Pay You Daily
            </p>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-tight mt-0.5 truncate">
              Full earning map: Orders, USDT, Referrals, Streaks &amp; Security
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenDailyGuide}
          data-testid="home-daily-guide-btn"
          className="min-h-[36px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold shrink-0 whitespace-nowrap transition-colors"
        >
          View Map
        </button>
      </section>

      {/* SECTION 4B: BroPay Public Telegram Community Notice */}
      <section
        aria-label="Official BroPay Public Telegram Group"
        data-testid="home-telegram-community-notice"
        className="px-4 py-3 rounded-2xl bg-gradient-to-r from-sky-50 via-white to-sky-50/70 dark:bg-none dark:bg-[#101B29] border border-[#229ED9]/45 dark:border-[#229ED9]/40 shadow-xs flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#229ED9] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Send className="w-4 h-4 -translate-x-0.5 translate-y-0.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <p className="text-sm font-bold text-neutral-950 dark:text-white leading-tight truncate">
                Join BroPay Public Talks
              </p>
              <span className="px-1.5 py-0.5 rounded-md bg-sky-100 dark:bg-[#229ED9]/20 text-[#0284C7] dark:text-sky-300 text-[10px] font-extrabold uppercase shrink-0">
                Notice
              </span>
            </div>
            <p className="text-xs text-neutral-600 dark:text-neutral-300 leading-tight mt-0.5 truncate">
              Live payout updates, rate notices &amp; offers · @BroPayPublicTalks
            </p>
          </div>
        </div>
        <a
          href={TELEGRAM_COMMUNITY_URL}
          target={Capacitor.isNativePlatform() ? undefined : '_blank'}
          rel="noopener noreferrer"
          onClick={(e) => {
            if (Capacitor.isNativePlatform()) {
              e.preventDefault();
              void openTelegramCommunity();
            }
          }}
          data-testid="home-join-telegram-btn"
          className="min-h-[36px] px-3.5 rounded-xl bg-[#229ED9] hover:bg-[#1b8ec6] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
        >
          <span>Join Group</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </section>

      {/* SECTION 5: Today's Buy & Today's Sell Status Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <section aria-label="Today's Buy Status" className="space-y-1.5">
          <h2 className="text-xs font-bold text-neutral-700 dark:text-neutral-300 tracking-tight">Today&rsquo;s Buy</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="px-3.5 py-3 rounded-2xl bg-amber-50/70 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-xl font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums leading-none"
                  data-testid="today-buy-intxn"
                >
                  {todayCounts.buyInTxn}
                </p>
                <p className="text-xs text-neutral-600 dark:text-amber-200/80 leading-tight mt-1 truncate">In Transaction</p>
              </div>
              <PendingHourglassIcon className="w-8 h-8 shrink-0" />
            </div>

            <div className="px-3.5 py-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p
                  className="text-xl font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums leading-none"
                  data-testid="today-buy-success"
                >
                  {todayCounts.buySuccess}
                </p>
                <p className="text-xs text-neutral-600 dark:text-emerald-200/80 leading-tight mt-1 truncate">Success</p>
              </div>
              <SuccessTickIcon className="w-8 h-8 shrink-0" />
            </div>
          </div>
        </section>

        <section aria-label="Today's Sell Status" className="space-y-1.5">
          <h2 className="text-xs font-bold text-neutral-700 dark:text-neutral-300 tracking-tight">Today&rsquo;s Sell</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="px-3.5 py-3 rounded-2xl bg-amber-50/70 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/35 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xl font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums leading-none">
                  {todayCounts.sellInTxn}
                </p>
                <p className="text-xs text-neutral-600 dark:text-amber-200/80 leading-tight mt-1 truncate">In Transaction</p>
              </div>
              <PendingHourglassIcon className="w-8 h-8 shrink-0" />
            </div>

            <div className="px-3.5 py-3 rounded-2xl bg-emerald-50/70 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xl font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums leading-none">
                  {todayCounts.sellSuccess}
                </p>
                <p className="text-xs text-neutral-600 dark:text-emerald-200/80 leading-tight mt-1 truncate">Success</p>
              </div>
              <SuccessTickIcon className="w-8 h-8 shrink-0" />
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 6: Trading Rewards, Team Rewards, & Newbie First Buy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <section
          aria-label="Trading Rewards"
          className="min-w-0 p-4 rounded-2xl bg-gradient-to-br from-amber-50/70 via-white to-white dark:bg-none dark:bg-[#151922] border border-amber-200 dark:border-amber-500/35 shadow-xs flex flex-col justify-between gap-3 overflow-hidden"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <InrCoinIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-neutral-950 dark:text-white leading-tight truncate">
                  Trading Rewards
                </h2>
                <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  UPI QR Instant Profit
                </p>
              </div>
            </div>
            <span className="px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-300 dark:border-amber-400/40 text-[11px] font-mono font-extrabold text-amber-800 dark:text-amber-300 tabular-nums shrink-0 whitespace-nowrap">
              {ORDER_COMMISSION_PCT}% – {BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}%
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-white dark:bg-[#1B202C] border border-neutral-200/80 dark:border-[#2B3242] flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <TrendingUp className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <span className="text-xs font-medium text-neutral-600 dark:text-neutral-300 truncate">
                20 × ₹5k orders/day
              </span>
            </div>
            <span className="text-xs font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0 whitespace-nowrap">
              ₹3,700+/day
            </span>
          </div>
        </section>

        <section
          aria-label="Team Rewards"
          className="min-w-0 p-4 rounded-2xl bg-gradient-to-br from-emerald-50/70 via-white to-white dark:bg-none dark:bg-[#151922] border border-emerald-200 dark:border-emerald-500/35 shadow-xs flex flex-col justify-between gap-3 overflow-hidden"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <TeamRewardsEmblemIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-neutral-950 dark:text-white leading-tight truncate">
                  Team Rewards
                </h2>
                <p className="text-[11px] font-medium text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                  Real Order Commission
                </p>
              </div>
            </div>
            <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-500/20 border border-emerald-300 dark:border-emerald-400/40 text-[11px] font-mono font-extrabold text-emerald-800 dark:text-emerald-300 tabular-nums shrink-0 whitespace-nowrap">
              ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
            </span>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('team')}
            className="w-full p-2.5 rounded-xl bg-white dark:bg-[#1B202C] border border-neutral-200 dark:border-[#2B3242] hover:border-emerald-400 flex items-center justify-between gap-2 text-left transition-colors"
          >
            <span className="text-xs font-medium text-neutral-700 dark:text-neutral-200 truncate">
              Share invite link &amp; track payouts
            </span>
            <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
              <span>Team</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </section>

        <section
          aria-label="Platform Rewards"
          className="min-w-0 p-4 rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs space-y-2.5 overflow-hidden"
        >
          <h2 className="text-sm font-bold text-neutral-950 leading-none">Newbie Bonus</h2>
          <div className="flex items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <FirstBuyRewardIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-neutral-950 leading-tight truncate">
                  First Buy Reward
                </p>
                <p className="text-xs text-neutral-500 leading-tight mt-0.5 truncate">
                  Credited automatically on 1st order
                </p>
              </div>
            </div>
            {firstBuyClaimed ? (
              <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 shrink-0 whitespace-nowrap">
                <RealClaimedBadgeIcon className="w-4 h-4 shrink-0" />
                <span>Claimed</span>
              </span>
            ) : (
              <span className="text-xs font-mono font-extrabold tabular-nums shrink-0 text-amber-700">
                +₹{NEWBIE_FIRST_ORDER_BONUS_INR}
              </span>
            )}
          </div>
        </section>
      </div>

    </div>
  );
};
