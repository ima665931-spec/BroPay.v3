import assert from 'node:assert/strict';
import test from 'node:test';
import { INVESTMENT_PLANS } from '../data/catalog';
import {
  MAX_VISIBLE_ORDER_COUNT,
  ORDER_COMMISSION_PCT,
  ORDER_QR_VALIDITY_SECONDS,
  ORDER_WINDOW_SIZE,
  PLATFORM_FEE_PCT,
  USDT_DISCOUNT_INR,
  USDT_MARKET_PRICE_INR,
  USDT_NETWORK_OPTIONS,
  USDT_ORDER_COMMISSION_PCT,
  calculateInternalUsdtSwapQuote,
  calculateOrderFeeBreakdown,
  calculatePrincipalPlusRewardCredit,
  calculateQrExpiryRemaining,
  calculateUsdtBuyQuote,
  calculateUsdtOrderCashBonus,
  calculateUsdtSellQuote,
  computeLiveOrderStats,
  computePointSystemDiscount,
  createInitialLiveOrders,
  filterLiveOrders,
  formatMmSs,
  isDuplicateUtr,
  sanitizeOrderFeedConfig,
  tickLiveOrderFeed,
  validateUsdtTransfer,
} from './orders';

test('calculateOrderFeeBreakdown charges 0% fee and computes 3.7% user commission', () => {
  assert.equal(PLATFORM_FEE_PCT, 0);
  assert.equal(ORDER_COMMISSION_PCT, 3.7);

  const quote = calculateOrderFeeBreakdown(1000);
  assert.equal(quote.baseAmountInr, 1000);
  assert.equal(quote.platformFeePct, 0);
  assert.equal(quote.platformFeeInr, 0);
  assert.equal(quote.commissionPct, 3.7);
  assert.equal(quote.commissionInr, 37);
  assert.equal(quote.pointDiscountInr, 0);
  assert.equal(quote.totalPayableInr, 1000);

  const oddQuote = calculateOrderFeeBreakdown(795);
  assert.equal(oddQuote.commissionInr, 29.42);
  assert.equal(oddQuote.totalPayableInr, 795);
});

test('Point System reduces paying amount by ₹0.01–₹0.10 when enabled (e.g. 795 -> 794.90–794.99)', () => {
  assert.equal(computePointSystemDiscount(795, 'ORD-7950', false), 0);

  const discount = computePointSystemDiscount(795, 'ORD-7950', true);
  assert.ok(discount >= 0.01 && discount <= 0.1, `Expected 0.01..0.10, got ${discount}`);

  const breakdown = calculateOrderFeeBreakdown(795, {
    pointDiscountEnabled: true,
    seedKey: 'ORD-7950',
  });
  assert.equal(breakdown.platformFeeInr, 0);
  assert.equal(breakdown.commissionInr, 29.42);
  assert.ok(
    breakdown.totalPayableInr >= 794.9 && breakdown.totalPayableInr <= 794.99,
    `Expected 794.90..794.99, got ${breakdown.totalPayableInr}`
  );
});

