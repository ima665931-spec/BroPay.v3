import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWithdrawalAmountPresets,
  checkWithdrawalEligibility,
  computeMultipleOfTenAmount,
  computeTodayWithdrawalUsage,
  hasCustomWithdrawalConstraints,
  maskPaymentMethodForDisplay,
  parsePaymentMethodDetails,
  validateBankMethodInput,
  validateCustomWithdrawalAmount,
  validateUpiMethodInput,
} from './withdrawal';

test('computeMultipleOfTenAmount floors wallet balance to nearest multiple of 10 without artificial 1L cap', () => {
  assert.equal(computeMultipleOfTenAmount(569), 560);
  assert.equal(computeMultipleOfTenAmount(5050), 5050);
  assert.equal(computeMultipleOfTenAmount(109.99), 100);
  assert.equal(computeMultipleOfTenAmount(9), 0);
  assert.equal(computeMultipleOfTenAmount(150000), 150000);
});

test('checkWithdrawalEligibility allows unlimited counts and amounts when no admin limit is configured', () => {
  const res = checkWithdrawalEligibility({
    walletBalance: 250569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
    todayCountUsed: 12,
    todayAmountUsed: 500000,
  });

  assert.equal(res.eligible, true);
  assert.equal(res.withdrawAmount, 250560);
  assert.equal(res.remainingBalance, 9);
  assert.equal(hasCustomWithdrawalConstraints({}), false);
  assert.equal(hasCustomWithdrawalConstraints({ dailyCountLimit: 3 }), true);
  assert.equal(
    hasCustomWithdrawalConstraints({ withdrawalRuleNote: 'Min 24h hold on first payout' }),
    true
  );
});

test('checkWithdrawalEligibility rejects insufficient, frozen, or active pending requests with clear reasons', () => {
  const low = checkWithdrawalEligibility({
    walletBalance: 89,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
  });
  assert.equal(low.eligible, false);
  assert.match(low.reason ?? '', /minimum ₹100/i);

  const frozen = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: true,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
  });
  assert.equal(frozen.eligible, false);
  assert.match(frozen.reason ?? '', /frozen/i);

  const pending = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: true,
  });
  assert.equal(pending.eligible, false);
  assert.match(pending.reason ?? '', /already processing/i);

  const upiBlocked = checkWithdrawalEligibility({
    walletBalance: 296,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'upi',
    hasPendingWithdrawal: false,
  });
  assert.equal(upiBlocked.eligible, false);
  assert.match(upiBlocked.reason ?? '', /upi payouts are currently blocked in settlement window/i);

  const bankAllowed = checkWithdrawalEligibility({
    walletBalance: 296,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
  });
  assert.equal(bankAllowed.eligible, true);
  assert.equal(bankAllowed.withdrawAmount, 290);
  assert.equal(bankAllowed.remainingBalance, 6);

  const cardRejected = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'card',
    hasPendingWithdrawal: false,
  });
  assert.equal(cardRejected.eligible, false);
  assert.match(cardRejected.reason ?? '', /bank accounts are supported/i);
});

test('checkWithdrawalEligibility enforces admin daily count and amount limits', () => {
  const countLimited = checkWithdrawalEligibility({
    walletBalance: 5000,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
    dailyCountLimit: 2,
    todayCountUsed: 2,
    dailyAmountLimit: 50000,
    todayAmountUsed: 12000,
  });
  assert.equal(countLimited.eligible, false);
  assert.match(countLimited.reason ?? '', /count limit/i);

  const amountLimited = checkWithdrawalEligibility({
    walletBalance: 5000,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
    dailyCountLimit: 5,
    todayCountUsed: 1,
    dailyAmountLimit: 10000,
    todayAmountUsed: 9950,
  });
  assert.equal(amountLimited.eligible, false);
  assert.match(amountLimited.reason ?? '', /amount limit/i);

  const cappedPartial = checkWithdrawalEligibility({
    walletBalance: 5000,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
    dailyCountLimit: 5,
    todayCountUsed: 1,
    dailyAmountLimit: 10000,
    todayAmountUsed: 8400,
  });
  assert.equal(cappedPartial.eligible, true);
  assert.equal(cappedPartial.withdrawAmount, 1600);
  assert.equal(cappedPartial.remainingBalance, 3400);
});

test('computeTodayWithdrawalUsage ignores rejected and prior-day withdrawals', () => {
  const usage = computeTodayWithdrawalUsage(
    [
      { userId: 'u1', status: 'accepted', amount: 1200, submittedAt: '30 Nov · 10:15 AM' },
      { userId: 'u1', status: 'rejected', amount: 5000, submittedAt: '30 Nov · 11:00 AM' },
      { userId: 'u1', status: 'pending', amount: 800, submittedAt: '30 Nov · 12:30 PM' },
      { userId: 'u1', status: 'accepted', amount: 3000, submittedAt: '29 Nov · 09:00 AM' },
      { userId: 'u2', status: 'accepted', amount: 2500, submittedAt: '30 Nov · 12:00 PM' },
    ],
    'u1',
    '30 Nov'
  );
  assert.equal(usage.count, 2);
  assert.equal(usage.amountInr, 2000);
});

