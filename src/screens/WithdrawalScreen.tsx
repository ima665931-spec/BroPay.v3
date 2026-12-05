import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { BankOrUpiIcon } from '../components/BankIcons';
import {
  AutoActiveSealIcon,
  PendingHourglassIcon,
} from '../components/BroPayStatusIcons';
import type { PaymentMethod } from '../types/bropay';
import type { AdminWithdrawalRequest, UserAccountStatus } from '../utils/admin';
import { formatCurrency } from '../utils/finance';
import {
  MIN_WITHDRAWAL_INR,
  checkWithdrawalEligibility,
  computeMultipleOfTenAmount,
  hasCustomWithdrawalConstraints,
  maskPaymentMethodForDisplay,
} from '../utils/withdrawal';
import { useAndroidBackHandler } from '../utils/androidBack';

export interface WithdrawalSubmitOutcome {
  ok: boolean;
  reason?: string;
}

interface WithdrawalScreenProps {
  walletBalance: number;
  maskBalances: boolean;
  accountStatus: UserAccountStatus;
  walletFrozen: boolean;
  paymentMethods: PaymentMethod[];
  withdrawalRequests: AdminWithdrawalRequest[];
  dailyCountLimit?: number;
  todayCountUsed?: number;
  dailyAmountLimit?: number;
  todayAmountUsed?: number;
  withdrawalRuleNote?: string;
  onBack: () => void;
  onAddPaymentMethod: () => void;
  onEditPaymentMethod: (method: PaymentMethod) => void;
  onDeletePaymentMethod: (methodId: string) => Promise<void> | void;
  onSetPrimaryMethod: (methodId: string) => void;
  onSubmitWithdrawalRequest: (
    amount: number,
    primaryMethod: PaymentMethod
  ) => Promise<WithdrawalSubmitOutcome>;
}

