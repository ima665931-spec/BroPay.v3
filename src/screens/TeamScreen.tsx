import React, { useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  HelpCircle,
  MoreHorizontal,
  Send,
  Share2,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import bannerVividReferralTeamImg from '../assets/images/banner_vivid_referral_team_1796408924410.jpg';
import {
  BonusAmountIcon,
  TeamRewardsEmblemIcon,
} from '../components/BroPayStatusIcons';
import {
  TELEGRAM_COMMUNITY_URL,
  openTelegramCommunity,
} from '../components/FloatingTelegramSupport';
import type {
  ReferralInvite,
  ReferralPayoutEntry,
  UserProfile,
} from '../types/bropay';
import {
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
  buildReferralLink,
  buildReferralShareText,
} from '../utils/referrals';
import { useAndroidBackHandler } from '../utils/androidBack';

interface TeamScreenProps {
  user: UserProfile;
  isAdmin?: boolean;
  referralCode: string;
  referrals: ReferralInvite[];
  referralPayouts?: ReferralPayoutEntry[];
  redeemedPoints?: number;
  onBack: () => void;
  onInviteFriend?: (friendName: string, friendEmail: string) => void;
  onCompleteReferralJoin?: (referralId: string) => void;
  onRedeemPoints?: () => void;
}

interface LeaderboardEntry {
  id: string;
  name: string;
  initials: string;
  referralsCount: number;
  rewardsInr: number;
  avatarGradient: string;
  photoURL?: string;
  isCurrentUser?: boolean;
}

const COMMUNITY_LEADERS: Omit<LeaderboardEntry, 'isCurrentUser'>[] = [
  {
    id: 'lb-rahul',
    name: 'Rahul S.',
    initials: 'RS',
    referralsCount: 50,
    rewardsInr: 4250,
    avatarGradient: 'from-amber-400 to-orange-500',
  },
  {
    id: 'lb-priya',
    name: 'Priya M.',
    initials: 'PM',
    referralsCount: 42,
    rewardsInr: 3680,
    avatarGradient: 'from-orange-500 to-amber-600',
  },
  {
    id: 'lb-arjun',
    name: 'Arjun K.',
    initials: 'AK',
    referralsCount: 9,
    rewardsInr: 890,
    avatarGradient: 'from-yellow-500 to-amber-600',
  },
  {
    id: 'lb-sneha',
    name: 'Sneha T.',
    initials: 'ST',
    referralsCount: 6,
    rewardsInr: 540,
    avatarGradient: 'from-amber-500 to-orange-600',
  },
];

export const TeamScreen: React.FC<TeamScreenProps> = ({
  user,
  referralCode,
  referrals,
  referralPayouts = [],
  onBack,
}) => {
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  useAndroidBackHandler(Boolean(helpOpen || leaderboardOpen), () => {
    if (helpOpen) {
      setHelpOpen(false);
      return;
    }
    if (leaderboardOpen) {
      setLeaderboardOpen(false);
    }
  });

  const verifiedJoinedReferrals = useMemo(
    () => referrals.filter((r) => r.status === 'joined'),
    [referrals]
  );

  const uniqueActiveBuyersCount = useMemo(() => {
    const buyerIds = new Set<string>();
    referralPayouts.forEach((p) => {
      if (p.buyerId) buyerIds.add(p.buyerId);
    });
    verifiedJoinedReferrals.forEach((r) => {
      if (r.friendEmail) buyerIds.add(r.friendEmail.toLowerCase());
    });
    return Math.max(verifiedJoinedReferrals.length, buyerIds.size);
  }, [referralPayouts, verifiedJoinedReferrals]);

  const totalCommissionCashInr = useMemo(
    () =>
      Math.round(
        referralPayouts.reduce((sum, p) => sum + (p.totalCommissionInr || 0), 0) * 100
      ) / 100,
    [referralPayouts]
  );

  const sortedLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const youEntry: LeaderboardEntry = {
      id: 'lb-you',
      name: 'You',
      initials: user.initials || 'YO',
      referralsCount: uniqueActiveBuyersCount,
      rewardsInr: Math.round(totalCommissionCashInr),
      avatarGradient: 'from-[#FFD600] to-orange-500',
      photoURL: user.photoURL,
      isCurrentUser: true,
    };
    return [...COMMUNITY_LEADERS, youEntry].sort(
      (a, b) => b.rewardsInr - a.rewardsInr || b.referralsCount - a.referralsCount
    );
  }, [uniqueActiveBuyersCount, totalCommissionCashInr, user.initials, user.photoURL]);

  const userRank = useMemo(() => {
    const idx = sortedLeaderboard.findIndex((item) => item.isCurrentUser);
    return idx >= 0 ? idx + 1 : 5;
  }, [sortedLeaderboard]);

  const topThreeLeaderboard = useMemo<LeaderboardEntry[]>(() => {
    const topTwo: LeaderboardEntry[] = COMMUNITY_LEADERS.slice(0, 2);
    const youEntry = sortedLeaderboard.find((item) => item.isCurrentUser)!;
    if (totalCommissionCashInr >= topTwo[1].rewardsInr) {
      return sortedLeaderboard.slice(0, 3);
    }
    return [...topTwo, youEntry];
  }, [totalCommissionCashInr, sortedLeaderboard]);

  const referralLink = useMemo(
    () => buildReferralLink(referralCode),
    [referralCode]
  );

  const shareText = useMemo(
    () => buildReferralShareText(referralCode, user.name),
    [referralCode, user.name]
  );

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(referralLink)}&text=${encodeURIComponent(shareText)}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard?.writeText(referralCode);
    } catch {
      // Clipboard fallback ignored
    }
    setCopied(true);
    setFeedbackMsg(`Referral code ${referralCode} copied.`);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard?.writeText(referralLink);
    } catch {
      // Clipboard fallback ignored
    }
    setCopiedLink(true);
    setFeedbackMsg(`Link copied! Auto-applies code ${referralCode} on signup.`);
    window.setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleShareInvite = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: 'Join BroPay & Earn Rewards',
          text: shareText,
          url: referralLink,
        });
        setFeedbackMsg('Referral link & code shared successfully.');
        return;
      }
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // User dismissed or clipboard fallback
    }
    setFeedbackMsg(`Invite message with link & code ${referralCode} copied.`);
  };

  const handleInstagramShare = async () => {
    try {
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // ignore
    }
    setFeedbackMsg(`Copied link + code ${referralCode}! Paste in Instagram DM or Story.`);
  };

  return (
    <div data-testid="team-referral-screen" className="w-full min-w-0 space-y-4 sm:space-y-5">
      {/* Clean Flush Page Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Home"
            data-testid="team-back-btn"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] hover:border-amber-400 flex items-center justify-center text-neutral-900 dark:text-white transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 dark:text-white tracking-tight truncate">
              Team &amp; Referrals
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              Earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% real order commission
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          aria-label="How Refer and Earn works"
          data-testid="team-help-btn"
          className="min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] hover:border-amber-400 flex items-center justify-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300 transition-colors whitespace-nowrap shrink-0"
        >
          <HelpCircle className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">How it works</span>
        </button>
      </div>

      {/* Main Responsive 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-5 items-start">
        {/* Left Column: Hero Banner + Invite Link & Code Share Card */}
        <div className="lg:col-span-7 space-y-4 min-w-0">
          {/* Refer & Earn Banner */}
          <section
            aria-label="Team Commission Overview"
            className="w-full rounded-2xl overflow-hidden border border-emerald-500/35 dark:border-emerald-400/35 bg-[#042318] shadow-sm sm:flex sm:items-stretch sm:h-[236px]"
          >
            <div className="relative w-full sm:w-[300px] sm:shrink-0 h-[196px] sm:h-full bg-[#042318] overflow-hidden">
              {!heroImgFailed ? (
                <img
                  src={bannerVividReferralTeamImg}
                  alt="Refer & Earn rewards network with gold Rupee coin"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-center block select-none"
                />
              ) : (
                <div className="w-full h-full p-5 bg-[#065F46] flex flex-col justify-center gap-1.5 text-white">
                  <p className="text-xs font-extrabold text-[#FFD600]">BroPay Partner Rewards</p>
                  <h2 className="text-xl font-extrabold leading-tight">
                    Refer &amp; Earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
                  </h2>
                </div>
              )}
              <div
                aria-hidden="true"
                className="sm:hidden absolute inset-0 bg-gradient-to-t from-[#021A12]/90 via-[#021A12]/25 to-transparent pointer-events-none"
              />
              <div className="sm:hidden absolute inset-x-0 bottom-0 p-3.5 text-white">
                <p className="text-[11px] font-extrabold text-[#FFD600] tracking-tight">
                  BroPay Partner Rewards
                </p>
                <h2 className="text-base font-extrabold leading-tight mt-0.5">
                  Invite Friends, Earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
                </h2>
                <p className="text-[11px] text-emerald-100/90 mt-0.5">
                  Friend gets ₹{NEWBIE_FIRST_ORDER_BONUS_INR} bonus on 1st order
                </p>
              </div>
            </div>

            <div className="hidden sm:flex flex-1 flex-col justify-between px-5 py-4 bg-gradient-to-br from-[#FFF7D6] via-[#FFECA6] to-[#FFE07A] text-[#0A0A0A] border-l border-amber-300/70 min-w-0">
              <div className="space-y-1.5">
                <p className="text-xs font-extrabold text-[#78350F] tracking-tight">
                  BroPay Partner Rewards
                </p>
                <h2 className="text-xl font-extrabold text-[#0A0A0A] tracking-tight leading-snug">
                  Invite Friends, Earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%
                </h2>
                <p className="text-xs font-medium text-[#423200] leading-relaxed">
                  Get ₹{REFERRAL_FIRST_ORDER_FLAT_INR} flat + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on your friend&apos;s 1st approved buy order, plus {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% forever on repeat orders.
                </p>
              </div>
              <div className="pt-2 border-t border-amber-900/10 flex items-center justify-between gap-2 text-xs font-bold text-[#065F46]">
                <span>Friend Newbie Bonus</span>
                <span className="font-mono font-extrabold">₹{NEWBIE_FIRST_ORDER_BONUS_INR} on 1st Order</span>
              </div>
            </div>
          </section>

          {/* Invite Link, Referral Code & Quick Share Card */}
          <section
            aria-label="Invite Link and Code"
            className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs space-y-4 min-w-0"
          >
            {/* Auto-Track Invite Link */}
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-neutral-950 dark:text-white">
                  Auto-Track Invite Link
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  Auto-fills on signup
                </span>
              </div>

              <div className="flex items-center gap-2 min-w-0">
                <div className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-neutral-50 dark:bg-[#1B202C] border border-neutral-200 dark:border-[#2B3242] flex items-center">
                  <span
                    data-testid="referral-link-value"
                    className="font-mono text-xs font-semibold text-neutral-800 dark:text-neutral-200 truncate w-full"
                  >
                    {referralLink}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyLink}
                  aria-label="Copy referral link"
                  data-testid="copy-referral-link-btn"
                  className="min-h-[44px] px-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-400/40 hover:border-amber-400 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  {copiedLink ? (
                    <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedLink ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            {/* Referral Code + Share Button */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex-1 min-w-0 min-h-[48px] px-3.5 rounded-xl border-2 border-dashed border-amber-400 bg-amber-50/70 dark:bg-amber-500/10 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-amber-800 dark:text-amber-300 block leading-none">
                    Referral Code
                  </span>
                  <span
                    data-testid="referral-code-value"
                    className="font-mono text-sm font-extrabold tracking-wider text-neutral-950 dark:text-white mt-0.5 block truncate"
                  >
                    {referralCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  aria-label="Copy referral code"
                  data-testid="copy-referral-code-btn"
                  className="min-h-[40px] min-w-[40px] rounded-lg hover:bg-amber-100 dark:hover:bg-amber-500/20 text-amber-700 dark:text-amber-300 flex items-center justify-center transition-colors shrink-0"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={handleShareInvite}
                data-testid="share-now-btn"
                className="min-h-[48px] px-5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-xs transition-colors whitespace-nowrap shrink-0"
              >
                <Share2 className="w-4 h-4 shrink-0" />
                <span>Share Link &amp; Code</span>
              </button>
            </div>

            {feedbackMsg && (
              <div
                role="status"
                className="px-3.5 py-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 text-xs text-emerald-900 dark:text-emerald-200 font-medium flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="min-w-0">{feedbackMsg}</span>
              </div>
            )}

            {/* Social Quick Share Strip */}
            <div className="pt-3 border-t border-neutral-100 dark:border-[#232938] flex items-center justify-between gap-3">
              <span className="text-xs font-bold text-neutral-950 dark:text-white shrink-0">
                Quick Share
              </span>
              <div className="flex items-center gap-2.5 sm:gap-3">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share referral code on WhatsApp"
                  onClick={() => setFeedbackMsg('Opening WhatsApp with your BroPay referral invite.')}
                  className="w-11 h-11 rounded-full bg-[#25D366] hover:brightness-95 text-white flex items-center justify-center shadow-xs transition-all"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
                    <path d="M12.03 2C6.51 2 2.04 6.47 2.04 11.99c0 1.76.46 3.48 1.33 4.99L2 22l5.15-1.35a9.94 9.94 0 0 0 4.88 1.25h.01c5.52 0 9.99-4.47 9.99-9.99C22.03 6.47 17.55 2 12.03 2zm5.82 14.2c-.25.7-1.44 1.34-2 1.42-.51.08-1.16.11-1.87-.12-.43-.14-.99-.32-1.7-.63-2.99-1.29-4.94-4.31-5.09-4.51-.15-.2-1.21-1.61-1.21-3.07 0-1.46.77-2.18 1.04-2.48.27-.3.59-.37.79-.37.2 0 .4 0 .57.01.18.01.43-.07.67.51.25.6.85 2.08.92 2.23.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.31.31-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.36 2.46 1.51.3.15.48.13.66-.08.18-.2.76-.88.96-1.19.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.57.36.08.13.08.76-.17 1.46z" />
                  </svg>
                </a>

                <a
                  href={telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Share referral code on Telegram"
                  onClick={() => setFeedbackMsg('Opening Telegram with your BroPay referral invite.')}
                  className="w-11 h-11 rounded-full bg-[#229ED9] hover:brightness-95 text-white flex items-center justify-center shadow-xs transition-all"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current -ml-0.5" aria-hidden="true">
                    <path d="M21.9 4.3c.2-.8-.6-1.4-1.3-1.1L2.6 10.2c-.8.3-.8 1.5.1 1.8l4.5 1.4 1.7 5.4c.2.7 1.1.9 1.6.4l2.5-2.5 4.8 3.5c.6.5 1.5.1 1.7-.7L21.9 4.3zm-4.1 3.3-7.6 6.8-.3 3.1-1.3-4.1 9.2-5.8z" />
                  </svg>
                </a>

                <button
                  type="button"
                  onClick={handleInstagramShare}
                  aria-label="Share referral code on Instagram"
                  className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:brightness-95 text-white flex items-center justify-center shadow-xs transition-all"
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 fill-none stroke-current" strokeWidth="2" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
                  </svg>
                </button>

                <button
                  type="button"
                  onClick={handleShareInvite}
                  aria-label="More sharing options"
                  className="w-11 h-11 rounded-full bg-amber-50 dark:bg-amber-500/15 hover:bg-amber-100 border border-amber-200 dark:border-amber-400/40 text-amber-800 dark:text-amber-300 flex items-center justify-center transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Team Metrics + Commission Rule + Leaderboard */}
        <div className="lg:col-span-5 space-y-4 min-w-0">
          {/* 3-Column Metrics Strip */}
          <section
            aria-label="Your Team Metrics"
            className="py-3.5 px-2 rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs grid grid-cols-3 divide-x divide-neutral-200 dark:divide-[#282F3E]"
          >
            <div className="px-2 text-center min-w-0">
              <div className="flex items-center justify-center gap-1.5 min-w-0">
                <TeamRewardsEmblemIcon className="w-5 h-5 shrink-0" />
                <span
                  data-testid="friends-referred-count"
                  className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums truncate"
                >
                  {uniqueActiveBuyersCount}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                Team Members
              </p>
            </div>

            <div className="px-2 text-center min-w-0">
              <div className="flex items-center justify-center gap-1.5 min-w-0">
                <BonusAmountIcon className="w-5 h-5 shrink-0" />
                <span
                  data-testid="total-rewards-inr"
                  className="text-base sm:text-lg font-extrabold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums truncate"
                >
                  ₹{totalCommissionCashInr.toLocaleString('en-IN')}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                Cash Earned
              </p>
            </div>

            <div className="px-2 text-center min-w-0">
              <div className="flex items-center justify-center gap-1.5 min-w-0">
                <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                <span
                  data-testid="top-referrer-rank"
                  className="text-base sm:text-lg font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums truncate"
                >
                  #{userRank}
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-1 truncate">
                Team Rank
              </p>
            </div>
          </section>

          {/* Commission Rule Summary Card */}
          <div className="p-4 rounded-2xl bg-amber-50/75 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/35 flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <p className="text-xs font-medium text-neutral-800 dark:text-neutral-200 leading-relaxed min-w-0">
              Earn <span className="font-extrabold text-amber-800 dark:text-[#FFD600]">₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> when your friend completes their 1st approved buy order, plus <span className="font-extrabold text-amber-800 dark:text-[#FFD600]">{(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}%</span> auto-credited to your withdrawable wallet on every future buy order.
            </p>
          </div>

          {/* Official Public Telegram Community Card */}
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
            data-testid="team-telegram-community-card"
            className="p-3.5 rounded-2xl bg-sky-50/90 hover:bg-sky-100/80 dark:bg-[#101B29] dark:hover:bg-[#142336] border border-[#229ED9]/45 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#229ED9] text-white flex items-center justify-center shrink-0">
                <Send className="w-4 h-4 -translate-x-0.5 translate-y-0.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-neutral-950 dark:text-white truncate">
                  BroPay Official Telegram Group
                </p>
                <p className="text-[11px] font-semibold text-[#0284C7] dark:text-sky-300 truncate mt-0.5">
                  @BroPayPublicTalks · Community &amp; Live Updates
                </p>
              </div>
            </div>
            <span className="min-h-[34px] px-3 rounded-xl bg-[#229ED9] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
              <span>Join</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>

          {/* Referral Leaderboard Card */}
          <section
            aria-label="Referral Leaderboard"
            data-testid="referral-leaderboard"
            className="p-4 rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-extrabold text-neutral-950 dark:text-white">
                Referral Leaderboard
              </h2>
              <button
                type="button"
                onClick={() => setLeaderboardOpen(true)}
                data-testid="leaderboard-see-all-btn"
                className="min-h-[36px] px-2 text-xs font-bold text-amber-700 dark:text-amber-300 hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>See All</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {topThreeLeaderboard.map((entry, idx) => {
                const rankNum = idx + 1;
                const badgeColor =
                  rankNum === 1
                    ? 'bg-[#FFD600] text-[#0A0A0A]'
                    : rankNum === 2
                    ? 'bg-neutral-300 text-neutral-900'
                    : 'bg-orange-500 text-white';

                return (
                  <div
                    key={entry.id}
                    className={`pt-3 pb-2.5 px-2 rounded-xl flex flex-col items-center text-center min-w-0 ${
                      entry.isCurrentUser
                        ? 'bg-amber-50/80 dark:bg-amber-500/15 border border-amber-300/70 dark:border-amber-400/35'
                        : 'bg-neutral-50 dark:bg-[#1B202C] border border-neutral-200/70 dark:border-[#2B3242]'
                    }`}
                  >
                    <div className="relative">
                      {entry.photoURL ? (
                        <img
                          src={entry.photoURL}
                          alt={entry.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-amber-300"
                        />
                      ) : (
                        <div
                          className={`w-10 h-10 rounded-full bg-gradient-to-br ${entry.avatarGradient} text-white font-bold text-xs flex items-center justify-center shadow-xs`}
                        >
                          {entry.initials}
                        </div>
                      )}
                      <span
                        className={`absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full ${badgeColor} text-[10px] font-extrabold flex items-center justify-center shadow-xs ring-2 ring-white dark:ring-[#1B202C]`}
                      >
                        {rankNum}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-neutral-950 dark:text-white truncate mt-2 w-full">
                      {entry.name}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 tabular-nums truncate w-full">
                      {entry.referralsCount} Referrals
                    </p>
                    <span className="mt-1.5 px-2 py-0.5 rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-400/35 text-amber-900 dark:text-amber-300 font-mono font-bold text-xs tabular-nums whitespace-nowrap">
                      ₹{entry.rewardsInr.toLocaleString('en-IN')}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Verified Team Commission Payouts */}
      <section
        aria-label="Team Commission Payouts"
        data-testid="refer-and-earn-section"
        className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs space-y-3"
      >
        <div className="flex items-start sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-neutral-950 dark:text-white">
              Verified Team Commission Payouts ({referralPayouts.length})
            </h2>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
              Auto-credited directly to your withdrawable cash balance on every friend&apos;s settled buy order
            </p>
          </div>
          <span className="text-xs sm:text-sm font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0 whitespace-nowrap">
            +₹{totalCommissionCashInr.toFixed(2)}
          </span>
        </div>

        {referralPayouts.length === 0 && verifiedJoinedReferrals.length === 0 ? (
          <div className="p-6 rounded-xl bg-neutral-50 dark:bg-[#1B202C] border border-neutral-200 dark:border-[#2B3242] text-center space-y-1.5">
            <p className="text-xs font-bold text-neutral-900 dark:text-white">
              No verified team commissions yet
            </p>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-md mx-auto">
              Share your auto-track link above. As soon as friends sign up via your link and complete an approved buy order, your ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% payout appears here.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-neutral-200 dark:divide-[#282F3E] rounded-xl bg-neutral-50 dark:bg-[#1B202C] border border-neutral-200 dark:border-[#2B3242] overflow-hidden">
            {referralPayouts.map((payout) => (
              <div
                key={payout.id}
                data-testid="referral-payout-row"
                className="px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <BonusAmountIcon className="w-8 h-8 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs sm:text-sm font-bold text-neutral-950 dark:text-white truncate">
                      {payout.buyerName} · {payout.orderCode}
                    </p>
                    <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 truncate">
                      Order ₹{payout.orderAmountInr.toLocaleString('en-IN')} ·{' '}
                      {payout.isFirstOrder ? '1st Order ₹17 + 0.7%' : '0.7% Commission'}
                    </p>
                  </div>
                </div>
                <span className="text-xs sm:text-sm font-mono font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0 whitespace-nowrap">
                  +₹{payout.totalCommissionInr.toFixed(2)}
                </span>
              </div>
            ))}

            {verifiedJoinedReferrals.map((ref) => (
              <div
                key={ref.id}
                data-testid="referral-row"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-semibold text-neutral-950 dark:text-white truncate">
                    {ref.friendName}
                  </p>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 truncate">
                    {ref.friendEmail}
                  </p>
                </div>
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                  Joined
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Help Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/45 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-neutral-950 dark:text-white">
                How Team Rewards Work
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                aria-label="Close help dialog"
                className="min-h-[40px] min-w-[40px] rounded-xl text-neutral-500 hover:text-neutral-950 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-[#232A38] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3 text-xs text-neutral-600 dark:text-neutral-300 leading-relaxed">
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/35">
                <p className="font-bold text-neutral-950 dark:text-white">
                  1. Share Link &amp; Code {referralCode}
                </p>
                <p className="mt-0.5">
                  Send your auto-track link via WhatsApp, Telegram, or Instagram. Your referral code auto-fills when friends sign up.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-400/35">
                <p className="font-bold text-neutral-950 dark:text-white">
                  2. Verified Real-Order Commission
                </p>
                <p className="mt-0.5">
                  You earn ₹{REFERRAL_FIRST_ORDER_FLAT_INR} + {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on your friend&apos;s 1st approved buy order, and {(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% on every buy order after that. Friends also get a ₹{NEWBIE_FIRST_ORDER_BONUS_INR} Newbie Bonus.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setHelpOpen(false)}
              className="w-full min-h-[44px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-xs"
            >
              Got It
            </button>
          </div>
        </div>
      )}

      {/* Full Leaderboard Full-Screen Page */}
      {leaderboardOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#F7F8FA] dark:bg-[#0B0D12] overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151922]/95 backdrop-blur-md border-b border-neutral-200 dark:border-[#2B3242]">
            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setLeaderboardOpen(false)}
                aria-label="Back from leaderboard"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 hover:text-neutral-950 hover:border-amber-400 flex items-center justify-center shrink-0 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="text-base sm:text-lg font-extrabold text-neutral-950 dark:text-white truncate">
                Top Referrers
              </h2>
            </div>
          </header>

          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-14">
            <div className="rounded-2xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs p-5">

            <div className="divide-y divide-neutral-200 dark:divide-[#282F3E]">
              {sortedLeaderboard.map((entry, idx) => (
                <div
                  key={entry.id}
                  className={`py-3 px-2 flex items-center justify-between gap-3 rounded-xl overflow-hidden ${
                    entry.isCurrentUser ? 'bg-amber-50/80 dark:bg-amber-500/15' : ''
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className="w-6 text-center font-mono text-xs font-extrabold text-amber-700 dark:text-amber-300 shrink-0 tabular-nums">
                      #{idx + 1}
                    </span>
                    {entry.photoURL ? (
                      <img
                        src={entry.photoURL}
                        alt={entry.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-full object-cover border border-amber-300 shrink-0"
                      />
                    ) : (
                      <div
                        className={`w-9 h-9 rounded-full bg-gradient-to-br ${entry.avatarGradient} text-white font-bold text-xs flex items-center justify-center shrink-0`}
                      >
                        {entry.initials}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-neutral-950 dark:text-white truncate">
                        {entry.isCurrentUser ? `${user.name} (You)` : entry.name}
                      </p>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 tabular-nums">
                        {entry.referralsCount} Team Members
                      </p>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-lg bg-amber-100 dark:bg-amber-500/20 border border-amber-200 dark:border-amber-400/35 text-amber-900 dark:text-amber-300 font-mono font-bold text-xs tabular-nums whitespace-nowrap shrink-0">
                    ₹{entry.rewardsInr.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
