import React, { useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { ArrowLeft, ExternalLink, Headphones, MessageCircle, Search, Send } from 'lucide-react';
import type { AdminOrderRequest } from '../utils/admin';
import { formatCurrency } from '../utils/finance';
import { AnimatedSuccessTickIcon } from './BroPayStatusIcons';
import {
  TELEGRAM_COMMUNITY_URL,
  TELEGRAM_SUPPORT_URL,
  openTelegramCommunity,
  openTelegramSupport,
} from './FloatingTelegramSupport';
import { useAndroidBackHandler } from '../utils/androidBack';

interface ServiceBotModalProps {
  onContactSupport: (topic: string) => void;
  onClose: () => void;
}

export const ServiceBotModal: React.FC<ServiceBotModalProps> = ({
  onContactSupport,
  onClose,
}) => {
  const [supportMessage, setSupportMessage] = useState('');
  const [supportSent, setSupportSent] = useState(false);

  useAndroidBackHandler(true, onClose);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F8FA] dark:bg-[#0B0D12] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bropay-service-title"
      data-testid="service-bot-modal"
    >
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151922]/95 backdrop-blur-md border-b border-neutral-200 dark:border-[#2B3242]">
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back from support desk"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 hover:text-neutral-950 hover:border-amber-400 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 id="bropay-service-title" className="text-base sm:text-lg font-extrabold text-neutral-950 truncate">
              BroPay 24×7 Support Desk
            </h2>
            <p className="text-[11px] text-neutral-500 truncate">
              Fast UTR verification, payout queries &amp; Telegram desk
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-xl mx-auto px-4 sm:px-6 py-5 pb-14">
        <div className="rounded-3xl bg-white border border-neutral-200 overflow-hidden shadow-xs">
          <div className="bg-[#FFD600] text-[#0A0A0A] px-6 py-5 text-center">
            <div className="w-14 h-14 rounded-2xl bg-[#0A0A0A] text-[#FFD600] mx-auto flex items-center justify-center mb-2.5 shadow-md">
              <Headphones className="w-7 h-7" />
            </div>
            <p className="text-sm font-extrabold">Priority Support &amp; Public Community</p>
            <p className="text-xs font-semibold text-[#0A0A0A]/80 mt-0.5">
              Connect on Telegram or submit an instant ticket below
            </p>
          </div>

          <div className="p-5 space-y-4">
          {/* Direct Telegram Support Desk */}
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
            data-testid="service-telegram-btn"
            className="p-4 rounded-2xl bg-sky-50 dark:bg-[#101B29] hover:bg-sky-100/80 dark:hover:bg-[#162538] border border-sky-200 dark:border-sky-500/35 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-full bg-[#229ED9] text-white flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-950 truncate">
                  BroPay Support Team
                </p>
                <p className="text-xs text-sky-800 dark:text-sky-300 truncate font-medium">
                  Telegram @BroPaySupportTeam · Live Help
                </p>
              </div>
            </div>
            <span className="min-h-[36px] px-3.5 rounded-xl bg-[#229ED9] text-white text-xs font-bold inline-flex items-center gap-1 shrink-0">
              <span>Chat</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>

          {/* Official Public Telegram Group */}
          <a
            href={TELEGRAM_COMMUNITY_URL}
            target={Capacitor.isNativePlatform() ? undefined : '_blank'}
            rel="noopener noreferrer"
            onClick={(e) => {
              if (Capacitor.isNativePlatform()) {
                e.preventDefault();
                void openTelegramCommunity();
              }
            }}
            data-testid="service-telegram-community-btn"
            className="p-3.5 rounded-2xl bg-neutral-50 hover:bg-sky-50/70 border border-neutral-200 hover:border-sky-300 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-[#0284C7] text-white flex items-center justify-center shrink-0">
                <Send className="w-4 h-4 -translate-x-0.5 translate-y-0.5" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-950 truncate">
                  BroPay Public Talks
                </p>
                <p className="text-xs text-neutral-600 truncate font-medium">
                  Telegram @BroPayPublicTalks · Updates &amp; Notices
                </p>
              </div>
            </div>
            <span className="min-h-[34px] px-3 rounded-xl bg-neutral-950 text-[#FFD600] text-xs font-bold inline-flex items-center gap-1 shrink-0">
              <span>Join</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </span>
          </a>

          {/* In-App Support Ticket Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!supportMessage.trim()) return;
              onContactSupport(supportMessage.trim());
              setSupportSent(true);
              setSupportMessage('');
            }}
            className="p-4 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-3"
          >
            {supportSent ? (
              <div className="flex items-center gap-2.5 text-xs text-emerald-800 font-semibold">
                <AnimatedSuccessTickIcon className="w-6 h-6 shrink-0" />
                <span>Ticket sent to BroPay Support Desk. Check notifications for updates.</span>
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="support-msg" className="block text-sm font-bold text-neutral-950">
                    Send Support Ticket
                  </label>
                  <p className="text-xs text-neutral-500 mt-0.5">
                    Share your 12-digit UTR or Settlement Window Ref ID for instant review.
                  </p>
                </div>
                <input
                  id="support-msg"
                  type="text"
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="e.g. Check status for UTR 432819045128"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs text-neutral-950 outline-none"
                />
                <button
                  type="submit"
                  className="w-full min-h-[42px] rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-extrabold"
                >
                  Submit Ticket
                </button>
              </>
            )}
          </form>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OrderCheckModalProps {
  orders: AdminOrderRequest[];
  onClose: () => void;
}

export const OrderCheckModal: React.FC<OrderCheckModalProps> = ({ orders, onClose }) => {
  const [query, setQuery] = useState('');

  useAndroidBackHandler(true, onClose);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return orders.slice(0, 6);
    return orders.filter(
      (o) =>
        o.utr.includes(q) ||
        o.order.orderCode.toLowerCase().includes(q) ||
        o.referenceId.toLowerCase().includes(q)
    );
  }, [orders, query]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#F7F8FA] dark:bg-[#0B0D12] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="order-check-title"
      data-testid="order-check-modal"
    >
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151922]/95 backdrop-blur-md border-b border-neutral-200 dark:border-[#2B3242]">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Back from Order Check"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 hover:text-neutral-950 hover:border-amber-400 flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h2 id="order-check-title" className="text-base sm:text-lg font-extrabold text-neutral-950 truncate">
              Order Check &amp; UTR Lookup
            </h2>
            <p className="text-[11px] text-neutral-500 truncate">
              Track real-time verification status by 12-digit UTR or Order Code
            </p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-14 space-y-4">

        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Enter 12-digit UTR or Order Code (e.g. ORD-7412)..."
            aria-label="Search UTR or Order Code"
            className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
          />
        </div>

        <div className="space-y-2.5">
          {matches.length === 0 ? (
            <div className="p-8 rounded-xl bg-neutral-50 border border-neutral-200 text-center text-xs text-neutral-500">
              No matching order found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            matches.map((item) => (
              <div
                key={item.id}
                className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3 text-xs overflow-hidden"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono font-bold text-neutral-950 truncate min-w-0">
                      {item.order.orderCode}
                    </span>
                    <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                    <span
                      className={`font-bold uppercase text-xs whitespace-nowrap shrink-0 ${
                        item.status === 'accepted'
                          ? 'text-emerald-600'
                          : item.status === 'rejected'
                          ? 'text-red-600'
                          : 'text-amber-700'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-neutral-500 mt-0.5 truncate">
                    UTR: {item.utr} · {item.upiAppName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono font-extrabold text-amber-700 tabular-nums whitespace-nowrap">
                    {formatCurrency(item.order.totalPayableInr)}
                  </p>
                  <p className="text-xs text-neutral-500 tabular-nums whitespace-nowrap mt-0.5">
                    {item.submittedAt}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
