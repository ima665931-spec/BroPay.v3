export const MIN_WITHDRAWAL_INR = 1;
export const MAX_WITHDRAWAL_INR = 10000000;
export const DEFAULT_DAILY_WITHDRAWAL_COUNT_LIMIT = 0;
export const DEFAULT_DAILY_WITHDRAWAL_AMOUNT_LIMIT = 0;

export interface WithdrawalEligibilityInput {
  walletBalance: number;
  accountStatus: 'active' | 'blocked' | 'banned';
  walletFrozen: boolean;
  hasPrimaryMethod: boolean;
  primaryMethodKind?: 'upi' | 'bank' | 'card';
  hasPendingWithdrawal: boolean;
  dailyCountLimit?: number;
  todayCountUsed?: number;
  dailyAmountLimit?: number;
  todayAmountUsed?: number;
}

export interface WithdrawalEligibilityResult {
  eligible: boolean;
  withdrawAmount: number;
  remainingBalance: number;
  reason?: string;
}

export function hasCustomWithdrawalConstraints(params: {
  dailyCountLimit?: number;
  dailyAmountLimit?: number;
  withdrawalRuleNote?: string;
}): boolean {
  const hasCount =
    typeof params.dailyCountLimit === 'number' &&
    Number.isFinite(params.dailyCountLimit) &&
    params.dailyCountLimit > 0;
  const hasAmount =
    typeof params.dailyAmountLimit === 'number' &&
    Number.isFinite(params.dailyAmountLimit) &&
    params.dailyAmountLimit > 0;
  const hasNote =
    typeof params.withdrawalRuleNote === 'string' &&
    params.withdrawalRuleNote.trim().length > 0;
  return hasCount || hasAmount || hasNote;
}

/**
 * Computes the maximum withdrawable amount with zero artificial multiple-of-10 lock
 * so users can withdraw their exact full balance (including ₹16–₹21 welcome rewards).
 */
export function computeMultipleOfTenAmount(
  walletBalance: number,
  maxSingleInr: number = MAX_WITHDRAWAL_INR
): number {
  if (!Number.isFinite(walletBalance) || walletBalance <= 0) return 0;
  const safeCap = Math.max(0, Math.min(MAX_WITHDRAWAL_INR, maxSingleInr));
  const exact = Math.floor(walletBalance * 100) / 100;
  return Math.min(safeCap, Math.max(0, exact));
}

export function computeTodayWithdrawalUsage(
  withdrawals: Array<{
    userId: string;
    status: 'pending' | 'accepted' | 'rejected';
    amount: number;
    submittedAt?: string;
  }>,
  userId: string,
  todayDateLabel: string
): { count: number; amountInr: number } {
  const normalizedToday = todayDateLabel.trim().toLowerCase();
  let count = 0;
  let amountInr = 0;

  for (const w of withdrawals) {
    if (w.userId !== userId) continue;
    if (w.status === 'rejected') continue;
    const submitted = (w.submittedAt ?? '').toLowerCase();
    const isToday =
      submitted.startsWith(normalizedToday) || submitted.includes('today');
    if (!isToday) continue;
    count += 1;
    amountInr = Math.round((amountInr + Number(w.amount || 0)) * 100) / 100;
  }

  return { count, amountInr };
}

export function checkWithdrawalEligibility(
  input: WithdrawalEligibilityInput
): WithdrawalEligibilityResult {
  const hasCountLimit =
    typeof input.dailyCountLimit === 'number' &&
    Number.isFinite(input.dailyCountLimit) &&
    input.dailyCountLimit > 0;
  const countLimit = hasCountLimit ? Math.floor(input.dailyCountLimit as number) : Infinity;
  const countUsed = Math.max(0, Math.floor(input.todayCountUsed ?? 0));

  const hasAmountLimit =
    typeof input.dailyAmountLimit === 'number' &&
    Number.isFinite(input.dailyAmountLimit) &&
    input.dailyAmountLimit > 0;
  const amountLimit = hasAmountLimit ? (input.dailyAmountLimit as number) : Infinity;
  const amountUsed = Math.max(0, input.todayAmountUsed ?? 0);
  const remainingDailyAllowance = hasAmountLimit
    ? Math.max(0, amountLimit - amountUsed)
    : MAX_WITHDRAWAL_INR;

  const withdrawAmount = computeMultipleOfTenAmount(
    input.walletBalance,
    Math.min(MAX_WITHDRAWAL_INR, remainingDailyAllowance)
  );
  const remainingBalance =
    Math.round(Math.max(0, input.walletBalance - withdrawAmount) * 100) / 100;

  if (input.accountStatus !== 'active' || input.walletFrozen) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason:
        'Wallet is currently frozen or restricted. Automated Settlement Window payouts are temporarily paused.',
    };
  }

  if (!input.hasPrimaryMethod) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: 'Add a Bank Account or UPI ID first to withdraw instantly.',
    };
  }

  if (input.primaryMethodKind && input.primaryMethodKind !== 'bank' && input.primaryMethodKind !== 'upi') {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason:
        'Only Bank Accounts and UPI IDs are supported in Settlement Window right now.',
    };
  }

  if (input.hasPendingWithdrawal) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason:
        'A Settlement Window payout is already processing on one of your payout methods.',
    };
  }

  if (hasCountLimit && countUsed >= countLimit) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Daily Settlement Window count limit reached (${countUsed}/${countLimit} payouts today). Try again tomorrow.`,
    };
  }

  if (hasAmountLimit && remainingDailyAllowance < MIN_WITHDRAWAL_INR) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Daily Settlement Window amount limit reached (₹${amountUsed.toLocaleString('en-IN')} / ₹${amountLimit.toLocaleString('en-IN')} used today).`,
    };
  }

  if (withdrawAmount < MIN_WITHDRAWAL_INR) {
    return {
      eligible: false,
      withdrawAmount: 0,
      remainingBalance: input.walletBalance,
      reason: `Not eligible: minimum ₹${MIN_WITHDRAWAL_INR} required in wallet balance to withdraw.`,
    };
  }

  return {
    eligible: true,
    withdrawAmount,
    remainingBalance,
  };
}

