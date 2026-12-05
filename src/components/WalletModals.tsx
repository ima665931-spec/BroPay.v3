import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import type { PaymentMethod } from '../types/bropay';
import { formatCurrency, validateTransactionAmount } from '../utils/finance';
import {
  validateP2PRecipientForTransfer,
  type VerifiedBroPayRecipient,
} from '../utils/transfer';
import {
  MAX_WITHDRAWAL_INR,
  maskPaymentMethodForDisplay,
  parsePaymentMethodDetails,
  validateBankMethodInput,
  validateUpiMethodInput,
} from '../utils/withdrawal';
import { useAndroidBackHandler } from '../utils/androidBack';
import { AnimatedSuccessTickIcon } from './BroPayStatusIcons';

export type WalletActionKind =
  | 'deposit'
  | 'withdraw'
  | 'transfer'
  | 'add-method'
  | 'edit-method';

const UPI_APP_QUICK_OPTIONS = [
  'PhonePe',
  'Google Pay',
  'Paytm',
  'BHIM UPI',
  'ICICI Bank',
  'HDFC Bank',
];

interface WalletActionModalProps {
  kind: WalletActionKind;
  currentUserId: string;
  walletBalance: number;
  paymentMethods: PaymentMethod[];
  editingMethod?: PaymentMethod | null;
  onClose: () => void;
  onVerifyRecipient: (query: string) => Promise<VerifiedBroPayRecipient | null>;
  onSubmitDeposit: (amount: number, methodLabel: string, simulateFailure: boolean) => void;
  onSubmitWithdraw: (amount: number, methodLabel: string, simulateFailure: boolean) => void;
  onSubmitTransfer: (
    amount: number,
    recipient: VerifiedBroPayRecipient,
    note: string
  ) => void;
  onAddPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => void;
  onUpdatePaymentMethod?: (id: string, method: Omit<PaymentMethod, 'id'>) => void;
}

const PRESET_AMOUNTS = [500, 2000, 5000, 10000];