test('calculateUsdtBuyQuote prices USDT ₹3 below market with 1.7% commission and ₹5 per ₹500 cash bonus', () => {
  assert.equal(USDT_MARKET_PRICE_INR, 87);
  assert.equal(USDT_DISCOUNT_INR, 3);
  assert.equal(USDT_ORDER_COMMISSION_PCT, 1.7);

  assert.equal(calculateUsdtOrderCashBonus(499), 0);
  assert.equal(calculateUsdtOrderCashBonus(500), 5);
  assert.equal(calculateUsdtOrderCashBonus(1000), 10);
  assert.equal(calculateUsdtOrderCashBonus(4200), 40);

  const quote = calculateUsdtBuyQuote({ usdtQty: 50 });
  assert.equal(quote.marketRateInr, 87);
  assert.equal(quote.discountedBuyRateInr, 84);
  assert.equal(quote.subtotalInr, 4200);
  assert.equal(quote.savingsInr, 150);
  assert.equal(quote.platformFeeInr, 0);
  assert.equal(quote.commissionPct, 1.7);
  assert.equal(quote.commissionInr, 71.4);
  assert.equal(quote.cashBonusInr, 40);
  assert.equal(quote.totalPayableInr, 4200);

  const sellQuote = calculateUsdtSellQuote({ usdtQty: 50 });
  assert.equal(sellQuote.sellRateInr, 87);
  assert.equal(sellQuote.netReceiveInr, 4350);

  const pointQuote = calculateUsdtBuyQuote({
    usdtQty: 50,
    pointDiscountEnabled: true,
    seedKey: 'ORD-4200',
  });
  assert.ok(pointQuote.pointDiscountInr >= 0.01 && pointQuote.pointDiscountInr <= 0.1);
  assert.equal(
    pointQuote.totalPayableInr,
    Math.round((4200 - pointQuote.pointDiscountInr) * 100) / 100
  );
});

test('createInitialLiveOrders generates natural non-multiple-of-10 INR amounts with 0% fee', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS);
  assert.equal(initial.length, ORDER_WINDOW_SIZE);

  const uniqueIds = new Set(initial.map((o) => o.id));
  assert.equal(uniqueIds.size, ORDER_WINDOW_SIZE);

  const stats = computeLiveOrderStats(initial);
  assert.ok(stats.inrCount > 0, 'Expected INR orders in initial feed');
  assert.equal(stats.usdtCount, 0, 'Expected zero USDT orders by default after USDT removal');
  assert.equal(stats.inrCount, ORDER_WINDOW_SIZE);

  const inrOrders = initial.filter((o) => o.orderType === 'INR');
  assert.ok(
    inrOrders.some((o) => o.amount % 10 !== 0),
    'Expected INR order amounts not forced to multiples of 10'
  );

  for (const order of initial) {
    assert.equal(order.platformFeeInr, 0);
    assert.equal(order.totalPayableInr, order.amount);
    if (order.orderType === 'USDT') {
      assert.equal(order.side, 'BUY');
      assert.equal(
        order.usdtBuyRateInr,
        (order.usdtMarketRateInr ?? USDT_MARKET_PRICE_INR) - USDT_DISCOUNT_INR
      );
      assert.ok((order.usdtQty ?? 0) > 0);
    }
  }
});

test('tickLiveOrderFeed applies Point System discount across surviving and newly added orders', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS, 10);
  const tick1 = tickLiveOrderFeed({
    currentOrders: initial,
    plans: INVESTMENT_PLANS,
    nextSeq: 11,
    targetCount: 10,
    seedFloat: 0.72,
    config: {
      visibleOrderCount: 10,
      minOrderAmountInr: 500,
      maxOrderAmountInr: 125000,
      pointDiscountEnabled: true,
    },
  });

  assert.equal(tick1.orders.length, 10);
  assert.ok(tick1.vanishedIds.length >= 2 && tick1.vanishedIds.length <= 3);
  assert.equal(tick1.addedOrders.length, tick1.vanishedIds.length);

  for (const ord of tick1.orders) {
    assert.equal(ord.platformFeeInr, 0);
    assert.ok((ord.pointDiscountInr ?? 0) >= 0.01 && (ord.pointDiscountInr ?? 0) <= 0.1);
    assert.equal(
      ord.totalPayableInr,
      Math.round((ord.amount - (ord.pointDiscountInr ?? 0)) * 100) / 100
    );
  }
});

test('filterLiveOrders filters by both side and orderType (INR / USDT)', () => {
  const initial = createInitialLiveOrders(INVESTMENT_PLANS, 10);
  const stats = computeLiveOrderStats(initial);

  const inrOnly = filterLiveOrders(initial, 'ALL', 'INR');
  assert.equal(inrOnly.length, stats.inrCount);
  assert.ok(inrOnly.every((o) => o.orderType === 'INR'));

  const usdtOnly = filterLiveOrders(initial, 'ALL', 'USDT');
  assert.equal(usdtOnly.length, stats.usdtCount);
  assert.ok(usdtOnly.every((o) => o.orderType === 'USDT' && o.side === 'BUY'));

  const buys = filterLiveOrders(initial, 'BUY', 'ALL');
  assert.equal(buys.length, stats.buyCount);
  assert.ok(buys.every((o) => o.side === 'BUY'));
});

