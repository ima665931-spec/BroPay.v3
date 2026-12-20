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

test('computeMultipleOfTenAmount returns exact wallet balance without artificial ₹10 rounding', () => {
  assert.equal(computeMultipleOfTenAmount(569), 569);
  assert.equal(computeMultipleOfTenAmount(5050), 5050);
  assert.equal(computeMultipleOfTenAmount(109.99), 109.99);
  assert.equal(computeMultipleOfTenAmount(17), 17);
  assert.equal(computeMultipleOfTenAmount(0), 0);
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
  assert.equal(res.withdrawAmount, 250569);
  assert.equal(res.remainingBalance, 0);
  assert.equal(hasCustomWithdrawalConstraints({}), false);
  assert.equal(hasCustomWithdrawalConstraints({ dailyCountLimit: 3 }), true);
  assert.equal(
    hasCustomWithdrawalConstraints({ withdrawalRuleNote: 'Min 24h hold on first payout' }),
    true
  );
});

test('checkWithdrawalEligibility allows Bank and UPI including small welcome rewards and rejects invalid/frozen/pending', () => {
  const low = checkWithdrawalEligibility({
    walletBalance: 0.5,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    hasPendingWithdrawal: false,
  });
  assert.equal(low.eligible, false);
  assert.match(low.reason ?? '', /minimum ₹1/i);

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

  const upiAllowed = checkWithdrawalEligibility({
    walletBalance: 19,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'upi',
    hasPendingWithdrawal: false,
  });
  assert.equal(upiAllowed.eligible, true);
  assert.equal(upiAllowed.withdrawAmount, 19);
  assert.equal(upiAllowed.remainingBalance, 0);

  const bankAllowed = checkWithdrawalEligibility({
    walletBalance: 296,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'bank',
    hasPendingWithdrawal: false,
  });
  assert.equal(bankAllowed.eligible, true);
  assert.equal(bankAllowed.withdrawAmount, 296);
  assert.equal(bankAllowed.remainingBalance, 0);

  const cardRejected = checkWithdrawalEligibility({
    walletBalance: 569,
    accountStatus: 'active',
    walletFrozen: false,
    hasPrimaryMethod: true,
    primaryMethodKind: 'card',
    hasPendingWithdrawal: false,
  });
  assert.equal(cardRejected.eligible, false);
  assert.match(cardRejected.reason ?? '', /bank accounts and upi/i);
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
    todayAmountUsed: 10000,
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

test('validateCustomWithdrawalAmount validates exact INR down to ₹1 and bounds', () => {
  const valid = validateCustomWithdrawalAmount({
    requestedAmount: 17,
    walletBalance: 17,
    maxEligibleAmount: 17,
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.amount, 17);
  assert.equal(valid.remainingBalance, 0);

  const oddAmount = validateCustomWithdrawalAmount({
    requestedAmount: 1505,
    walletBalance: 5069,
    maxEligibleAmount: 5069,
  });
  assert.equal(oddAmount.valid, true);
  assert.equal(oddAmount.amount, 1505);

  const belowMin = validateCustomWithdrawalAmount({
    requestedAmount: 0.5,
    walletBalance: 500,
    maxEligibleAmount: 500,
  });
  assert.equal(belowMin.valid, false);
  assert.match(belowMin.reason ?? '', /minimum/i);

  const exceedsMax = validateCustomWithdrawalAmount({
    requestedAmount: 6000,
    walletBalance: 5069,
    maxEligibleAmount: 5069,
  });
  assert.equal(exceedsMax.valid, false);
  assert.match(exceedsMax.reason ?? '', /maximum/i);
});

test('buildWithdrawalAmountPresets generates unique sorted amounts within max including full balance', () => {
  const presets = buildWithdrawalAmountPresets(2540);
  assert.ok(presets.length >= 2);
  assert.ok(presets.includes(2540));
  for (const val of presets) {
    assert.ok(val >= 1 && val <= 2540);
  }
  assert.deepEqual(buildWithdrawalAmountPresets(0.5), []);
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

