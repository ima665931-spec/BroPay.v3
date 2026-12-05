import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Flame,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  InrCoinIcon,
  PendingTimerIcon,
  UsdtCoinIcon,
} from '../components/BroPayStatusIcons';
import type { UserAccountStatus } from '../utils/admin';
import { formatCurrency } from '../utils/finance';
import {
  DEFAULT_ORDER_FEED_CONFIG,
  USDT_BOOSTED_COMMISSION_PCT,
  USDT_BOOST_EXTRA_PCT,
  USDT_CASH_BONUS_PER_STEP_INR,
  USDT_CASH_BONUS_STEP_INR,
  USDT_NETWORK_OPTIONS,
  USDT_ORDER_COMMISSION_PCT,
  sanitizeOrderFeedConfig,
  validateUsdtTransfer,
  type OrderFeedConfig,
  type UsdtNetwork,
} from '../utils/orders';
import {
  formatCountdownHms,
  getWelcomeOfferRemaining,
} from '../utils/rewardsPromo';
import { useAndroidBackHandler } from '../utils/androidBack';

interface UsdtWalletScreenProps {
  walletBalance: number;
  usdtBalance: number;
  maskBalances: boolean;
  onToggleMask: () => void;
  orderFeedConfig?: OrderFeedConfig;
  welcomeOfferExpiresAt?: number;
  accountStatus?: UserAccountStatus;
  walletFrozen?: boolean;
  onBack: () => void;
  onTransferUsdtToWallet: (input: {
    usdtQty: number;
    network: UsdtNetwork;
    toAddress: string;
  }) => Promise<void>;
}