test('createInitialLiveOrders and tickLiveOrderFeed obey admin count and amount range config', () => {
  const customCfg = {
    visibleOrderCount: 6,
    minOrderAmountInr: 2000,
    maxOrderAmountInr: 5000,
    pointDiscountEnabled: false,
  };
  const initial = createInitialLiveOrders(
    INVESTMENT_PLANS,
    customCfg.visibleOrderCount,
    customCfg
  );
  assert.equal(initial.length, 6);
  for (const ord of initial) {
    assert.ok(
      ord.amount >= customCfg.minOrderAmountInr && ord.amount <= customCfg.maxOrderAmountInr,
      `Order amount ${ord.amount} out of configured range`
    );
  }

  const ticked = tickLiveOrderFeed({
    currentOrders: initial,
    plans: INVESTMENT_PLANS,
    nextSeq: 20,
    targetCount: customCfg.visibleOrderCount,
    config: customCfg,
  });
  assert.equal(ticked.orders.length, 6);
  for (const ord of ticked.orders) {
    assert.ok(
      ord.amount >= customCfg.minOrderAmountInr && ord.amount <= customCfg.maxOrderAmountInr,
      `Ticked order amount ${ord.amount} out of configured range`
    );
  }
});

test('createInitialLiveOrders and tickLiveOrderFeed respect forceOrderType INR and USDT', () => {
  const inrOnly = createInitialLiveOrders(
    INVESTMENT_PLANS,
    10,
    { visibleOrderCount: 10, minOrderAmountInr: 500, maxOrderAmountInr: 125000 },
    'INR'
  );
  assert.equal(inrOnly.length, 10);
  assert.ok(inrOnly.every((o) => o.orderType === 'INR'));

  const usdtOnly = createInitialLiveOrders(
    INVESTMENT_PLANS,
    6,
    {
      visibleOrderCount: 6,
      minOrderAmountInr: 500,
      maxOrderAmountInr: 125000,
      usdtOrdersEnabled: true,
    },
    'USDT'
  );
  assert.equal(usdtOnly.length, 6);
  assert.ok(usdtOnly.every((o) => o.orderType === 'USDT'));

  const tickedInr = tickLiveOrderFeed({
    currentOrders: inrOnly,
    plans: INVESTMENT_PLANS,
    nextSeq: 25,
    targetCount: 10,
    forceOrderType: 'INR',
  });
  assert.equal(tickedInr.orders.length, 10);
  assert.ok(tickedInr.orders.every((o) => o.orderType === 'INR'));
});

test('sanitizeOrderFeedConfig enforces daily USDT pricing bounds and prevents buy > sell arbitrage', () => {
  const clean = sanitizeOrderFeedConfig({
    visibleOrderCount: 12,
    minOrderAmountInr: 1000,
    maxOrderAmountInr: 50000,
    pointDiscountEnabled: true,
    usdtMarketRateInr: 90,
    usdtBuyRateInr: 92, // higher than sell/market -> must clamp down
    usdtSellRateInr: 89,
  });
  assert.equal(clean.usdtMarketRateInr, 90);
  assert.equal(clean.usdtSellRateInr, 89);
  assert.equal(clean.usdtBuyRateInr, 89);
});

