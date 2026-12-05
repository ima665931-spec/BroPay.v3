import { Capacitor, registerPlugin } from '@capacitor/core';

export type BroPayNotificationChannel = 'transactions' | 'rewards';

interface BroPayNotificationsPlugin {
  hasNotificationPermission(): Promise<{ granted: boolean }>;
  requestNotificationPermission(): Promise<{ granted: boolean }>;
  showLocalNotification(options: {
    id: string;
    title: string;
    body: string;
    channel?: BroPayNotificationChannel;
  }): Promise<{ shown: boolean; reason?: string }>;
}

const BroPayNotifications = registerPlugin<BroPayNotificationsPlugin>('BroPayNotifications');

export async function requestPushNotificationPermission(): Promise<boolean> {
  if (Capacitor.isNativePlatform()) {
    try {
      const check = await BroPayNotifications.hasNotificationPermission();
      if (check.granted) return true;
      const req = await BroPayNotifications.requestNotificationPermission();
      return Boolean(req.granted);
    } catch {
      return false;
    }
  }
  if (typeof window !== 'undefined' && 'Notification' in window) {
    if (Notification.permission === 'granted') return true;
    if (Notification.permission !== 'denied') {
      try {
        const res = await Notification.requestPermission();
        return res === 'granted';
      } catch {
        return false;
      }
    }
  }
  return false;
}

export async function dispatchSystemNotification(input: {
  id: string;
  title: string;
  body: string;
  channel?: BroPayNotificationChannel;
}): Promise<boolean> {
  const cleanTitle = input.title.trim().slice(0, 120);
  const cleanBody = input.body.trim().slice(0, 300);
  if (!cleanTitle || !cleanBody) return false;

  if (Capacitor.isNativePlatform()) {
    try {
      const res = await BroPayNotifications.showLocalNotification({
        id: input.id,
        title: cleanTitle,
        body: cleanBody,
        channel: input.channel ?? 'rewards',
      });
      return Boolean(res.shown);
    } catch {
      return false;
    }
  }

  if (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    Notification.permission === 'granted'
  ) {
    try {
      new Notification(cleanTitle, { body: cleanBody, tag: input.id });
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export interface MotivationalBuyAlertInput {
  welcomeActive: boolean;
  boostPct: number;
  todayCompletedOrders: number;
  usdtBuyRate: number;
  usdtMarketRate: number;
  firstBuyClaimed: boolean;
}

export function pickMotivationalBuyAlert(input: MotivationalBuyAlertInput): {
  title: string;
  body: string;
} {
  if (!input.firstBuyClaimed) {
    return {
      title: 'Claim +₹30 First Buy Bonus + Commission!',
      body: `Complete your 1st live order right now to unlock ₹30 instant newbie cash plus ${input.boostPct.toFixed(1)}% order commission.`,
    };
  }

  const nextMilestone =
    input.todayCompletedOrders < 1
      ? { count: 1, bonus: 15 }
      : input.todayCompletedOrders < 3
      ? { count: 3, bonus: 35 }
      : input.todayCompletedOrders < 5
      ? { count: 5, bonus: 60 }
      : input.todayCompletedOrders < 10
      ? { count: 10, bonus: 125 }
      : null;

  if (nextMilestone) {
    const remaining = Math.max(1, nextMilestone.count - input.todayCompletedOrders);
    return {
      title: `${remaining} Order${remaining > 1 ? 's' : ''} Away From +₹${nextMilestone.bonus} Bonus!`,
      body: `Live INR & USDT orders are active at ${input.boostPct.toFixed(1)}% reward. Finish ${remaining} more today to unlock +₹${nextMilestone.bonus} milestone cash.`,
    };
  }

  const discount = Math.max(0, input.usdtMarketRate - input.usdtBuyRate);
  if (discount >= 1) {
    return {
      title: `USDT Live @ ₹${input.usdtBuyRate.toFixed(2)} (₹${discount.toFixed(0)} Below Market)`,
      body: `Earn 4.7%${input.welcomeActive ? ' (+2.3% Boost)' : ''} commission + ₹5 bonus per ₹500 on live USDT OTC orders now.`,
    };
  }

  return {
    title: `${input.boostPct.toFixed(1)}% Order Commission Live Now`,
    body: 'Instant UPI QR buy orders are open with automatic UTR verification and direct INR wallet settlement.',
  };
}