export const UsdtWalletScreen: React.FC<UsdtWalletScreenProps> = ({
  walletBalance,
  usdtBalance,
  maskBalances,
  onToggleMask,
  orderFeedConfig,
  welcomeOfferExpiresAt,
  accountStatus = 'active',
  walletFrozen = false,
  onBack,
  onTransferUsdtToWallet,
}) => {
  const safeFeedConfig = useMemo(
    () => sanitizeOrderFeedConfig(orderFeedConfig ?? DEFAULT_ORDER_FEED_CONFIG),
    [orderFeedConfig]
  );
  const usdtMarketRate = safeFeedConfig.usdtMarketRateInr;
  const usdtBuyRate = safeFeedConfig.usdtBuyRateInr;
  const enabledNetworkOptions = useMemo(() => {
    const filtered = USDT_NETWORK_OPTIONS.filter((n) =>
      safeFeedConfig.usdtEnabledNetworks.includes(n.id)
    );
    return filtered.length > 0 ? filtered : USDT_NETWORK_OPTIONS;
  }, [safeFeedConfig.usdtEnabledNetworks]);

  const [transferStep, setTransferStep] = useState<1 | 2 | 3>(1);
  const [transferAgreementAccepted, setTransferAgreementAccepted] = useState(false);
  const [transferNetwork, setTransferNetwork] = useState<UsdtNetwork>(
    () => enabledNetworkOptions[0].id
  );
  const [transferAddress, setTransferAddress] = useState('');
  const [transferQtyStr, setTransferQtyStr] = useState(() =>
    usdtBalance > 0 ? String(Math.min(25, Math.round(usdtBalance * 100) / 100)) : '10'
  );
  const [transferError, setTransferError] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const welcomeOffer = useMemo(
    () => getWelcomeOfferRemaining(welcomeOfferExpiresAt, nowMs),
    [welcomeOfferExpiresAt, nowMs]
  );

  const inrEquivalent = Math.round(usdtBalance * usdtMarketRate * 100) / 100;
  const isRestricted = accountStatus !== 'active' || walletFrozen;

  const handleAdvanceTransferStep1 = () => {
    if (isRestricted) {
      setTransferError('USDT transfer is paused while wallet restrictions are active.');
      return;
    }
    const cleanAddr = transferAddress.trim();
    const addrCheck = validateUsdtTransfer({
      usdtQty: 1,
      availableUsdtBalance: Math.max(1, usdtBalance),
      network: transferNetwork,
      toAddress: cleanAddr,
    });
    if (!addrCheck.ok) {
      setTransferError(addrCheck.error || 'Enter a valid destination USDT address.');
      return;
    }
    setTransferError('');
    setTransferStep(2);
  };

  const handleAdvanceTransferStep2 = () => {
    const check = validateUsdtTransfer({
      usdtQty: Number(transferQtyStr) || 0,
      availableUsdtBalance: usdtBalance,
      network: transferNetwork,
      toAddress: transferAddress,
    });
    if (!check.ok) {
      setTransferError(check.error || 'Enter a valid USDT transfer amount.');
      return;
    }
    setTransferError('');
    setTransferAgreementAccepted(false);
    setTransferStep(3);
  };

  useAndroidBackHandler(true, () => {
    if (transferStep === 3) {
      setTransferStep(2);
      setTransferError('');
      return;
    }
    if (transferStep === 2) {
      setTransferStep(1);
      setTransferError('');
      return;
    }
    onBack();
  });

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRestricted) {
      setTransferError('USDT transfer is paused while wallet restrictions are active.');
      return;
    }
    if (!transferAgreementAccepted) {
      setTransferError('Please tick the settlement address verification agreement first.');
      return;
    }
    const check = validateUsdtTransfer({
      usdtQty: Number(transferQtyStr) || 0,
      availableUsdtBalance: usdtBalance,
      network: transferNetwork,
      toAddress: transferAddress,
    });
    if (!check.ok) {
      setTransferError(check.error || 'Invalid USDT transfer details.');
      return;
    }
    setTransferError('');
    setTransferring(true);
    try {
      await onTransferUsdtToWallet({
        usdtQty: check.cleanQty,
        network: transferNetwork,
        toAddress: check.cleanAddress,
      });
      setTransferAddress('');
      setTransferAgreementAccepted(false);
      setTransferStep(1);
    } finally {
      setTransferring(false);
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="usdt-wallet-screen">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back from USDT Wallet"
            data-testid="usdt-wallet-back-btn"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] hover:border-amber-400 text-neutral-800 dark:text-white flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 dark:text-white tracking-tight truncate">
              USDT Wallet &amp; Transfer
            </h1>
            <p className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
              {enabledNetworkOptions.map((n) => n.label).join(' · ')} · ₹0 Gas Fee Transfers
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs font-mono text-neutral-700 dark:text-neutral-200 shrink-0 whitespace-nowrap">
          <InrCoinIcon className="w-5 h-5 shrink-0" />
          <span className="font-bold tabular-nums">{formatCurrency(walletBalance, maskBalances)}</span>
        </div>
      </div>

      {/* Live Admin USDT Desk Strip */}
      <section
        aria-label="Today's Live USDT Desk Rates"
        data-testid="usdt-live-rates-strip"
        className="grid grid-cols-3 gap-2"
      >
        <div className="p-2.5 rounded-xl bg-white dark:bg-[#151922] border border-neutral-200 dark:border-[#2B3242] shadow-xs">
          <p className="text-[11px] text-neutral-500 dark:text-neutral-400 leading-tight">Market Rate</p>
          <p
            data-testid="usdt-market-rate-value"
            className="text-sm font-extrabold font-mono text-neutral-950 dark:text-white tabular-nums mt-0.5"
          >
            ₹{usdtMarketRate.toFixed(2)}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-500/35 shadow-xs">
          <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold leading-tight">Order Buy</p>
          <p
            data-testid="usdt-buy-rate-value"
            className="text-sm font-extrabold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5"
          >
            ₹{usdtBuyRate.toFixed(2)}
          </p>
        </div>
        <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/35 shadow-xs">
          <p className="text-[11px] text-amber-800 dark:text-amber-300 font-semibold leading-tight">Transfer Gas</p>
          <p className="text-sm font-extrabold font-mono text-amber-700 dark:text-amber-300 tabular-nums mt-0.5">
            ₹0 Fee
          </p>
        </div>
      </section>

      {/* Hero USDT Wallet Balance Card (BroPay Sunset Orange + Obsidian Theme) */}
      <section
        aria-label="USDT Balance Overview"
        className="relative p-4 sm:p-5 rounded-2xl bg-[#F97316] bg-gradient-to-br from-[#FF9A2E] via-[#F97316] to-[#EA580C] text-[#0A0A0A] border border-orange-600/75 shadow-sm space-y-4 overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-10 w-40 h-40 rounded-full bg-white/25 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 -left-10 w-36 h-36 rounded-full bg-orange-950/20 blur-2xl"
        />

        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-[#0A0A0A] flex items-center justify-center shrink-0 shadow-xs">
              <UsdtCoinIcon className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#431407]">
                Available Tether ({enabledNetworkOptions.map((n) => n.label).join(' / ')})
              </p>
              <p
                data-testid="usdt-wallet-balance"
                className="text-2xl sm:text-3xl font-extrabold font-mono text-[#0A0A0A] tracking-tight tabular-nums mt-0.5 truncate"
              >
                {maskBalances ? '••••• USDT' : `${usdtBalance.toFixed(2)} USDT`}
              </p>
              <p className="text-xs font-mono font-bold text-[#064E3B] mt-1 tabular-nums">
                Market Value: {formatCurrency(inrEquivalent, maskBalances)} (@ ₹{usdtMarketRate.toFixed(2)}/USDT)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleMask}
            aria-label={maskBalances ? 'Show USDT balance' : 'Hide USDT balance'}
            className="min-h-[40px] min-w-[40px] rounded-xl bg-[#FFF7ED]/85 hover:bg-[#FFF7ED] border border-[#0A0A0A]/15 flex items-center justify-center text-[#0A0A0A] shrink-0 transition-colors"
          >
            {maskBalances ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>
        </div>

        {/* Unified Obsidian Commission & Zero-Gas Bar */}
        <div className="relative z-10 p-3.5 rounded-xl bg-[#0A0A0A] text-white space-y-2.5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="space-y-0.5 min-w-0">
              <p className="font-bold text-[#FF9A2E] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {welcomeOffer.active
                    ? `${USDT_BOOSTED_COMMISSION_PCT.toFixed(1)}% Boosted Commission (${USDT_ORDER_COMMISSION_PCT}% + ${USDT_BOOST_EXTRA_PCT}% Boost)`
                    : `${USDT_ORDER_COMMISSION_PCT.toFixed(1)}% Per-Order USDT Commission`}
                </span>
              </p>
              <p className="text-neutral-300">
                Plus +₹{USDT_CASH_BONUS_PER_STEP_INR} Cash Bonus per ₹{USDT_CASH_BONUS_STEP_INR} order (+₹10 on ₹1,000+)
              </p>
            </div>
            {welcomeOffer.active && (
              <span className="font-mono text-xs font-extrabold text-[#FFD600] tabular-nums inline-flex items-center gap-1 whitespace-nowrap">
                <PendingTimerIcon className="w-3.5 h-3.5 shrink-0" />
                {formatCountdownHms(welcomeOffer.remainingMs)}
              </span>
            )}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-white">
              <Send className="w-3.5 h-3.5 text-[#FF9A2E]" />
              <span>On-Chain USDT Transfer</span>
            </span>
            <span className="font-mono text-emerald-400 font-semibold">
              Zero Network Fee
            </span>
          </div>
        </div>
      </section>

      {/* Transfer USDT Multi-Step Wizard Card */}
      <form
        onSubmit={(e) => void handleTransferSubmit(e)}
        aria-label="Transfer USDT to External Wallet"
        data-testid="usdt-hub-transfer-form"
        className="p-4 sm:p-5 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3.5"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-extrabold text-neutral-900 uppercase tracking-wide">
              Step {transferStep} of 3 ·{' '}
              {transferStep === 1
                ? 'Network & Wallet Address'
                : transferStep === 2
                ? 'Transfer Quantity'
                : 'Confirm On-Chain Transfer'}
            </span>
            <span className="font-mono text-emerald-700 font-bold tabular-nums">
              ₹0 Gas Fee · {transferNetwork}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {[1, 2, 3].map((stepNum) => (
              <div
                key={stepNum}
                className={`h-1.5 rounded-full transition-colors ${
                  stepNum <= transferStep ? 'bg-neutral-950' : 'bg-neutral-200'
                }`}
              />
            ))}
          </div>
        </div>

        {transferStep === 1 ? (
          <div className="space-y-3" data-testid="usdt-hub-transfer-step-1">
            <div className="space-y-1.5">
              <p className="text-xs font-bold text-neutral-900">Select Blockchain Network</p>
              <div className="grid grid-cols-3 gap-2">
                {enabledNetworkOptions.map((net) => {
                  const active = transferNetwork === net.id;
                  return (
                    <button
                      key={net.id}
                      type="button"
                      onClick={() => {
                        setTransferNetwork(net.id);
                        setTransferError('');
                      }}
                      data-testid={`usdt-transfer-net-${net.id}`}
                      className={`p-2.5 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-neutral-950 border-neutral-950 text-[#FFD600]'
                          : 'bg-neutral-50 border-neutral-200 text-neutral-800 hover:border-emerald-400'
                      }`}
                    >
                      <p className="text-xs font-extrabold">{net.label}</p>
                      <p
                        className={`text-[10px] truncate ${
                          active ? 'text-neutral-300' : 'text-neutral-500'
                        }`}
                      >
                        {net.confirmations}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="usdt-transfer-address"
                className="block text-xs font-semibold text-neutral-700"
              >
                External Destination Wallet Address ({transferNetwork})
              </label>
              <input
                id="usdt-transfer-address"
                type="text"
                value={transferAddress}
                onChange={(e) => {
                  setTransferAddress(e.target.value);
                  if (transferError) setTransferError('');
                }}
                placeholder={
                  transferNetwork === 'TRC20'
                    ? 'Enter TRC20 address starting with T...'
                    : `Enter ${transferNetwork} 0x wallet address...`
                }
                data-testid="usdt-transfer-address-input"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-neutral-950 text-xs font-mono text-neutral-950 outline-none"
              />
            </div>

            {transferError && (
              <p className="text-xs text-red-600 font-medium" role="alert">
                {transferError}
              </p>
            )}

            <button
              type="button"
              disabled={usdtBalance <= 0}
              onClick={handleAdvanceTransferStep1}
              data-testid="usdt-transfer-step1-next"
              className="w-full min-h-[46px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] text-xs sm:text-sm font-extrabold transition-colors"
            >
              Continue to Quantity →
            </button>
          </div>
        ) : transferStep === 2 ? (
          <div className="space-y-3" data-testid="usdt-hub-transfer-step-2">
            <div className="p-3 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-2 text-xs">
              <span className="text-neutral-600 truncate">
                To ({transferNetwork}):{' '}
                <strong className="font-mono text-neutral-950">
                  {transferAddress.trim().slice(0, 8)}...{transferAddress.trim().slice(-6)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setTransferStep(1)}
                className="font-bold text-amber-700 hover:underline shrink-0"
              >
                Edit
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="usdt-transfer-qty" className="font-semibold text-neutral-700">
                  Transfer Quantity (USDT)
                </label>
                <span className="text-neutral-500 font-mono tabular-nums">
                  Available: {usdtBalance.toFixed(2)} USDT
                </span>
              </div>
              <input
                id="usdt-transfer-qty"
                type="number"
                min={0.01}
                step="any"
                value={transferQtyStr}
                onChange={(e) => {
                  setTransferQtyStr(e.target.value);
                  if (transferError) setTransferError('');
                }}
                data-testid="usdt-transfer-qty-input"
                className="w-full min-h-[46px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-neutral-950 text-base font-extrabold font-mono text-neutral-950 tabular-nums outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                {[0.25, 0.5, 1].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() =>
                      setTransferQtyStr(
                        String(Math.round(usdtBalance * pct * 100) / 100)
                      )
                    }
                    className="min-h-[34px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-neutral-950 text-xs font-bold text-neutral-800"
                  >
                    {pct === 1 ? 'Max' : `${pct * 100}%`}
                  </button>
                ))}
              </div>
            </div>

            {transferError && (
              <p className="text-xs text-red-600 font-medium" role="alert">
                {transferError}
              </p>
            )}

            <div className="grid grid-cols-[auto_1fr] gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTransferError('');
                  setTransferStep(1);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs font-bold"
              >
                ← Back
              </button>
              <button
                type="button"
                onClick={handleAdvanceTransferStep2}
                data-testid="usdt-transfer-step2-next"
                className="min-h-[46px] px-4 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs sm:text-sm font-extrabold transition-colors"
              >
                Review Transfer Summary →
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3.5" data-testid="usdt-hub-transfer-step-3">
            <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Transfer Network</span>
                <span className="font-mono font-bold text-neutral-950">{transferNetwork}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-neutral-600 shrink-0">Destination Address</span>
                <span className="font-mono font-bold text-neutral-950 truncate">
                  {transferAddress.trim()}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-neutral-600">Network Gas Fee</span>
                <span className="font-mono font-semibold text-emerald-700">₹0.00 (Covered)</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-neutral-200">
                <span className="font-bold text-neutral-950">Total USDT Debited</span>
                <span className="text-base font-extrabold font-mono text-neutral-950 tabular-nums">
                  {(Math.round((Number(transferQtyStr) || 0) * 100) / 100).toFixed(2)} USDT
                </span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer text-xs text-neutral-800">
              <input
                type="checkbox"
                checked={transferAgreementAccepted}
                onChange={(e) => {
                  setTransferAgreementAccepted(e.target.checked);
                  if (transferError) setTransferError('');
                }}
                data-testid="usdt-transfer-agreement-checkbox"
                className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-amber-600 focus:ring-amber-500 shrink-0 accent-[#FFD600]"
              />
              <span className="leading-relaxed">
                I verify that{' '}
                <strong className="font-mono font-bold text-neutral-950">
                  {transferAddress.trim().slice(0, 10)}...{transferAddress.trim().slice(-6)}
                </strong>{' '}
                is a valid <strong className="font-bold">{transferNetwork}</strong> wallet address and understand on-chain USDT transfers are irreversible.
              </span>
            </label>

            {transferError && (
              <p className="text-xs text-red-600 font-medium" role="alert">
                {transferError}
              </p>
            )}

            <div className="grid grid-cols-[auto_1fr] gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setTransferError('');
                  setTransferAgreementAccepted(false);
                  setTransferStep(2);
                }}
                className="min-h-[46px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-800 text-xs font-bold"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={transferring || usdtBalance <= 0 || !transferAgreementAccepted}
                data-testid="usdt-transfer-submit-btn"
                className="min-h-[46px] px-4 rounded-xl bg-neutral-950 hover:bg-neutral-800 disabled:bg-neutral-200 disabled:text-neutral-500 text-[#FFD600] text-xs sm:text-sm font-extrabold transition-colors"
              >
                {transferring
                  ? 'Broadcasting Transfer...'
                  : `Confirm Send ${(Math.round((Number(transferQtyStr) || 0) * 100) / 100).toFixed(2)} USDT`}
              </button>
            </div>
          </div>
        )}

        <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Zero-gas USDT transfers settle directly to your verified {transferNetwork} wallet.</span>
        </p>
      </form>
    </div>
  );
};
