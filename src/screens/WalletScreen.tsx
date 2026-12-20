import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Send,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import bannerWalletShieldImg from '../assets/images/banner_wallet_shield_1795453638077.jpg';
import { InrCoinIcon } from '../components/BroPayStatusIcons';
import { PromoShowcaseBanner } from '../components/PromoShowcaseBanner';
import type { WalletActionKind } from '../components/WalletModals';
import { formatCurrency } from '../utils/finance';

interface WalletScreenProps {
  walletBalance: number;
  maskBalances: boolean;
  onOpenWalletAction: (kind: WalletActionKind) => void;
}

export const WalletScreen: React.FC<WalletScreenProps> = ({
  walletBalance,
  maskBalances,
  onOpenWalletAction,
}) => {
  return (
    <div className="space-y-4" data-testid="wallet-screen">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-neutral-950 dark:text-white tracking-tight">
          Wallet
        </h1>
        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
          Manage cash balance, buy orders, settlement window, and transfers
        </p>
      </div>

      <section
        aria-label="BroPay Cash Balance"
        className="relative max-w-xl p-5 rounded-2xl bg-[#F97316] bg-gradient-to-br from-[#FF9A2E] via-[#F97316] to-[#EA580C] text-[#0A0A0A] border border-orange-600/75 shadow-sm flex flex-col justify-between overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-white/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-orange-950/20 blur-2xl"
        />

        <div className="relative z-10 flex items-start justify-between gap-3 min-w-0">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#431407]">
              <Wallet className="w-3.5 h-3.5 shrink-0 text-[#0A0A0A]" />
              <span>BroPay Cash Balance</span>
            </div>
            <p
              data-testid="wallet-balance-value"
              className="text-2xl sm:text-3xl font-extrabold font-mono text-[#0A0A0A] tabular-nums mt-1.5 truncate"
            >
              {formatCurrency(walletBalance, maskBalances)}
            </p>
            <p className="text-[11px] font-semibold text-[#431407] mt-1 truncate inline-flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-[#064E3B] shrink-0" />
              <span>Principal + Commissions · Ready for Settlement Window</span>
            </p>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-[#0A0A0A] flex items-center justify-center shrink-0 shadow-xs">
            <InrCoinIcon className="w-8 h-8" />
          </div>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-2 mt-5">
          <button
            type="button"
            onClick={() => onOpenWalletAction('deposit')}
            data-testid="wallet-add-money-btn"
            className="min-h-[44px] px-2 rounded-xl bg-[#0A0A0A] hover:bg-neutral-900 text-[#FF9A2E] font-extrabold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition-colors text-center leading-tight shadow-xs"
          >
            <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Buy Orders</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenWalletAction('withdraw')}
            data-testid="wallet-withdraw-btn"
            className="min-h-[44px] px-2 rounded-xl bg-[#FFF7ED]/90 hover:bg-[#FFF7ED] border border-[#0A0A0A]/15 text-[#0A0A0A] font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition-colors text-center leading-tight"
          >
            <ArrowUpRight className="w-3.5 h-3.5 text-[#0A0A0A] shrink-0" />
            <span>Settlement Window</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenWalletAction('transfer')}
            data-testid="wallet-transfer-btn"
            className="min-h-[44px] px-2 rounded-xl bg-[#FFF7ED]/90 hover:bg-[#FFF7ED] border border-[#0A0A0A]/15 text-[#0A0A0A] font-bold text-[11px] sm:text-xs flex items-center justify-center gap-1 transition-colors text-center leading-tight"
          >
            <Send className="w-3.5 h-3.5 text-[#065F46] shrink-0" />
            <span>Transfer</span>
          </button>
        </div>
      </section>

      <div className="max-w-xl">
        <PromoShowcaseBanner
          testId="wallet-screen-banner"
          eyebrow="Settlement Window"
          highlightBadge="₹0 Fee · No Minimum"
          title="Instant Bank & UPI payouts straight from your wallet"
          subtitle="Withdraw your full available balance or welcome rewards anytime with multi-layer device & fingerprint protection."
          ctaLabel="Open Settlement"
          onAction={() => onOpenWalletAction('withdraw')}
          secondaryLabel="Send Money"
          onSecondaryAction={() => onOpenWalletAction('transfer')}
          imageSrc={bannerWalletShieldImg}
          imageAlt="Matte black and brushed gold BroPay security vault shield"
          imagePosition="right"
        />
      </div>
    </div>
  );
};
