import React, { useEffect, useMemo, useState } from 'react';
import bannerVividHighRewardsImg from '../assets/images/banner_vivid_high_rewards_1796408926185.jpg';
import {
  ArrowLeft,
  ArrowRight,
  Flame,
  Gift,
  Sparkles,
} from 'lucide-react';
import {
  BonusAmountIcon,
  DailyRoadmapIcon,
  FirstBuyRewardIcon,
  PendingTimerIcon,
  RealClaimedBadgeIcon,
  RewardCrownIcon,
} from '../components/BroPayStatusIcons';
import type { MainTab, Transaction, UserProfile } from '../types/bropay';
import {
  computeLifetimeCompletedBuyOrders,
  type RewardHistoryEntry,
} from '../utils/bropaySections';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
} from '../utils/referrals';
import { ORDER_COMMISSION_PCT } from '../utils/orders';
import {
  BOOSTED_ORDER_COMMISSION_PCT,
  DAILY_CHECKIN_REWARDS_INR,
  NEW_USER_BOOST_EXTRA_PCT,
  NEW_USER_BOOST_MIN_ORDER_INR,
  ORDER_MILESTONES,
  evaluateDailyCheckIn,
  evaluateOrderMilestones,
  formatCountdownHms,
  getWelcomeOfferRemaining,
} from '../utils/rewardsPromo';
import { useAndroidBackHandler } from '../utils/androidBack';

interface RewardsScreenProps {
  user: UserProfile;
  firstBuyClaimed: boolean;
  recentTransactions: Transaction[];
  rewardHistory: RewardHistoryEntry[];
  onBack: () => void;
  onClaimDailyCheckIn: () => void;
  onClaimOrderMilestone: (targetCount: number) => void;
  onOpenDailyGuide: () => void;
  onNavigateTab: (tab: MainTab) => void;
  onOpenWelcomeScratch?: () => void;
  onOpenSettlement?: () => void;
}

