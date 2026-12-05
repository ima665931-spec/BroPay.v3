import React from 'react';
import { Browser } from '@capacitor/browser';
import { Capacitor } from '@capacitor/core';

export const TELEGRAM_SUPPORT_URL = 'https://t.me/BroPaySupportTeam';
export const TELEGRAM_COMMUNITY_URL = 'https://t.me/BroPayPublicTalks';

export async function openTelegramUrl(url: string): Promise<void> {
  try {
    if (Capacitor.isNativePlatform()) {
      await Browser.open({ url });
      return;
    }
    window.location.assign(url);
  } catch {
    window.location.assign(url);
  }
}

export async function openTelegramSupport(): Promise<void> {
  return openTelegramUrl(TELEGRAM_SUPPORT_URL);
}

export async function openTelegramCommunity(): Promise<void> {
  return openTelegramUrl(TELEGRAM_COMMUNITY_URL);
}

export const FloatingTelegramSupport: React.FC = () => {
  return (
    <a
      href={TELEGRAM_SUPPORT_URL}
      target={Capacitor.isNativePlatform() ? undefined : '_blank'}
      rel="noopener noreferrer"
      onClick={(e) => {
        if (Capacitor.isNativePlatform()) {
          e.preventDefault();
          void openTelegramSupport();
        }
      }}
      data-testid="floating-telegram-support"
      aria-label="Contact BroPay Telegram Support"
      title="24/7 Telegram Support (@BroPaySupportTeam)"
      className="fixed bottom-[calc(88px+env(safe-area-inset-bottom,0px))] right-4 lg:bottom-6 lg:right-6 z-40 inline-flex items-center gap-2 h-11 pl-2 pr-4 rounded-full bg-gradient-to-r from-[#16A34A] to-[#059669] hover:from-[#15803D] hover:to-[#047857] active:scale-95 text-white shadow-lg shadow-emerald-950/25 border border-emerald-300/45 transition-all"
    >
      <span className="w-7 h-7 rounded-full bg-white flex items-center justify-center shrink-0 shadow-xs">
        <svg
          viewBox="0 0 24 24"
          className="w-4 h-4 text-[#16A34A] fill-current -translate-x-[0.5px]"
          aria-hidden="true"
        >
          <path d="M21.94 4.66c.22-1.01-.38-1.41-1.05-1.15L3.36 10.27c-1.19.48-1.17 1.15-.21 1.45l4.49 1.4 10.42-6.57c.49-.3.94-.14.57.19l-8.44 7.62-.31 4.68c.46 0 .66-.21.92-.46l2.2-2.14 4.58 3.38c.84.46 1.45.22 1.66-.78l2.7-12.38z" />
        </svg>
      </span>
      <span className="text-xs font-extrabold tracking-tight">Support</span>
    </a>
  );
};