test('calculateInternalUsdtSwapQuote prevents INR->USDT->INR infinite arbitrage loop', () => {
  const internalSwap = calculateInternalUsdtSwapQuote({
    usdtQty: 50,
    marketRateInr: 88,
    sellRateInr: 89,
  });
  assert.equal(internalSwap.swapRateInr, 89);
  assert.equal(internalSwap.totalPayableInr, 4450);
  assert.equal(internalSwap.commissionInr, 0);
  assert.equal(internalSwap.cashBonusInr, 0);

  const immediateSell = calculateUsdtSellQuote({
    usdtQty: 50,
    sellRateInr: 89,
  });
  assert.ok(
    immediateSell.netReceiveInr <= internalSwap.totalPayableInr,
    'Selling internally-swapped USDT back to INR must never yield arbitrage profit'
  );

  // Fractional dust rounding guard across decimal rates
  for (const qty of [0.01, 0.03, 1.37, 17.89]) {
    const swap = calculateInternalUsdtSwapQuote({
      usdtQty: qty,
      marketRateInr: 87.66,
      sellRateInr: 87.66,
    });
    const sell = calculateUsdtSellQuote({
      usdtQty: qty,
      sellRateInr: 87.66,
    });
    assert.ok(
      sell.netReceiveInr <= swap.totalPayableInr,
      `Fractional dust arbitrage detected for qty=${qty}: sell=${sell.netReceiveInr} > swap=${swap.totalPayableInr}`
    );
  }
});

test('calculatePrincipalPlusRewardCredit credits full INR order principal + rewards to withdrawable wallet', () => {
  const inrCredit = calculatePrincipalPlusRewardCredit({
    orderType: 'INR',
    orderAmountInr: 1560,
    tradingRewardInr: 57.72,
    firstBuyBonusInr: 30,
  });
  assert.equal(inrCredit.principalCreditInr, 1560);
  assert.equal(inrCredit.rewardCreditInr, 87.72);
  assert.equal(inrCredit.totalWalletCreditInr, 1647.72);

  const usdtCredit = calculatePrincipalPlusRewardCredit({
    orderType: 'USDT',
    orderAmountInr: 4200,
    tradingRewardInr: 237.4,
    firstBuyBonusInr: 0,
  });
  assert.equal(usdtCredit.principalCreditInr, 0);
  assert.equal(usdtCredit.totalWalletCreditInr, 237.4);
});

test('5-minute QR expiry timer, duplicate UTR guard, and USDT network options work as specified', () => {
  assert.equal(ORDER_QR_VALIDITY_SECONDS, 300);
  assert.equal(formatMmSs(300), '05:00');
  assert.equal(formatMmSs(65), '01:05');
  assert.equal(formatMmSs(0), '00:00');

  assert.equal(calculateQrExpiryRemaining(1000 + 300_000, 1000), 300);
  assert.equal(calculateQrExpiryRemaining(1000 + 125_000, 1000), 125);
  assert.equal(calculateQrExpiryRemaining(1000, 2000), 0);

  assert.equal(USDT_NETWORK_OPTIONS.length, 3);
  assert.ok(USDT_NETWORK_OPTIONS.some((n) => n.id === 'TRC20'));

  const existing = [{ utr: '412345678901', status: 'pending' }, { utr: '512345678902', status: 'rejected' }];
  assert.equal(isDuplicateUtr('412345678901', existing), true);
  assert.equal(isDuplicateUtr('512345678902', existing), false);
  assert.equal(isDuplicateUtr('912345678909', existing), false);
});