export const WalletActionModal: React.FC<WalletActionModalProps> = ({
  kind,
  currentUserId,
  walletBalance,
  paymentMethods,
  editingMethod,
  onClose,
  onVerifyRecipient,
  onSubmitDeposit,
  onSubmitWithdraw,
  onSubmitTransfer,
  onAddPaymentMethod,
  onUpdatePaymentMethod,
}) => {
  const [amountStr, setAmountStr] = useState(kind === 'deposit' ? '5000' : '1500');
  const [selectedMethodId, setSelectedMethodId] = useState(
    paymentMethods[0]?.id ?? ''
  );
  const [recipient, setRecipient] = useState('');
  const [note, setNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Security verification state for P2P transfer
  const [transferStep, setTransferStep] = useState<1 | 2 | 3>(1);
  const [transferAgreementAccepted, setTransferAgreementAccepted] = useState(false);
  const [checkingRecipient, setCheckingRecipient] = useState(false);
  const [verifiedRecipient, setVerifiedRecipient] =
    useState<VerifiedBroPayRecipient | null>(null);
  const [recipientCheckMsg, setRecipientCheckMsg] = useState('');
  const [recipientCheckFailed, setRecipientCheckFailed] = useState(false);

  // Add / Edit payment method state (UPI & BANK only)
  const initialParsed = editingMethod
    ? parsePaymentMethodDetails(editingMethod)
    : null;
  const [pmKind, setPmKind] = useState<'upi' | 'bank'>(
    initialParsed?.kind ?? 'bank'
  );
  const [holderName, setHolderName] = useState(initialParsed?.holderName ?? '');
  const [bankName, setBankName] = useState(initialParsed?.bankOrProvider ?? '');
  const [accountNumber, setAccountNumber] = useState(
    initialParsed?.accountNumber ?? ''
  );
  const [confirmAccountNumber, setConfirmAccountNumber] = useState(
    initialParsed?.accountNumber ?? ''
  );
  const [ifscCode, setIfscCode] = useState(initialParsed?.ifscCode ?? '');
  const [confirmIfscCode, setConfirmIfscCode] = useState(
    initialParsed?.ifscCode ?? ''
  );
  const [upiId, setUpiId] = useState(initialParsed?.upiId ?? '');
  const [confirmUpiId, setConfirmUpiId] = useState(initialParsed?.upiId ?? '');
  const [upiProvider, setUpiProvider] = useState(
    initialParsed?.kind === 'upi' && initialParsed.bankOrProvider
      ? initialParsed.bankOrProvider
      : 'PhonePe'
  );

  useEffect(() => {
    if (kind !== 'edit-method' || !editingMethod) return;
    const parsed = parsePaymentMethodDetails(editingMethod);
    setPmKind(parsed.kind);
    setHolderName(parsed.holderName);
    setBankName(parsed.bankOrProvider);
    setAccountNumber(parsed.accountNumber);
    setConfirmAccountNumber(parsed.accountNumber);
    setIfscCode(parsed.ifscCode);
    setConfirmIfscCode(parsed.ifscCode);
    setUpiId(parsed.upiId);
    setConfirmUpiId(parsed.upiId);
    if (parsed.kind === 'upi' && parsed.bankOrProvider) {
      setUpiProvider(parsed.bankOrProvider);
    }
    setErrorMsg('');
  }, [kind, editingMethod]);

  const selectedMethod =
    paymentMethods.find((m) => m.id === selectedMethodId) ?? paymentMethods[0];

  // Auto-run security recipient check after short typing pause
  useEffect(() => {
    if (kind !== 'transfer') return;
    const q = recipient.trim();
    if (!q || q.length < 3) {
      setVerifiedRecipient(null);
      setRecipientCheckMsg('');
      setRecipientCheckFailed(false);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setCheckingRecipient(true);
      setRecipientCheckMsg('');
      setRecipientCheckFailed(false);
      try {
        const match = await onVerifyRecipient(q);
        if (!active) return;
        const guard = validateP2PRecipientForTransfer({
          currentUserId,
          verifiedRecipient: match,
        });
        if (!guard.ok) {
          setVerifiedRecipient(null);
          setRecipientCheckFailed(true);
          setRecipientCheckMsg(guard.error ?? 'Recipient not found on BroPay.');
        } else {
          setVerifiedRecipient(match);
          setRecipientCheckFailed(false);
          setRecipientCheckMsg(
            `Verified BroPay Account · ${match?.displayName} (${match?.handleLabel})`
          );
        }
      } catch (err) {
        if (!active) return;
        setVerifiedRecipient(null);
        setRecipientCheckFailed(true);
        setRecipientCheckMsg(
          err instanceof Error && err.message
            ? err.message
            : 'Security check failed: Unable to verify BroPay recipient.'
        );
      } finally {
        if (active) setCheckingRecipient(false);
      }
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [recipient, kind, currentUserId, onVerifyRecipient]);

  const handleManualVerify = async () => {
    const q = recipient.trim();
    if (!q || q.length < 3) {
      setRecipientCheckFailed(true);
      setRecipientCheckMsg('Enter a @bropay handle, UPI ID, or 10-digit mobile number.');
      return;
    }
    setCheckingRecipient(true);
    setRecipientCheckMsg('');
    setRecipientCheckFailed(false);
    try {
      const match = await onVerifyRecipient(q);
      const guard = validateP2PRecipientForTransfer({
        currentUserId,
        verifiedRecipient: match,
      });
      if (!guard.ok) {
        setVerifiedRecipient(null);
        setRecipientCheckFailed(true);
        setRecipientCheckMsg(guard.error ?? 'Recipient not found on BroPay.');
      } else {
        setVerifiedRecipient(match);
        setRecipientCheckFailed(false);
        setRecipientCheckMsg(
          `Verified BroPay Account · ${match?.displayName} (${match?.handleLabel})`
        );
      }
    } catch (err) {
      setVerifiedRecipient(null);
      setRecipientCheckFailed(true);
      setRecipientCheckMsg(
        err instanceof Error && err.message
          ? err.message
          : 'Security check error while verifying recipient.'
      );
    } finally {
      setCheckingRecipient(false);
    }
  };

  const handleWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amountStr);

    if (kind === 'deposit') {
      setErrorMsg('Deposits are accepted exclusively via verified UPI QR Orders.');
      return;
    }

    if (kind === 'withdraw') {
      setErrorMsg('Settlement Window payouts must be submitted via your linked Primary Bank Account.');
      return;
    }

    if (kind === 'transfer') {
      let target = verifiedRecipient;
      if (!target && recipient.trim().length >= 3) {
        setCheckingRecipient(true);
        try {
          target = await onVerifyRecipient(recipient.trim());
        } finally {
          setCheckingRecipient(false);
        }
      }

      const guard = validateP2PRecipientForTransfer({
        currentUserId,
        verifiedRecipient: target,
      });
      if (!guard.ok || !target) {
        setErrorMsg(guard.error ?? 'Verify a valid BroPay recipient first.');
        setRecipientCheckFailed(true);
        return;
      }

      const check = validateTransactionAmount({
        amount: numericAmount,
        minAmount: 10,
        maxAmount: MAX_WITHDRAWAL_INR,
        availableBalance: walletBalance,
        requireBalanceCheck: true,
      });
      if (!check.valid) {
        setErrorMsg(check.error ?? 'Invalid transfer amount.');
        return;
      }

      if (transferStep !== 3) {
        setErrorMsg('');
        setTransferAgreementAccepted(false);
        setTransferStep(3);
        return;
      }

      if (!transferAgreementAccepted) {
        setErrorMsg('Please tick the transfer confirmation agreement before sending.');
        return;
      }

      setErrorMsg('');
      onSubmitTransfer(numericAmount, target, note.trim());
    }
  };

  const isMethodModal = kind === 'add-method' || kind === 'edit-method';

  const handleNewMethodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation =
      pmKind === 'bank'
        ? validateBankMethodInput({
            holderName,
            accountNumber,
            confirmAccountNumber,
            ifscCode,
            confirmIfscCode,
            bankName,
          })
        : validateUpiMethodInput({
            holderName,
            upiId,
            confirmUpiId,
            provider: upiProvider,
          });

    if (!validation.valid || !validation.normalizedPayload) {
      setErrorMsg(validation.error ?? 'Check your payment method details and try again.');
      return;
    }

    setErrorMsg('');
    const payload: Omit<PaymentMethod, 'id'> = {
      ...validation.normalizedPayload,
      isPrimary:
        kind === 'edit-method' && editingMethod
          ? editingMethod.isPrimary
          : paymentMethods.length === 0,
    };

    if (kind === 'edit-method' && editingMethod && onUpdatePaymentMethod) {
      onUpdatePaymentMethod(editingMethod.id, payload);
    } else {
      onAddPaymentMethod(payload);
    }
    onClose();
  };

  useAndroidBackHandler(true, () => {
    if (kind === 'transfer' && transferStep === 3) {
      setTransferStep(1);
      setErrorMsg('');
      return;
    }
    onClose();
  });

  const editTitle = pmKind === 'bank' ? 'Edit Bank Account' : 'Edit UPI ID';

  const titleMap: Record<WalletActionKind, string> = {
    deposit: 'Add Money to Wallet',
    withdraw: 'Settlement Window',
    transfer: 'Send Money on BroPay',
    'add-method': 'Add Payout Method',
    'edit-method': editTitle,
  };

  const acctMismatch =
    confirmAccountNumber.length > 0 &&
    accountNumber.replace(/\s+/g, '') !== confirmAccountNumber.replace(/\s+/g, '');
  const ifscMismatch =
    confirmIfscCode.length > 0 &&
    ifscCode.trim().toUpperCase() !== confirmIfscCode.trim().toUpperCase();
  const upiMismatch =
    confirmUpiId.length > 0 &&
    upiId.trim().toLowerCase() !== confirmUpiId.trim().toLowerCase();

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F8FA] dark:bg-[#0B0D12] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wallet-modal-title"
    >
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151922]/95 backdrop-blur-md border-b border-neutral-200 dark:border-[#2B3242]">
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              aria-label="Back from wallet action"
              className="min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 hover:text-neutral-950 hover:border-amber-400 flex items-center justify-center shrink-0 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h2 id="wallet-modal-title" className="text-base sm:text-lg font-extrabold text-neutral-950 truncate">
                {titleMap[kind]}
              </h2>
              {!isMethodModal && (
                <p className="text-xs text-neutral-500 tabular-nums truncate">
                  Wallet Balance: {formatCurrency(walletBalance)}
                </p>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 sm:px-6 py-5 pb-14">
        <div className="rounded-2xl bg-white border border-neutral-200 shadow-xs p-5 sm:p-6">

        {isMethodModal ? (
          <form onSubmit={handleNewMethodSubmit} className="space-y-3.5" data-testid="payment-method-form">
            {kind === 'add-method' ? (
              <div className="grid grid-cols-2 gap-2">
                {(['bank', 'upi'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setPmKind(k);
                      setErrorMsg('');
                    }}
                    data-testid={`method-kind-tab-${k}`}
                    className={`min-h-[44px] rounded-xl text-xs font-bold uppercase transition-colors ${
                      pmKind === k
                        ? 'bg-[#FFD600] text-[#0A0A0A]'
                        : 'bg-neutral-50 text-neutral-600 border border-neutral-200 hover:text-neutral-950'
                    }`}
                  >
                    {k === 'bank' ? 'Bank Account' : 'UPI ID'}
                  </button>
                ))}
              </div>
            ) : (
              <div
                data-testid="edit-method-locked-kind"
                className="px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-2 text-xs"
              >
                <span className="font-bold text-amber-900">
                  {pmKind === 'bank' ? 'Bank Account Details' : 'UPI ID Details'}
                </span>
                <span className="text-[11px] font-semibold text-amber-700">
                  Editing saved {pmKind === 'bank' ? 'Bank' : 'UPI'} method
                </span>
              </div>
            )}

            {kind === 'add-method' && pmKind === 'upi' && (
              <p className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900">
                Note: Settlement Window payouts settle exclusively to verified Bank Accounts.
              </p>
            )}

            {pmKind === 'bank' ? (
              <>
                <div>
                  <label htmlFor="pm-bank-holder" className="block text-xs font-medium text-neutral-700 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    id="pm-bank-holder"
                    data-testid="pm-bank-holder"
                    type="text"
                    value={holderName}
                    onChange={(e) => {
                      setHolderName(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Full name as per bank passbook"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pm-bank-name" className="block text-xs font-medium text-neutral-700 mb-1">
                    Bank Name
                  </label>
                  <input
                    id="pm-bank-name"
                    data-testid="pm-bank-name"
                    type="text"
                    value={bankName}
                    onChange={(e) => {
                      setBankName(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="e.g. HDFC Bank, State Bank of India"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pm-account-number" className="block text-xs font-medium text-neutral-700 mb-1">
                    Account Number
                  </label>
                  <input
                    id="pm-account-number"
                    data-testid="pm-account-number"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    value={accountNumber}
                    onChange={(e) => {
                      setAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18));
                      setErrorMsg('');
                    }}
                    placeholder="9 to 18 digit account number"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono text-neutral-950 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pm-confirm-account-number" className="block text-xs font-medium text-neutral-700 mb-1">
                    Confirm Account Number
                  </label>
                  <input
                    id="pm-confirm-account-number"
                    data-testid="pm-confirm-account-number"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={confirmAccountNumber}
                    onChange={(e) => {
                      setConfirmAccountNumber(e.target.value.replace(/\D/g, '').slice(0, 18));
                      setErrorMsg('');
                    }}
                    placeholder="Re-enter account number"
                    className={`w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border text-sm font-mono text-neutral-950 outline-none ${
                      acctMismatch ? 'border-red-400' : 'border-neutral-200 focus:border-amber-500'
                    }`}
                  />
                  {acctMismatch && (
                    <p className="text-[11px] text-red-600 mt-1">
                      Account numbers do not match.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="pm-ifsc" className="block text-xs font-medium text-neutral-700 mb-1">
                      IFSC Code
                    </label>
                    <input
                      id="pm-ifsc"
                      data-testid="pm-ifsc"
                      type="text"
                      autoComplete="off"
                      value={ifscCode}
                      onChange={(e) => {
                        setIfscCode(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11)
                        );
                        setErrorMsg('');
                      }}
                      placeholder="HDFC0001234"
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono uppercase text-neutral-950 outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="pm-confirm-ifsc" className="block text-xs font-medium text-neutral-700 mb-1">
                      Confirm IFSC Code
                    </label>
                    <input
                      id="pm-confirm-ifsc"
                      data-testid="pm-confirm-ifsc"
                      type="text"
                      autoComplete="off"
                      value={confirmIfscCode}
                      onChange={(e) => {
                        setConfirmIfscCode(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 11)
                        );
                        setErrorMsg('');
                      }}
                      placeholder="Re-enter IFSC"
                      className={`w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border text-sm font-mono uppercase text-neutral-950 outline-none ${
                        ifscMismatch ? 'border-red-400' : 'border-neutral-200 focus:border-amber-500'
                      }`}
                    />
                  </div>
                </div>
                {ifscMismatch && (
                  <p className="text-[11px] text-red-600 -mt-1">
                    IFSC codes do not match.
                  </p>
                )}
              </>
            ) : (
              <>
                <div>
                  <label htmlFor="pm-upi-holder" className="block text-xs font-medium text-neutral-700 mb-1">
                    Account Holder Name
                  </label>
                  <input
                    id="pm-upi-holder"
                    data-testid="pm-upi-holder"
                    type="text"
                    value={holderName}
                    onChange={(e) => {
                      setHolderName(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="Verified banking name"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  />
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-700 mb-1.5">
                    UPI App / Bank Provider
                  </span>
                  <div className="grid grid-cols-3 gap-1.5 mb-2">
                    {UPI_APP_QUICK_OPTIONS.map((prov) => (
                      <button
                        key={prov}
                        type="button"
                        onClick={() => {
                          setUpiProvider(prov);
                          setErrorMsg('');
                        }}
                        className={`min-h-[34px] px-2 rounded-lg text-[11px] font-semibold border transition-colors truncate ${
                          upiProvider === prov
                            ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                            : 'bg-neutral-50 border-neutral-200 text-neutral-700 hover:border-neutral-300'
                        }`}
                      >
                        {prov}
                      </button>
                    ))}
                  </div>
                  <input
                    id="pm-upi-provider"
                    data-testid="pm-upi-provider"
                    type="text"
                    value={upiProvider}
                    onChange={(e) => {
                      setUpiProvider(e.target.value);
                      setErrorMsg('');
                    }}
                    placeholder="PhonePe, Google Pay, or Bank Name"
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pm-upi-id" className="block text-xs font-medium text-neutral-700 mb-1">
                    UPI ID
                  </label>
                  <input
                    id="pm-upi-id"
                    data-testid="pm-upi-id"
                    type="text"
                    autoComplete="off"
                    value={upiId}
                    onChange={(e) => {
                      setUpiId(e.target.value.trim());
                      setErrorMsg('');
                    }}
                    placeholder="name@ybl"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm font-mono text-neutral-950 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="pm-confirm-upi-id" className="block text-xs font-medium text-neutral-700 mb-1">
                    Confirm UPI ID
                  </label>
                  <input
                    id="pm-confirm-upi-id"
                    data-testid="pm-confirm-upi-id"
                    type="text"
                    autoComplete="off"
                    value={confirmUpiId}
                    onChange={(e) => {
                      setConfirmUpiId(e.target.value.trim());
                      setErrorMsg('');
                    }}
                    placeholder="Re-enter UPI ID"
                    className={`w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border text-sm font-mono text-neutral-950 outline-none ${
                      upiMismatch ? 'border-red-400' : 'border-neutral-200 focus:border-amber-500'
                    }`}
                  />
                  {upiMismatch && (
                    <p className="text-[11px] text-red-600 mt-1">
                      UPI IDs do not match.
                    </p>
                  )}
                </div>
              </>
            )}

            {errorMsg && (
              <p className="text-xs text-red-600 font-medium" role="alert" data-testid="pm-form-error">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              data-testid="pm-save-btn"
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
            >
              {kind === 'edit-method'
                ? pmKind === 'bank'
                  ? 'Save Bank Changes'
                  : 'Save UPI Changes'
                : 'Save Payout Method'}
            </button>
          </form>
        ) : kind === 'transfer' ? (
          <form onSubmit={(e) => void handleWalletSubmit(e)} className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-amber-700 uppercase tracking-wide">
                  Step {transferStep} of 3 ·{' '}
                  {transferStep === 1
                    ? 'Verify Recipient'
                    : transferStep === 2
                    ? 'Amount & Note'
                    : 'Confirm & Send'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[1, 2, 3].map((stepNum) => (
                  <div
                    key={stepNum}
                    className={`h-1.5 rounded-full transition-colors ${
                      stepNum <= transferStep ? 'bg-[#FFD600]' : 'bg-neutral-200'
                    }`}
                  />
                ))}
              </div>
            </div>

            {transferStep === 1 ? (
              <div className="space-y-3" data-testid="transfer-step-1">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="transfer-recipient"
                    className="block text-xs font-medium text-neutral-700"
                  >
                    Recipient (@bropay / UPI ID / Mobile)
                  </label>
                  <button
                    type="button"
                    onClick={() => void handleManualVerify()}
                    disabled={checkingRecipient || recipient.trim().length < 3}
                    data-testid="verify-recipient-btn"
                    className="text-[11px] font-bold text-amber-700 hover:underline disabled:opacity-40"
                  >
                    {checkingRecipient ? 'Checking...' : 'Run Security Check'}
                  </button>
                </div>

                <input
                  id="transfer-recipient"
                  type="text"
                  value={recipient}
                  onChange={(e) => {
                    setRecipient(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  placeholder="user@bropay, upi@okicici, or 9876543210"
                />

                {checkingRecipient && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    <span>Verifying recipient on BroPay directory...</span>
                  </div>
                )}

                {!checkingRecipient && verifiedRecipient && (
                  <div
                    data-testid="verified-recipient-badge"
                    className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2"
                  >
                    <AnimatedSuccessTickIcon className="w-5 h-5 shrink-0" />
                    <span className="font-semibold truncate">{recipientCheckMsg}</span>
                  </div>
                )}

                {!checkingRecipient && recipientCheckFailed && recipientCheckMsg && (
                  <div
                    data-testid="failed-recipient-badge"
                    className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2"
                  >
                    <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{recipientCheckMsg}</span>
                  </div>
                )}

                {!checkingRecipient && !verifiedRecipient && !recipientCheckFailed && (
                  <p className="text-[11px] text-neutral-500 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span>Security check confirms the recipient exists on BroPay before transfer.</span>
                  </p>
                )}

                <button
                  type="button"
                  disabled={!verifiedRecipient || checkingRecipient}
                  onClick={() => {
                    if (!verifiedRecipient) return;
                    setErrorMsg('');
                    setTransferAgreementAccepted(false);
                    setTransferStep(2);
                  }}
                  data-testid="transfer-step1-next-btn"
                  className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] font-bold text-sm transition-colors"
                >
                  {verifiedRecipient ? `Continue to Amount (${verifiedRecipient.displayName}) →` : 'Verify Recipient to Continue'}
                </button>
              </div>
            ) : transferStep === 2 ? (
              <div className="space-y-4" data-testid="transfer-step-2">
                {verifiedRecipient && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="font-semibold text-emerald-900 truncate">
                        {verifiedRecipient.displayName} ({verifiedRecipient.handleLabel})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setTransferAgreementAccepted(false);
                        setTransferStep(1);
                      }}
                      className="font-bold text-amber-700 hover:underline shrink-0"
                    >
                      Change
                    </button>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="wallet-amount"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Amount (INR)
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-amber-600">
                      ₹
                    </span>
                    <input
                      id="wallet-amount"
                      type="number"
                      min={1}
                      step="any"
                      value={amountStr}
                      onChange={(e) => {
                        setAmountStr(e.target.value);
                        if (errorMsg) setErrorMsg('');
                      }}
                      className="w-full min-h-[52px] pl-9 pr-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xl font-bold font-mono text-neutral-950 tabular-nums outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-4 gap-2 mt-2.5">
                    {PRESET_AMOUNTS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setAmountStr(String(preset))}
                        className="min-h-[38px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-mono text-neutral-700 tabular-nums transition-colors"
                      >
                        +₹{preset.toLocaleString('en-IN')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="transfer-note"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Note (Optional)
                  </label>
                  <input
                    id="transfer-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Rent split, settlement, invoice..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-red-600" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="grid grid-cols-[auto_1fr] gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setTransferAgreementAccepted(false);
                      setTransferStep(1);
                    }}
                    className="min-h-[48px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-800 font-bold text-xs"
                  >
                    ← Back
                  </button>
                  <button
                    type="button"
                    disabled={!verifiedRecipient || checkingRecipient}
                    onClick={() => {
                      const numericAmount = Number(amountStr);
                      const check = validateTransactionAmount({
                        amount: numericAmount,
                        minAmount: 10,
                        maxAmount: MAX_WITHDRAWAL_INR,
                        availableBalance: walletBalance,
                        requireBalanceCheck: true,
                      });
                      if (!check.valid) {
                        setErrorMsg(check.error ?? 'Invalid transfer amount.');
                        return;
                      }
                      setErrorMsg('');
                      setTransferAgreementAccepted(false);
                      setTransferStep(3);
                    }}
                    data-testid="transfer-step2-next-btn"
                    className="min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] font-bold text-sm transition-colors"
                  >
                    Review Transfer →
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4" data-testid="transfer-step-3">
                <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500">Verified Recipient</span>
                    <span className="font-bold text-neutral-950 truncate">
                      {verifiedRecipient?.displayName} ({verifiedRecipient?.handleLabel})
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500">Transfer Amount</span>
                    <span className="font-mono font-extrabold text-neutral-950 tabular-nums">
                      {formatCurrency(Number(amountStr) || 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-neutral-500">Transfer Fee</span>
                    <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                      ₹0.00 (Free P2P)
                    </span>
                  </div>
                  {note.trim() && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-neutral-500">Note</span>
                      <span className="text-neutral-800 truncate">{note.trim()}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-neutral-200">
                    <span className="font-semibold text-neutral-600">Remaining Balance</span>
                    <span className="font-mono font-bold text-neutral-950 tabular-nums">
                      {formatCurrency(Math.max(0, walletBalance - (Number(amountStr) || 0)))}
                    </span>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer text-xs text-neutral-800">
                  <input
                    type="checkbox"
                    checked={transferAgreementAccepted}
                    onChange={(e) => {
                      setTransferAgreementAccepted(e.target.checked);
                      if (errorMsg) setErrorMsg('');
                    }}
                    data-testid="transfer-agreement-checkbox"
                    className="mt-0.5 w-4 h-4 rounded border-neutral-300 text-amber-600 focus:ring-amber-500 shrink-0 accent-[#FFD600]"
                  />
                  <span className="leading-relaxed">
                    I confirm the recipient{' '}
                    <strong className="font-bold text-neutral-950">
                      {verifiedRecipient?.displayName}
                    </strong>{' '}
                    and amount{' '}
                    <strong className="font-mono font-bold text-neutral-950">
                      {formatCurrency(Number(amountStr) || 0)}
                    </strong>{' '}
                    are accurate. BroPay wallet transfers settle instantly and cannot be reversed.
                  </span>
                </label>

                {errorMsg && (
                  <p className="text-xs text-red-600" role="alert">
                    {errorMsg}
                  </p>
                )}

                <div className="grid grid-cols-[auto_1fr] gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg('');
                      setTransferAgreementAccepted(false);
                      setTransferStep(2);
                    }}
                    className="min-h-[48px] px-4 rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-800 font-bold text-xs"
                  >
                    ← Edit Amount
                  </button>
                  <button
                    type="submit"
                    disabled={!verifiedRecipient || checkingRecipient || !transferAgreementAccepted}
                    data-testid="transfer-confirm-submit-btn"
                    className="min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:bg-neutral-200 disabled:text-neutral-500 text-[#0A0A0A] font-bold text-sm transition-colors"
                  >
                    {verifiedRecipient
                      ? `Confirm & Send ${formatCurrency(Number(amountStr) || 0)}`
                      : 'Verify Recipient to Send'}
                  </button>
                </div>
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={(e) => void handleWalletSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="wallet-amount"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                Amount (INR)
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-amber-600">
                  ₹
                </span>
                <input
                  id="wallet-amount"
                  type="number"
                  min={1}
                  step="any"
                  value={amountStr}
                  onChange={(e) => {
                    setAmountStr(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  className="w-full min-h-[52px] pl-9 pr-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xl font-bold font-mono text-neutral-950 tabular-nums outline-none"
                />
              </div>

              <div className="grid grid-cols-4 gap-2 mt-2.5">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountStr(String(preset))}
                    className="min-h-[38px] rounded-lg bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-mono text-neutral-700 tabular-nums transition-colors"
                  >
                    +₹{preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor="payment-method-select"
                className="block text-xs font-medium text-neutral-700 mb-1.5"
              >
                {kind === 'deposit' ? 'Pay Using' : 'Destination Account'}
              </label>
              <select
                id="payment-method-select"
                value={selectedMethodId}
                onChange={(e) => setSelectedMethodId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-sm text-neutral-950 outline-none"
              >
                {paymentMethods.map((pm) => {
                  const masked = maskPaymentMethodForDisplay(pm);
                  return (
                    <option key={pm.id} value={pm.id}>
                      {masked.title} ({masked.typeBadge}) — {masked.maskedIdentifier}
                    </option>
                  );
                })}
              </select>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-600" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-bold text-sm transition-colors"
            >
              {kind === 'deposit'
                ? 'Proceed to Add Money'
                : 'Open Settlement Window'}
            </button>
          </form>
        )}
        </div>
      </div>
    </div>
  );
};