test('validateCustomWithdrawalAmount validates partial multiples of 10 and bounds', () => {
  const valid = validateCustomWithdrawalAmount({
    requestedAmount: 1500,
    walletBalance: 5069,
    maxEligibleAmount: 5060,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.amount, 1500);
  assert.equal(valid.remainingBalance, 3569);

  const nonMultiple = validateCustomWithdrawalAmount({
    requestedAmount: 1505,
    walletBalance: 5069,
    maxEligibleAmount: 5060,
  });
  assert.equal(nonMultiple.valid, false);
  assert.match(nonMultiple.reason ?? '', /multiple of ₹10/i);

  const belowMin = validateCustomWithdrawalAmount({
    requestedAmount: 80,
    walletBalance: 500,
    maxEligibleAmount: 500,
  });
  assert.equal(belowMin.valid, false);
  assert.match(belowMin.reason ?? '', /minimum/i);

  const exceedsMax = validateCustomWithdrawalAmount({
    requestedAmount: 6000,
    walletBalance: 5069,
    maxEligibleAmount: 5060,
  });
  assert.equal(exceedsMax.valid, false);
  assert.match(exceedsMax.reason ?? '', /maximum/i);
});

test('buildWithdrawalAmountPresets generates unique sorted multiples of 10 within max', () => {
  const presets = buildWithdrawalAmountPresets(2540);
  assert.ok(presets.length >= 2);
  assert.ok(presets.includes(100));
  assert.ok(presets.includes(2540));
  for (const val of presets) {
    assert.equal(val % 10, 0);
    assert.ok(val <= 2540);
  }
  assert.deepEqual(buildWithdrawalAmountPresets(80), []);
});

test('maskPaymentMethodForDisplay hides IFSC, holder name, and reveals only last 4 chars', () => {
  const bankMasked = maskPaymentMethodForDisplay({
    kind: 'bank',
    label: 'Rahul Sharma',
    identifier: '98765432104321 / HDFC0001234',
    provider: 'HDFC Bank',
  });
  assert.equal(bankMasked.title, 'HDFC Bank');
  assert.equal(bankMasked.typeBadge, 'BANK');
  assert.equal(bankMasked.maskedIdentifier, '•••• 4321');
  assert.ok(!bankMasked.maskedIdentifier.includes('HDFC'));
  assert.ok(!bankMasked.maskedIdentifier.includes('9876'));

  const upiMasked = maskPaymentMethodForDisplay({
    kind: 'upi',
    label: 'Rahul Sharma',
    identifier: 'rahul9876@ybl',
    provider: 'PhonePe',
  });
  assert.equal(upiMasked.title, 'PhonePe');
  assert.equal(upiMasked.typeBadge, 'UPI');
  assert.equal(upiMasked.maskedIdentifier, '•••• 9876');
  assert.ok(!upiMasked.maskedIdentifier.includes('@ybl'));
});

test('validateBankMethodInput and validateUpiMethodInput enforce matching confirmation fields', () => {
  const mismatchAcct = validateBankMethodInput({
    holderName: 'Rahul Sharma',
    accountNumber: '123456789012',
    confirmAccountNumber: '123456789019',
    ifscCode: 'HDFC0001234',
    confirmIfscCode: 'HDFC0001234',
    bankName: 'HDFC Bank',
  });
  assert.equal(mismatchAcct.valid, false);
  assert.match(mismatchAcct.error ?? '', /do not match/i);

  const mismatchIfsc = validateBankMethodInput({
    holderName: 'Rahul Sharma',
    accountNumber: '123456789012',
    confirmAccountNumber: '123456789012',
    ifscCode: 'HDFC0001234',
    confirmIfscCode: 'HDFC0009999',
    bankName: 'HDFC Bank',
  });
  assert.equal(mismatchIfsc.valid, false);
  assert.match(mismatchIfsc.error ?? '', /ifsc/i);

  const validBank = validateBankMethodInput({
    holderName: 'Rahul Sharma',
    accountNumber: '123456789012',
    confirmAccountNumber: '123456789012',
    ifscCode: 'hdfc0001234',
    confirmIfscCode: 'HDFC0001234',
    bankName: 'HDFC Bank',
  });
  assert.equal(validBank.valid, true);
  assert.equal(validBank.normalizedPayload?.identifier, '123456789012 / HDFC0001234');

  const parsed = parsePaymentMethodDetails({
    kind: 'bank',
    label: validBank.normalizedPayload!.label,
    identifier: validBank.normalizedPayload!.identifier,
    provider: validBank.normalizedPayload!.provider,
  });
  assert.equal(parsed.accountNumber, '123456789012');
  assert.equal(parsed.ifscCode, 'HDFC0001234');

  const mismatchUpi = validateUpiMethodInput({
    holderName: 'Rahul Sharma',
    upiId: 'rahul@ybl',
    confirmUpiId: 'rahul@okaxis',
    provider: 'PhonePe',
  });
  assert.equal(mismatchUpi.valid, false);

  const validUpi = validateUpiMethodInput({
    holderName: 'Rahul Sharma',
    upiId: 'rahul99@ybl',
    confirmUpiId: 'RAHUL99@YBL',
    provider: 'PhonePe',
  });
  assert.equal(validUpi.valid, true);
  assert.equal(validUpi.normalizedPayload?.identifier, 'rahul99@ybl');
});