export interface CustomWithdrawalValidationResult {
  valid: boolean;
  amount: number;
  remainingBalance: number;
  reason?: string;
}

/**
 * Validates a user-chosen withdrawal amount down to ₹1 with exact balance support.
 */
export function validateCustomWithdrawalAmount(params: {
  requestedAmount: number;
  walletBalance: number;
  maxEligibleAmount: number;
}): CustomWithdrawalValidationResult {
  const { requestedAmount, walletBalance, maxEligibleAmount } = params;
  const safeBalance =
    Number.isFinite(walletBalance) && walletBalance > 0 ? walletBalance : 0;
  const maxAllowed = Math.max(0, Math.floor(maxEligibleAmount * 100) / 100);

  if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
    return {
      valid: false,
      amount: 0,
      remainingBalance: safeBalance,
      reason: 'Enter a valid Settlement Window amount.',
    };
  }

  const normalized = Math.round(requestedAmount * 100) / 100;

  if (normalized < MIN_WITHDRAWAL_INR) {
    return {
      valid: false,
      amount: 0,
      remainingBalance: safeBalance,
      reason: `Minimum Settlement Window amount is ₹${MIN_WITHDRAWAL_INR}.`,
    };
  }

  if (normalized > maxAllowed) {
    return {
      valid: false,
      amount: 0,
      remainingBalance: safeBalance,
      reason:
        maxAllowed < MIN_WITHDRAWAL_INR
          ? `Current eligible Settlement Window limit is ₹${maxAllowed}.`
          : `Maximum Settlement Window payout right now is ₹${maxAllowed.toLocaleString('en-IN')}.`,
    };
  }

  return {
    valid: true,
    amount: normalized,
    remainingBalance:
      Math.round(Math.max(0, safeBalance - normalized) * 100) / 100,
  };
}

export function buildWithdrawalAmountPresets(maxEligibleAmount: number): number[] {
  const maxExact = Math.max(0, Math.floor(maxEligibleAmount * 100) / 100);
  if (maxExact < MIN_WITHDRAWAL_INR) return [];

  const candidates = [
    Math.floor(maxExact * 0.25),
    Math.floor(maxExact * 0.5),
    100,
    500,
    1000,
    2500,
    5000,
    maxExact,
  ];

  const unique = new Set<number>();
  for (const val of candidates) {
    if (val >= MIN_WITHDRAWAL_INR && val <= maxExact) {
      unique.add(val);
    }
  }
  const sorted = Array.from(unique).sort((a, b) => a - b);
  if (sorted.length <= 5) return sorted;
  return [...sorted.slice(0, 4), maxExact];
}

export interface ParsedPaymentMethodDetails {
  kind: 'upi' | 'bank';
  holderName: string;
  bankOrProvider: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
}

export function parsePaymentMethodDetails(pm: {
  kind: 'upi' | 'bank' | 'card';
  label: string;
  identifier: string;
  provider: string;
}): ParsedPaymentMethodDetails {
  const holderName = (pm.label ?? '').trim();
  const bankOrProvider = (pm.provider ?? '').trim();
  const rawIdentifier = (pm.identifier ?? '').trim();

  if (pm.kind === 'bank') {
    const parts = rawIdentifier.split(/[\/·|,]+/).map((p) => p.trim()).filter(Boolean);
    let accountNumber = '';
    let ifscCode = '';

    for (const part of parts) {
      const upper = part.toUpperCase().replace(/\s+/g, '');
      if (/^[A-Z]{4}0[A-Z0-9]{6}$/.test(upper)) {
        ifscCode = upper;
      } else {
        const digits = part.replace(/\D/g, '');
        if (digits.length >= 4 && !accountNumber) {
          accountNumber = digits;
        }
      }
    }

    if (!accountNumber && !ifscCode && parts.length > 0) {
      const onlyDigits = rawIdentifier.replace(/\D/g, '');
      accountNumber = onlyDigits || rawIdentifier;
    }

    return {
      kind: 'bank',
      holderName,
      bankOrProvider,
      accountNumber,
      ifscCode,
      upiId: '',
    };
  }

  return {
    kind: 'upi',
    holderName,
    bankOrProvider,
    accountNumber: '',
    ifscCode: '',
    upiId: rawIdentifier,
  };
}