test('sanitizeOrderFeedConfig & tickLiveOrderFeed manage USDT order types, networks, and live rate updates', () => {
  const customCfg = sanitizeOrderFeedConfig({
    visibleOrderCount: 6,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
    usdtMarketRateInr: 89.25,
    usdtBuyRateInr: 85.45,
    usdtSellRateInr: 88.75,
    usdtOrdersEnabled: true,
    usdtEnabledNetworks: ['TRC20', 'ERC20'],
  });
  assert.equal(customCfg.usdtMarketRateInr, 89.25);
  assert.equal(customCfg.usdtBuyRateInr, 85.45);
  assert.equal(customCfg.usdtSellRateInr, 88.75);
  assert.equal(customCfg.usdtOrdersEnabled, true);
  assert.deepEqual(customCfg.usdtEnabledNetworks, ['TRC20', 'ERC20']);

  const initialUsdt = createInitialLiveOrders(INVESTMENT_PLANS, 6, customCfg, 'USDT');
  assert.equal(initialUsdt.length, 6);
  for (const ord of initialUsdt) {
    assert.equal(ord.usdtBuyRateInr, 85.45);
    assert.equal(ord.usdtMarketRateInr, 89.25);
    assert.ok(ord.network === 'TRC20' || ord.network === 'ERC20');
  }

  // Updating daily USDT buy rate immediately replaces stale-priced orders on tick
  const updatedCfg = sanitizeOrderFeedConfig({
    ...customCfg,
    usdtBuyRateInr: 86.1,
    usdtEnabledNetworks: ['BEP20'],
  });
  const afterRateChange = tickLiveOrderFeed({
    currentOrders: initialUsdt,
    plans: INVESTMENT_PLANS,
    nextSeq: 50,
    targetCount: 6,
    config: updatedCfg,
    forceOrderType: 'USDT',
  });
  assert.equal(afterRateChange.orders.length, 6);
  assert.ok(afterRateChange.orders.every((o) => o.usdtBuyRateInr === 86.1 && o.network === 'BEP20'));

  // Pausing USDT order type removes USDT cards immediately
  const pausedCfg = sanitizeOrderFeedConfig({ ...updatedCfg, usdtOrdersEnabled: false });
  assert.equal(createInitialLiveOrders(INVESTMENT_PLANS, 6, pausedCfg, 'USDT').length, 0);
  const afterPause = tickLiveOrderFeed({
    currentOrders: afterRateChange.orders,
    plans: INVESTMENT_PLANS,
    nextSeq: 80,
    targetCount: 6,
    config: pausedCfg,
    forceOrderType: 'USDT',
  });
  assert.equal(afterPause.orders.length, 0);
});

test('tickLiveOrderFeed dynamically fluctuates order count between minVisibleOrderCount and maxVisibleOrderCount', () => {
  const rangeCfg = sanitizeOrderFeedConfig({
    minVisibleOrderCount: 10,
    maxVisibleOrderCount: 15,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
  });
  assert.equal(rangeCfg.minVisibleOrderCount, 10);
  assert.equal(rangeCfg.maxVisibleOrderCount, 15);

  let feed = createInitialLiveOrders(INVESTMENT_PLANS, rangeCfg.visibleOrderCount, rangeCfg, 'INR');
  let seq = 30;
  const observedCounts = new Set<number>();

  for (let i = 0; i < 12; i++) {
    const res = tickLiveOrderFeed({
      currentOrders: feed,
      plans: INVESTMENT_PLANS,
      nextSeq: seq,
      seedFloat: (i * 0.19) % 1,
      config: rangeCfg,
      forceOrderType: 'INR',
    });
    assert.ok(
      res.orders.length >= 10 && res.orders.length <= 15,
      `Expected count within 10..15, got ${res.orders.length}`
    );
    observedCounts.add(res.orders.length);
    feed = res.orders;
    seq = res.nextSeq;
  }

  assert.ok(observedCounts.size >= 2, 'Expected dynamic order counts to fluctuate across ticks');
});