export const RewardsScreen: React.FC<RewardsScreenProps> = ({
  user,
  firstBuyClaimed,
  recentTransactions,
  rewardHistory,
  onBack,
  onClaimDailyCheckIn,
  onClaimOrderMilestone,
  onOpenDailyGuide,
  onNavigateTab,
  onOpenWelcomeScratch,
  onOpenSettlement,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useAndroidBackHandler(true, onBack);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const lifetimeCompletedOrders = useMemo(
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

  const orderMilestones = useMemo(() => {
    const evalResult = evaluateOrderMilestones({
      totalCompletedOrders: lifetimeCompletedOrders,
      claimedCount: user.claimedOrderMilestonesCount,
      now: new Date(nowMs),
    });
    const nextClaimableCount = evalResult.claimableMilestones[0]?.count ?? null;
    return ORDER_MILESTONES.map((tier) => {
      const claimed = evalResult.effectiveClaimedCount >= tier.count;
      const unlocked = lifetimeCompletedOrders >= tier.count && !claimed;
      const claimReadyNow = unlocked && tier.count === nextClaimableCount;
      return {
        ...tier,
        targetCount: tier.count,
        claimed,
        unlocked,
        claimReadyNow,
        nextClaimableCount,
      };
    });
  }, [
    lifetimeCompletedOrders,
    user.claimedOrderMilestonesCount,
    nowMs,
  ]);

  const totalEarnedInr = useMemo(
    () =>
      Math.round(
        rewardHistory.reduce((sum, item) => sum + Number(item.amountInr || 0), 0) * 100
      ) / 100,
    [rewardHistory]
  );

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="rewards-screen">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            data-testid="rewards-back-btn"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 text-neutral-800 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
              BroPay Rewards Hub
            </h1>
            <p className="text-xs text-neutral-500 truncate">
              Daily Check-In, Lifetime Order Milestones &amp; Commission Boosts
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="text-[11px] text-neutral-500 whitespace-nowrap">Total Earned</p>
          <p className="text-base font-extrabold font-mono text-emerald-600 tabular-nums whitespace-nowrap">
            +₹{totalEarnedInr.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Welcome Scratch Card Reward Banner */}
      <section
        aria-label="Welcome Scratch Card Reward"
        data-testid="rewards-welcome-scratch-card"
        className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#FFFBEB] via-white to-[#ECFDF5] border-2 border-amber-400/70 shadow-sm flex flex-col md:flex-row md:items-stretch"
      >
        <div className="relative h-36 md:h-auto md:w-52 shrink-0 bg-[#0B2273] overflow-hidden">
          <img
            src={bannerVividHighRewardsImg}
            alt="Gold crown trophy, stacked Rupee coins, and emerald reward crystals"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="md:hidden absolute inset-0 bg-gradient-to-t from-[#071645]/60 via-transparent to-transparent pointer-events-none"
          />
        </div>
        <div className="flex-1 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-w-0">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-neutral-950 flex items-center justify-center shrink-0 shadow-sm">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                New User Welcome Scratch Card
              </p>
              <h2 className="text-base sm:text-lg font-extrabold text-neutral-950 mt-0.5">
                {user.welcomeScratchCardClaimed
                  ? `Won ₹${user.welcomeScratchCardAmountInr ?? 0} Instant Cash!`
                  : 'Scratch to Reveal a Surprise Cash Gift'}
              </h2>
              <p className="text-xs text-neutral-600 mt-0.5">
                {user.welcomeScratchCardClaimed
                  ? 'Credited to your wallet · Withdraw full balance anytime via Bank or UPI.'
                  : 'One-time welcome gift · 100% withdrawable instantly with zero limits.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {user.welcomeScratchCardClaimed ? (
              <button
                type="button"
                onClick={onOpenSettlement}
                className="min-h-[42px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Withdraw Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenWelcomeScratch}
                data-testid="rewards-open-scratch-btn"
                className="min-h-[42px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                <span>Scratch Now</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 48-Hour Welcome Boost Card */}
      {welcomeOffer.active && (
        <section
          aria-label="48 Hour Welcome Commission Boost"
          data-testid="rewards-welcome-boost-card"
          className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#141416] via-[#1C1A10] to-[#0A0A0A] text-white border border-amber-400/50 shadow-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FFD600] uppercase tracking-wide">
              <Flame className="w-4 h-4 shrink-0" />
              <span>Limited Time Welcome Boost Active</span>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FFD600]/15 border border-[#FFD600]/40 font-mono text-xs font-extrabold text-[#FFD600] tabular-nums">
              <PendingTimerIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{formatCountdownHms(welcomeOffer.remainingMs)}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-white/5 border border-white/10">
            <p className="text-xs font-bold text-[#FFD600]">
              INR Orders (₹{NEW_USER_BOOST_MIN_ORDER_INR.toLocaleString('en-IN')}+)
            </p>
            <p className="text-lg font-extrabold text-white mt-0.5 tabular-nums">
              {BOOSTED_ORDER_COMMISSION_PCT.toFixed(1)}% Commission
            </p>
            <p className="text-xs text-neutral-300 mt-0.5">
              {ORDER_COMMISSION_PCT}% base + {NEW_USER_BOOST_EXTRA_PCT.toFixed(1)}% welcome boost · Instant INR credit
            </p>
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('order')}
            className="w-full sm:w-auto min-h-[42px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
          >
            <span>Open Live Orders Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </section>
      )}

      {/* Daily Check-In + Daily Order Streak */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        {/* Daily Check-In Card */}
        <section
          aria-label="Daily Check-In Rewards"
          data-testid="daily-checkin-card"
          className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Daily Cash Check-In · Day {dailyCheckIn.displayStreakDay} of 7</span>
              </div>
              <h2 className="text-base font-extrabold text-neutral-950 mt-0.5">
                {dailyCheckIn.claimedToday
                  ? `₹${dailyCheckIn.todayRewardInr} Claimed Today`
                  : `Claim +₹${dailyCheckIn.todayRewardInr} Instant Cash`}
              </h2>
            </div>

            <button
              type="button"
              disabled={!dailyCheckIn.canClaim}
              onClick={onClaimDailyCheckIn}
              data-testid="claim-daily-checkin-btn"
              className={`min-h-[40px] px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
                dailyCheckIn.canClaim
                  ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              }`}
            >
              {dailyCheckIn.canClaim ? (
                <>
                  <Gift className="w-4 h-4" />
                  <span>Claim ₹{dailyCheckIn.todayRewardInr}</span>
                </>
              ) : (
                <>
                  <RealClaimedBadgeIcon className="w-4 h-4 shrink-0" />
                  <span>Claimed</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {DAILY_CHECKIN_REWARDS_INR.map((amt, idx) => {
              const dayNum = idx + 1;
              const isCompleted = dailyCheckIn.claimedToday
                ? dayNum <= dailyCheckIn.displayStreakDay
                : dayNum < dailyCheckIn.displayStreakDay;
              const isToday = dayNum === dailyCheckIn.displayStreakDay;
              return (
                <div
                  key={dayNum}
                  className={`py-2 px-1 rounded-xl border text-center ${
                    isCompleted
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : isToday
                      ? 'bg-amber-50 border-amber-400 text-amber-800'
                      : 'bg-neutral-50 border-neutral-200 text-neutral-500'
                  }`}
                >
                  <p className="text-[11px] font-semibold">D{dayNum}</p>
                  <p className="text-xs font-extrabold font-mono mt-0.5">₹{amt}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Lifetime One-Time Order Milestones (3 to 100 Orders) */}
        <section
          aria-label="Lifetime Order Milestones"
          data-testid="order-milestones-card"
          className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <RewardCrownIcon className="w-9 h-9 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-amber-700 truncate">
                  One-Time Milestones · {lifetimeCompletedOrders} / 100 Orders Completed
                </p>
                <h2 className="text-base font-extrabold text-neutral-950 mt-0.5 truncate">
                  Complete Orders, Unlock Cash Once
                </h2>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('order')}
              className="text-xs font-bold text-amber-700 hover:underline shrink-0 whitespace-nowrap"
            >
              Buy Orders →
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {orderMilestones.map((tier) => (
              <div
                key={tier.targetCount}
                className={`p-2.5 rounded-xl border flex flex-col justify-between gap-2 ${
                  tier.claimed
                    ? 'bg-emerald-50 border-emerald-200'
                    : tier.claimReadyNow
                    ? 'bg-amber-50 border-amber-400'
                    : tier.unlocked
                    ? 'bg-amber-50/50 border-amber-200'
                    : 'bg-neutral-50 border-neutral-200'
                }`}
              >
                <div>
                  <p className="text-xs font-bold text-neutral-950">{tier.label}</p>
                  <p className="text-sm font-extrabold font-mono text-amber-700 mt-0.5 tabular-nums">
                    +₹{tier.bonusInr}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!tier.claimReadyNow || tier.claimed}
                  onClick={() => onClaimOrderMilestone(tier.targetCount)}
                  data-testid={`claim-milestone-${tier.targetCount}`}
                  className={`min-h-[34px] w-full rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors ${
                    tier.claimed
                      ? 'bg-emerald-100 text-emerald-700'
                      : tier.claimReadyNow
                      ? 'bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A]'
                      : tier.unlocked
                      ? 'bg-amber-100/80 text-amber-800'
                      : 'bg-neutral-200/70 text-neutral-500'
                  }`}
                >
                  {tier.claimed ? (
                    <>
                      <RealClaimedBadgeIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Claimed</span>
                    </>
                  ) : tier.claimReadyNow ? (
                    <span>Claim</span>
                  ) : tier.unlocked && tier.nextClaimableCount ? (
                    <span>Claim #{tier.nextClaimableCount}</span>
                  ) : (
                    <span>
                      {Math.min(lifetimeCompletedOrders, tier.targetCount)}/{tier.targetCount}
                    </span>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* First Buy Bonus + Sell Rewards + Team Referral Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
        <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <FirstBuyRewardIcon className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-neutral-950 truncate">First Buy Reward</p>
              <p className="text-xs text-neutral-500 truncate">Auto-credited on 1st settled order</p>
            </div>
          </div>
          {firstBuyClaimed ? (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-700 shrink-0 whitespace-nowrap">
              <RealClaimedBadgeIcon className="w-4 h-4 shrink-0" />
              <span>Claimed</span>
            </span>
          ) : (
            <span className="text-xs font-mono font-extrabold text-amber-700 shrink-0 whitespace-nowrap">
              +₹{NEWBIE_FIRST_ORDER_BONUS_INR}
            </span>
          )}
        </section>

        <section className="p-4 rounded-2xl bg-white border border-amber-300 shadow-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <DailyRoadmapIcon className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-neutral-950 truncate">How BroPay Pays Daily</p>
              <p className="text-xs text-neutral-600 truncate">Orders, Referrals &amp; Security map</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDailyGuide}
            className="min-h-[36px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold shrink-0 whitespace-nowrap"
          >
            View Map
          </button>
        </section>

        <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-bold text-neutral-950 truncate">Team Referral Bonus</p>
            <p className="text-xs text-neutral-600 truncate">
              ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% per friend order
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('team')}
            className="min-h-[36px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-bold text-neutral-950 shrink-0"
          >
            Invite
          </button>
        </section>
      </div>

      {/* Reward History Ledger */}
      <section aria-label="Reward History" className="space-y-2">
        <h2 className="text-sm font-bold text-neutral-950">Recent Reward Credits</h2>
        <div className="rounded-2xl bg-white border border-neutral-200 shadow-xs divide-y divide-neutral-100 overflow-hidden">
          {rewardHistory.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              Claim today&apos;s Daily Check-In or complete an order to start earning cash rewards.
            </div>
          ) : (
            rewardHistory.slice(0, 20).map((entry) => (
              <div
                key={entry.id}
                className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <BonusAmountIcon className="w-8 h-8 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-neutral-950 truncate">{entry.title}</p>
                    <div className="flex items-center gap-1.5 text-[11px] text-neutral-500 mt-0.5">
                      <span>{entry.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{entry.timestamp}</span>
                    </div>
                  </div>
                </div>
                <span className="font-mono font-extrabold text-emerald-600 tabular-nums whitespace-nowrap shrink-0">
                  +₹{entry.amountInr.toLocaleString('en-IN')}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
