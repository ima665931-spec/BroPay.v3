import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HELD_ORDER_DURATION_MS,
  buildFailedOrderStatusResult,
  clearHeldOrder,
  formatHoldCountdownMmSs,
  getHeldOrderRemainingMs,
  isHeldOrderExpired,
  loadHeldOrder,
  saveHeldOrder,
  type HeldOrderRecord,
} from './orderHold';
import type { LiveOrder } from './orders';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
  (globalThis as unknown as { window?: { localStorage: typeof mockStorage } }).window = {
    localStorage: mockStorage,
  };
}

const SAMPLE_ORDER: LiveOrder = {
  id: 'ord-hold-1',
  orderCode: 'ORD-8821',
  orderType: 'INR',
  planId: 'plan-1',
  planName: 'Global Tech Leaders Index',
  shortName: 'TECH',
  category: 'Equity',
  side: 'BUY',
  amount: 2500,
  platformFeeInr: 0,
  totalPayableInr: 2500,
  roiPct: 5,
  traderHandle: '@desk.north',
  ageSeconds: 4,
};

test('saveHeldOrder, loadHeldOrder, and clearHeldOrder persist per user', () => {
  installMemoryLocalStorage();
  const now = 1_700_000_000_000;
  const record: HeldOrderRecord = {
    userId: 'user-123',
    order: SAMPLE_ORDER,
    step: 'qr-pay',
    selectedUpiId: 'phonepe',
    selectedNetwork: 'TRC20',
    custodyMode: 'vault',
    custodyAddress: '',
    holdExpiresAtMs: now + HELD_ORDER_DURATION_MS,
    createdAtMs: now,
  };

  saveHeldOrder(record);
  const loaded = loadHeldOrder('user-123');
  assert.ok(loaded);
  assert.equal(loaded.order.orderCode, 'ORD-8821');
  assert.equal(loaded.step, 'qr-pay');
  assert.equal(loadHeldOrder('other-user'), null);

  clearHeldOrder('user-123');
  assert.equal(loadHeldOrder('user-123'), null);
});

test('5-minute order hold countdown & expiration helpers behave accurately', () => {
  const base = 1_700_000_000_000;
  const record = { holdExpiresAtMs: base + HELD_ORDER_DURATION_MS };

  assert.equal(HELD_ORDER_DURATION_MS, 300_000);
  assert.equal(isHeldOrderExpired(record, base), false);
  assert.equal(getHeldOrderRemainingMs(record, base), 300_000);
  assert.equal(formatHoldCountdownMmSs(300_000), '05:00');
  assert.equal(formatHoldCountdownMmSs(65_000), '01:05');

  assert.equal(isHeldOrderExpired(record, base + 300_000), true);
  assert.equal(getHeldOrderRemainingMs(record, base + 310_000), 0);
  assert.equal(formatHoldCountdownMmSs(0), '00:00');
});

test('buildFailedOrderStatusResult emits Order Failed details without exposing pool VPA', () => {
  const result = buildFailedOrderStatusResult({
    order: SAMPLE_ORDER,
    upiAppName: 'PhonePe',
    referenceId: 'BP991234',
    timestamp: '06:30 pm',
    reason: 'Cancelled by user on payment screen.',
  });

  assert.equal(result.success, false);
  assert.equal(result.status, 'failed');
  assert.equal(result.title, 'Order Failed');
  assert.equal(result.amount, 2500);
  assert.equal(result.paymentMethod, 'PhonePe UPI');
  assert.match(result.subtitle, /ORD-8821/);
  assert.equal(result.errorReason, 'Cancelled by user on payment screen.');
});