test('minUsdtOrderQty and maxUsdtOrderQty constrain live USDT feed and validateUsdtTransfer validates addresses & balance', () => {
  const cfg = sanitizeOrderFeedConfig({
    minUsdtOrderQty: 25,
    maxUsdtOrderQty: 75,
    usdtOrdersEnabled: true,
  });
  assert.equal(cfg.minUsdtOrderQty, 25);
  assert.equal(cfg.maxUsdtOrderQty, 75);

  const usdtOrders = createInitialLiveOrders(
    INVESTMENT_PLANS,
    cfg.visibleOrderCount,
    cfg,
    'USDT'
  );
  assert.equal(usdtOrders.length, cfg.visibleOrderCount);
  assert.ok(usdtOrders.every((o) => (o.usdtQty ?? 0) >= 25 && (o.usdtQty ?? 0) <= 75));

  const badTrc = validateUsdtTransfer({
    usdtQty: 10,
    availableUsdtBalance: 50,
    network: 'TRC20',
    toAddress: '0x7B90BroPayVaultB5C891e4aF02c3d8E92f41A00',
  });
  assert.equal(badTrc.ok, false);

  const overBal = validateUsdtTransfer({
    usdtQty: 80,
    availableUsdtBalance: 50,
    network: 'TRC20',
    toAddress: 'TBroPayVault9xK4mN2pQ7wR8vT3yL6zM1uC',
  });
  assert.equal(overBal.ok, false);

  const goodEvm = validateUsdtTransfer({
    usdtQty: 12.5,
    availableUsdtBalance: 50,
    network: 'BEP20',
    toAddress: '0x7B901234567890abcdef1234567890ABCDEF1234',
  });
  assert.equal(goodEvm.ok, true);
  assert.equal(goodEvm.cleanQty, 12.5);
});

test('USDT live orders generate arbitrary random integers within admin min/max range (not limited to multiples of 5)', () => {
  const cfg = sanitizeOrderFeedConfig({
    visibleOrderCount: 15,
    minUsdtOrderQty: 49,
    maxUsdtOrderQty: 1000,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
    usdtOrdersEnabled: true,
  });

  const orders = createInitialLiveOrders(INVESTMENT_PLANS, 15, cfg, 'USDT');
  assert.equal(orders.length, 15);
  const qtys = orders.map((o) => o.usdtQty ?? 0);
  for (const q of qtys) {
    assert.ok(Number.isInteger(q), `Expected integer USDT qty, got ${q}`);
    assert.ok(q >= 49 && q <= 1000, `Expected USDT qty within 49..1000, got ${q}`);
  }
  assert.ok(
    qtys.some((q) => q % 5 !== 0),
    `Expected arbitrary USDT quantities not restricted to multiples of 5, got [${qtys.join(', ')}]`
  );
  assert.ok(new Set(qtys).size >= 6, 'Expected varied random USDT quantities across range');
});

test('INR live orders stay strictly within custom admin min/max ranges and spread evenly', () => {
  const ranges: Array<[number, number]> = [
    [200, 450],
    [1000, 5000],
    [10000, 50000],
    [2500, 2500],
  ];

  for (const [minAmt, maxAmt] of ranges) {
    const cfg = sanitizeOrderFeedConfig({
      minVisibleOrderCount: 12,
      maxVisibleOrderCount: 12,
      visibleOrderCount: 12,
      minOrderAmountInr: minAmt,
      maxOrderAmountInr: maxAmt,
    });
    const orders = createInitialLiveOrders(INVESTMENT_PLANS, 12, cfg, 'INR');
    assert.equal(orders.length, 12);
    for (const o of orders) {
      assert.ok(
        o.amount >= minAmt && o.amount <= maxAmt,
        `Expected ${o.amount} inside [${minAmt}, ${maxAmt}]`
      );
    }
    if (maxAmt - minAmt >= 500) {
      const amounts = orders.map((o) => o.amount);
      const spread = Math.max(...amounts) - Math.min(...amounts);
      assert.ok(
        spread >= (maxAmt - minAmt) * 0.45,
        `Expected orders in [${minAmt}, ${maxAmt}] to spread across range, got spread ${spread} (${amounts.join(', ')})`
      );
    }
  }

  // Verify tickLiveOrderFeed drops out-of-range orders immediately
  const wide = createInitialLiveOrders(
    INVESTMENT_PLANS,
    12,
    { minOrderAmountInr: 500, maxOrderAmountInr: 125000 },
    'INR'
  );
  const tightCfg = sanitizeOrderFeedConfig({
    minVisibleOrderCount: 6,
    maxVisibleOrderCount: 8,
    visibleOrderCount: 7,
    minOrderAmountInr: 1200,
    maxOrderAmountInr: 2200,
  });
  const ticked = tickLiveOrderFeed({
    currentOrders: wide,
    plans: INVESTMENT_PLANS,
    nextSeq: 50,
    config: tightCfg,
    forceOrderType: 'INR',
  });
  assert.ok(ticked.orders.length >= 6 && ticked.orders.length <= 8);
  for (const o of ticked.orders) {
    assert.ok(
      o.amount >= 1200 && o.amount <= 2200,
      `Expected ticked order ${o.amount} inside [1200, 2200]`
    );
  }
});