export const WithdrawalScreen: React.FC<WithdrawalScreenProps> = ({
  walletBalance,
  maskBalances,
  accountStatus,
  walletFrozen,
  paymentMethods,
  withdrawalRequests,
  dailyCountLimit,
  todayCountUsed = 0,
  dailyAmountLimit,
  todayAmountUsed = 0,
  withdrawalRuleNote,
  onBack,
  onAddPaymentMethod,
  onEditPaymentMethod,
  onDeletePaymentMethod,
  onSetPrimaryMethod,
  onSubmitWithdrawalRequest,
}) => {
  const [transientOnId, setTransientOnId] = useState<string | null>(null);
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  useAndroidBackHandler(true, onBack);
  const [zatkaId, setZatkaId] = useState<string | null>(null);
  const [toggleError, setToggleError] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const timersRef = useRef<number[]>([]);
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
  }, []);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  };

  const activePending = useMemo(
    () => withdrawalRequests.find((w) => w.status === 'pending') ?? null,
    [withdrawalRequests]
  );

  const baseEligibility = useMemo(
    () =>
      checkWithdrawalEligibility({
        walletBalance,
        accountStatus,
        walletFrozen,
        hasPrimaryMethod: paymentMethods.length > 0,
        primaryMethodKind: 'bank',
        hasPendingWithdrawal: Boolean(activePending),
        dailyCountLimit,
        todayCountUsed,
        dailyAmountLimit,
        todayAmountUsed,
      }),
    [
      walletBalance,
      accountStatus,
      walletFrozen,
      paymentMethods.length,
      activePending,
      dailyCountLimit,
      todayCountUsed,
      dailyAmountLimit,
      todayAmountUsed,
    ]
  );

  const requestMultipleTenAmount = useMemo(() => {
    if (baseEligibility.eligible && baseEligibility.withdrawAmount > 0) {
      return baseEligibility.withdrawAmount;
    }
    return computeMultipleOfTenAmount(walletBalance);
  }, [baseEligibility, walletBalance]);

  const hasCustomRules = hasCustomWithdrawalConstraints({
    dailyCountLimit,
    dailyAmountLimit,
    withdrawalRuleNote,
  });

  const triggerZatkaBounce = (methodId: string, reason: string) => {
    setTransientOnId(methodId);
    setToggleError(reason);
    scheduleTimeout(() => {
      setTransientOnId((curr) => (curr === methodId ? null : curr));
      setZatkaId(methodId);
      scheduleTimeout(() => {
        setZatkaId((curr) => (curr === methodId ? null : curr));
      }, 450);
    }, 300);
  };

  const handleToggleMethod = async (pm: PaymentMethod) => {
    if (submittingId || deletingId) return;
    setConfirmDeleteId(null);

    const isCurrentlyActive = activePending?.paymentMethodId === pm.id;
    if (isCurrentlyActive) {
      triggerZatkaBounce(
        pm.id,
        `Payout ${activePending.referenceId} (${formatCurrency(activePending.amount, maskBalances)}) is currently processing.`
      );
      return;
    }

    const check = checkWithdrawalEligibility({
      walletBalance,
      accountStatus,
      walletFrozen,
      hasPrimaryMethod: true,
      primaryMethodKind: pm.kind,
      hasPendingWithdrawal: Boolean(activePending),
      dailyCountLimit,
      todayCountUsed,
      dailyAmountLimit,
      todayAmountUsed,
    });

    if (!check.eligible) {
      triggerZatkaBounce(
        pm.id,
        check.reason ?? 'Not eligible for Settlement Window right now.'
      );
      return;
    }

    setToggleError('');
    setSubmittingId(pm.id);
    if (!pm.isPrimary) {
      onSetPrimaryMethod(pm.id);
    }

    try {
      const result = await onSubmitWithdrawalRequest(check.withdrawAmount, pm);
      if (!result.ok) {
        triggerZatkaBounce(
          pm.id,
          result.reason ?? 'Automated payout could not be completed.'
        );
      }
    } catch {
      triggerZatkaBounce(
        pm.id,
        'Unable to start automated payout right now. Please try again.'
      );
    } finally {
      setSubmittingId((curr) => (curr === pm.id ? null : curr));
    }
  };

  const handleConfirmDelete = async (methodId: string) => {
    if (deletingId) return;
    setDeletingId(methodId);
    setToggleError('');
    try {
      await onDeletePaymentMethod(methodId);
      setConfirmDeleteId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4" data-testid="withdrawal-screen">
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back from Settlement Window"
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-800 shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-neutral-950 leading-tight truncate">
              Settlement Window
            </h1>
            <p className="text-[11px] text-neutral-500 leading-tight truncate">
              Bank Account Settlement Window active (UPI blocked) · Toggle ON for ×10 ₹ payout
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onAddPaymentMethod}
          data-testid="withdraw-header-add-btn"
          className="min-h-[40px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-xs font-bold text-[#0A0A0A] inline-flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>Add Method</span>
        </button>
      </div>

      {/* Top Wallet Balance & ×10 Auto-Request Overview */}
      <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-neutral-500">Available Wallet Balance</p>
            <p
              data-testid="withdraw-available-balance"
              className="text-2xl font-extrabold font-mono text-neutral-950 tabular-nums mt-0.5 truncate"
            >
              {formatCurrency(walletBalance, maskBalances)}
            </p>
          </div>

          <div className="text-right shrink-0">
            <p className="text-[11px] text-neutral-500">Auto Payout (×10)</p>
            <p
              data-testid="withdraw-multiple-ten-amount"
              className="text-lg font-extrabold font-mono text-amber-700 tabular-nums mt-0.5"
            >
              {activePending
                ? formatCurrency(activePending.amount, maskBalances)
                : formatCurrency(requestMultipleTenAmount, maskBalances)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-neutral-200/80 text-xs text-neutral-600">
          <div className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Zero Processing Fee · Details Masked</span>
          </div>
          {hasCustomRules ? (
            <span
              data-testid="withdrawal-admin-rules-banner"
              className="font-mono text-[11px] text-amber-800 font-semibold"
            >
              {[
                dailyCountLimit && dailyCountLimit > 0
                  ? `${todayCountUsed}/${dailyCountLimit} payouts today`
                  : null,
                dailyAmountLimit && dailyAmountLimit > 0
                  ? `₹${todayAmountUsed.toLocaleString('en-IN')}/₹${dailyAmountLimit.toLocaleString('en-IN')} daily`
                  : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Custom Limits Active'}
            </span>
          ) : (
            <span className="text-[11px] text-neutral-500">
              Min ₹{MIN_WITHDRAWAL_INR} · Multiples of ₹10
            </span>
          )}
        </div>

        {withdrawalRuleNote?.trim() && (
          <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 leading-relaxed">
            {withdrawalRuleNote.trim()}
          </p>
        )}
      </section>

      {/* Active Automated Payout Banner */}
      {activePending && (
        <section
          data-testid="withdraw-live-working-banner"
          className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-300 flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <PendingHourglassIcon className="w-9 h-9 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-emerald-950 truncate">
                Automated Payout In Progress ({activePending.referenceId})
              </p>
              <p className="text-[11px] text-emerald-800 truncate tabular-nums">
                {formatCurrency(activePending.amount, maskBalances)} · Instant Auto-Settlement
              </p>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 shrink-0">
            <AutoActiveSealIcon className="w-6 h-6 shrink-0" />
            <span className="text-xs font-extrabold text-emerald-900 whitespace-nowrap">
              Active
            </span>
          </div>
        </section>
      )}

      {/* Eligibility / Zatka Bounce Alert */}
      {toggleError && (
        <div
          role="alert"
          data-testid="withdraw-eligibility-error"
          className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span className="font-medium leading-relaxed">{toggleError}</span>
        </div>
      )}

      {/* Empty State or Masked Toggle Cards */}
      {paymentMethods.length === 0 ? (
        <section
          data-testid="withdraw-no-method-prompt"
          className="p-6 sm:p-8 rounded-2xl bg-white border border-amber-300 shadow-xs text-center space-y-4"
        >
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
            <Building2 className="w-7 h-7" />
          </div>
          <div className="max-w-sm mx-auto space-y-1.5">
            <h2 className="text-base sm:text-lg font-bold text-neutral-950">
              Add Bank Account
            </h2>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Add your verified Bank Account to create a payout card. Toggle ON to settle in multiples of ₹10 via the Settlement Window (UPI payouts are paused).
            </p>
          </div>
          <button
            type="button"
            onClick={onAddPaymentMethod}
            data-testid="withdraw-add-method-cta"
            className="min-h-[48px] px-6 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Payment Method</span>
          </button>
        </section>
      ) : (
        <section aria-label="Saved payout methods" className="space-y-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-sm font-bold text-neutral-950">
              Saved Payout Methods ({paymentMethods.length})
            </h2>
            <span className="text-[11px] text-neutral-500">
              Toggle ON for auto payout
            </span>
          </div>

          <div className="space-y-3">
            {paymentMethods.map((pm) => {
              const masked = maskPaymentMethodForDisplay(pm);
              const isActivePending = activePending?.paymentMethodId === pm.id;
              const isSubmitting = submittingId === pm.id;
              const isTransientOn = transientOnId === pm.id;
              const isOn = isActivePending || isSubmitting || isTransientOn;
              const isZatka = zatkaId === pm.id;
              const isConfirmingDelete = confirmDeleteId === pm.id;

              return (
                <article
                  key={pm.id}
                  data-testid={`withdraw-method-card-${pm.id}`}
                  className={`p-4 rounded-2xl bg-white border transition-colors shadow-xs space-y-3 ${
                    isZatka ? 'animate-toggle-zatka border-red-400 bg-red-50/30' : ''
                  } ${
                    isActivePending
                      ? 'border-emerald-400 ring-1 ring-emerald-200'
                      : !isZatka
                      ? 'border-neutral-200'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <BankOrUpiIcon
                        kind={pm.kind}
                        label={pm.label}
                        provider={pm.provider}
                        identifier={pm.identifier}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <h3 className="text-sm font-bold text-neutral-950 truncate">
                            {masked.title}
                          </h3>
                          <span className="px-1.5 py-0.5 rounded-md bg-neutral-100 text-[10px] font-bold text-neutral-600 shrink-0">
                            {masked.typeBadge}
                          </span>
                          {pm.kind === 'upi' && (
                            <span className="px-1.5 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800 shrink-0">
                              Paused
                            </span>
                          )}
                        </div>
                        <p
                          data-testid={`withdraw-method-masked-${pm.id}`}
                          className="text-xs font-mono font-semibold text-neutral-600 mt-0.5 tracking-wider"
                        >
                          {masked.maskedIdentifier}
                        </p>
                      </div>
                    </div>

                    {/* Instant Settlement Window Toggle Switch */}
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isOn}
                      aria-label={`Toggle Settlement Window on ${masked.title} ${masked.maskedIdentifier}`}
                      data-testid={`withdraw-toggle-${pm.id}`}
                      disabled={Boolean(submittingId) || Boolean(deletingId)}
                      onClick={() => {
                        void handleToggleMethod(pm);
                      }}
                      className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                        isOn
                          ? isTransientOn
                            ? 'bg-amber-400'
                            : 'bg-emerald-500'
                          : 'bg-neutral-300 hover:bg-neutral-400'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ${
                          isOn ? 'translate-x-6' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Card Footer: Status + Edit / Delete Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-neutral-100">
                    <span className="text-[11px] font-medium text-neutral-500">
                      {isActivePending
                        ? `Auto-settling ${formatCurrency(activePending.amount, maskBalances)}`
                        : isSubmitting
                        ? 'Auto-processing...'
                        : pm.kind === 'upi'
                        ? 'UPI payouts blocked · Use Bank Account'
                        : 'Sensitive details hidden'}
                    </span>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          disabled={deletingId === pm.id}
                          className="min-h-[32px] px-2.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            void handleConfirmDelete(pm.id);
                          }}
                          disabled={deletingId === pm.id}
                          data-testid={`withdraw-confirm-delete-${pm.id}`}
                          className="min-h-[32px] px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold"
                        >
                          {deletingId === pm.id ? 'Removing...' : 'Confirm Delete'}
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onEditPaymentMethod(pm)}
                          disabled={isActivePending || Boolean(submittingId)}
                          data-testid={`withdraw-edit-${pm.id}`}
                          className="min-h-[32px] px-2.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 disabled:opacity-45 text-neutral-800 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(pm.id)}
                          disabled={isActivePending || Boolean(submittingId)}
                          data-testid={`withdraw-delete-${pm.id}`}
                          className="min-h-[32px] px-2.5 rounded-lg bg-red-50 hover:bg-red-100 disabled:opacity-45 text-red-600 text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
