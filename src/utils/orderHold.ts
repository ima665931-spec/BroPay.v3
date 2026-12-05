import type { StatusResult, UsdtNetworkType } from '../types/bropay';
import type { LiveOrder } from './orders';
import type { UpiAppId } from './upiCheckout';

export const HELD_ORDER_DURATION_MS = 5 * 60 * 1000;
const STORAGE_PREFIX = 'bropay_held_order_';

export type HeldCheckoutStep = 'select-upi' | 'details' | 'preparing' | 'qr-pay';

export interface HeldOrderRecord {
  userId: string;
  order: LiveOrder;
  step: HeldCheckoutStep;
  selectedUpiId: UpiAppId;
  selectedNetwork: UsdtNetworkType;
  custodyMode: 'vault' | 'external';
  custodyAddress: string;
  poolUpiId?: string;
  poolUpiVpa?: string;
  poolBankName?: string;
  utrInput?: string;
  qrExpiresAtMs?: number;
  holdExpiresAtMs: number;
  createdAtMs: number;
}

function getStorageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId.trim() || 'guest'}`;
}

export function saveHeldOrder(record: HeldOrderRecord): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(getStorageKey(record.userId), JSON.stringify(record));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export function loadHeldOrder(userId: string): HeldOrderRecord | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage || !userId.trim()) {
      return null;
    }
    const raw = window.localStorage.getItem(getStorageKey(userId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<HeldOrderRecord> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.order ||
      typeof parsed.holdExpiresAtMs !== 'number' ||
      parsed.userId !== userId
    ) {
      return null;
    }
    return parsed as HeldOrderRecord;
  } catch {
    return null;
  }
}

export function clearHeldOrder(userId: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage || !userId.trim()) return;
    window.localStorage.removeItem(getStorageKey(userId));
  } catch {
    // Ignore storage errors
  }
}

export function getHeldOrderRemainingMs(
  record: Pick<HeldOrderRecord, 'holdExpiresAtMs'>,
  nowMs: number = Date.now()
): number {
  if (!Number.isFinite(record.holdExpiresAtMs)) return 0;
  return Math.max(0, record.holdExpiresAtMs - nowMs);
}

export function isHeldOrderExpired(
  record: Pick<HeldOrderRecord, 'holdExpiresAtMs'>,
  nowMs: number = Date.now()
): boolean {
  return getHeldOrderRemainingMs(record, nowMs) <= 0;
}

export function formatHoldCountdownMmSs(remainingMs: number): string {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function buildFailedOrderStatusResult(params: {
  order: LiveOrder;
  upiAppName?: string;
  referenceId: string;
  timestamp: string;
  reason?: string;
}): StatusResult {
  const { order, upiAppName, referenceId, timestamp, reason } = params;
  const isUsdt = order.orderType === 'USDT';
  const railLabel = upiAppName ? `${upiAppName} UPI` : 'UPI Payment Desk';
  return {
    success: false,
    status: 'failed',
    actionType: 'invest',
    title: 'Order Failed',
    subtitle: isUsdt
      ? `${order.orderCode} · ${order.usdtQty ?? 0} USDT (${order.network ?? 'TRC20'})`
      : `${order.orderCode} · ${order.planName}`,
    amount: order.totalPayableInr,
    referenceId,
    timestamp,
    paymentMethod: railLabel,
    errorReason:
      reason?.trim() ||
      'Order checkout was cancelled or the 5-minute payment hold expired before UTR submission.',
  };
}