export interface MaskedPaymentMethodDisplay {
  title: string;
  typeBadge: 'BANK' | 'UPI';
  maskedIdentifier: string;
}

/**
 * Protects sensitive payout details on user-facing cards:
 * - Never shows IFSC code, holder name, full account number, or full UPI handle.
 * - Reveals only the last 4 digits/characters (e.g., "•••• 4321").
 */
export function maskPaymentMethodForDisplay(pm: {
  kind: 'upi' | 'bank' | 'card';
  label: string;
  identifier: string;
  provider: string;
}): MaskedPaymentMethodDisplay {
  const parsed = parsePaymentMethodDetails(pm);
  if (pm.kind === 'bank') {
    const digits = parsed.accountNumber.replace(/\D/g, '');
    const tailSource = digits || (pm.identifier ?? '').replace(/[^a-zA-Z0-9]/g, '');
    const last4 = tailSource.slice(-4).padStart(4, '•');
    return {
      title: parsed.bankOrProvider || 'Bank Account',
      typeBadge: 'BANK',
      maskedIdentifier: `•••• ${last4}`,
    };
  }

  const upiRaw = (parsed.upiId || pm.identifier || '').trim();
  const handleOnly = upiRaw.includes('@') ? upiRaw.split('@')[0] : upiRaw;
  const cleanHandle = handleOnly.replace(/[^a-zA-Z0-9]/g, '');
  const last4 = cleanHandle.slice(-4).padStart(4, '•');
  return {
    title: parsed.bankOrProvider || 'UPI Account',
    typeBadge: 'UPI',
    maskedIdentifier: `•••• ${last4}`,
  };
}

export interface MethodValidationResult {
  valid: boolean;
  error?: string;
  normalizedPayload?: {
    kind: 'upi' | 'bank';
    label: string;
    identifier: string;
    provider: string;
  };
}

export function validateBankMethodInput(input: {
  holderName: string;
  accountNumber: string;
  confirmAccountNumber: string;
  ifscCode: string;
  confirmIfscCode: string;
  bankName: string;
}): MethodValidationResult {
  const holderName = input.holderName.trim();
  const accountNumber = input.accountNumber.replace(/\s+/g, '');
  const confirmAccountNumber = input.confirmAccountNumber.replace(/\s+/g, '');
  const ifscCode = input.ifscCode.trim().toUpperCase().replace(/\s+/g, '');
  const confirmIfscCode = input.confirmIfscCode.trim().toUpperCase().replace(/\s+/g, '');
  const bankName = input.bankName.trim();

  if (holderName.length < 2) {
    return { valid: false, error: 'Enter the Account Holder Name (min 2 characters).' };
  }
  if (!/^\d{9,18}$/.test(accountNumber)) {
    return { valid: false, error: 'Enter a valid Bank Account Number (9 to 18 digits).' };
  }
  if (accountNumber !== confirmAccountNumber) {
    return { valid: false, error: 'Account Number and Confirm Account Number do not match.' };
  }
  if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifscCode)) {
    return { valid: false, error: 'Enter a valid 11-character IFSC Code (e.g. HDFC0001234).' };
  }
  if (ifscCode !== confirmIfscCode) {
    return { valid: false, error: 'IFSC Code and Confirm IFSC Code do not match.' };
  }
  if (bankName.length < 2) {
    return { valid: false, error: 'Enter the Bank Name (e.g. HDFC Bank, SBI).' };
  }

  return {
    valid: true,
    normalizedPayload: {
      kind: 'bank',
      label: holderName.slice(0, 80),
      identifier: `${accountNumber} / ${ifscCode}`.slice(0, 120),
      provider: bankName.slice(0, 80),
    },
  };
}

export function validateUpiMethodInput(input: {
  holderName: string;
  upiId: string;
  confirmUpiId: string;
  provider: string;
}): MethodValidationResult {
  const holderName = input.holderName.trim();
  const upiId = input.upiId.trim().toLowerCase();
  const confirmUpiId = input.confirmUpiId.trim().toLowerCase();
  const provider = input.provider.trim();

  if (holderName.length < 2) {
    return { valid: false, error: 'Enter the Account Holder Name (min 2 characters).' };
  }
  if (!/^[a-z0-9._-]{2,}@[a-z]{2,}$/i.test(upiId)) {
    return { valid: false, error: 'Enter a valid UPI ID (e.g. name@ybl, user@okicici).' };
  }
  if (upiId !== confirmUpiId) {
    return { valid: false, error: 'UPI ID and Confirm UPI ID do not match.' };
  }
  if (provider.length < 2) {
    return { valid: false, error: 'Select or enter the UPI App / Bank name.' };
  }

  return {
    valid: true,
    normalizedPayload: {
      kind: 'upi',
      label: holderName.slice(0, 80),
      identifier: upiId.slice(0, 120),
      provider: provider.slice(0, 80),
    },
  };
}