test('admin order feed allows >30 visible orders up to MAX_VISIBLE_ORDER_COUNT', () => {
  assert.ok(MAX_VISIBLE_ORDER_COUNT >= 1000);

  const cfg100 = sanitizeOrderFeedConfig({
    minVisibleOrderCount: 80,
    maxVisibleOrderCount: 100,
    visibleOrderCount: 100,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
  });
  assert.equal(cfg100.minVisibleOrderCount, 80);
  assert.equal(cfg100.maxVisibleOrderCount, 100);
  assert.equal(cfg100.visibleOrderCount, 100);

  const initial100 = createInitialLiveOrders(INVESTMENT_PLANS, 100, cfg100, 'INR');
  assert.equal(initial100.length, 100);

  const ticked100 = tickLiveOrderFeed({
    currentOrders: initial100,
    plans: INVESTMENT_PLANS,
    nextSeq: 200,
    targetCount: 100,
    config: cfg100,
    forceOrderType: 'INR',
  });
  assert.equal(ticked100.orders.length, 100);
  assert.ok(ticked100.vanishedIds.length >= 3, 'Expected larger feeds to rotate more than 2-3 orders per tick');

  const cfg250 = sanitizeOrderFeedConfig({
    minVisibleOrderCount: 250,
    maxVisibleOrderCount: 250,
    visibleOrderCount: 250,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
  });
  assert.equal(cfg250.minVisibleOrderCount, 250);
  assert.equal(cfg250.maxVisibleOrderCount, 250);
  const initial250 = createInitialLiveOrders(INVESTMENT_PLANS, 250, cfg250, 'INR');
  assert.equal(initial250.length, 250);

  const overCap = sanitizeOrderFeedConfig({
    minVisibleOrderCount: 5000,
    maxVisibleOrderCount: 5000,
    visibleOrderCount: 5000,
  });
  assert.equal(overCap.maxVisibleOrderCount, MAX_VISIBLE_ORDER_COUNT);
});

test('wide-range INR order feed generates natural random amounts across small, medium, and large buckets', () => {
  const cfg = sanitizeOrderFeedConfig({
    minVisibleOrderCount: 120,
    maxVisibleOrderCount: 120,
    visibleOrderCount: 120,
    minOrderAmountInr: 500,
    maxOrderAmountInr: 125000,
  });
  const orders = createInitialLiveOrders(INVESTMENT_PLANS, 120, cfg, 'INR');
  assert.equal(orders.length, 120);

  let smallCount = 0;
  let mediumCount = 0;
  let largeCount = 0;
  const uniqueAmounts = new Set<number>();

  for (const o of orders) {
    assert.ok(Number.isInteger(o.amount), `Expected integer INR amount, got ${o.amount}`);
    assert.ok(o.amount >= 500 && o.amount <= 125000, `Amount ${o.amount} out of [500, 125000]`);
    uniqueAmounts.add(o.amount);
    if (o.amount <= 2500) smallCount += 1;
    else if (o.amount <= 15000) mediumCount += 1;
    else largeCount += 1;
  }

  assert.ok(smallCount >= 10, `Expected small orders (<=2500), got ${smallCount}`);
  assert.ok(mediumCount >= 10, `Expected medium orders (2501..15000), got ${mediumCount}`);
  assert.ok(largeCount >= 15, `Expected large orders (>15000), got ${largeCount}`);
  assert.ok(uniqueAmounts.size >= 100, `Expected high amount diversity, got ${uniqueAmounts.size}/120 unique`);
});

