import React, { useMemo, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ClipboardCheck,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Fingerprint,
  Headphones,
  HelpCircle,
  Lock,
  LogOut,
  Receipt,
  RefreshCw,
  Send,
  ShieldCheck,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  AnimatedSuccessTickIcon,
  BonusAmountIcon,
  IncomingCreditIcon,
  OutgoingDebitIcon,
} from '../components/BroPayStatusIcons';
import {
  TELEGRAM_COMMUNITY_URL,
  openTelegramCommunity,
} from '../components/FloatingTelegramSupport';
import { HELP_FAQS } from '../data/catalog';
import type {
  AppSettings,
  Transaction,
  UserProfile,
} from '../types/bropay';
import {
  PUBLIC_APK_DOWNLOAD_URL,
  type AppUpdateCheckResult,
} from '../utils/appUpdate';
import { verifyFallbackPin } from '../utils/biometric';
import type { RewardHistoryEntry } from '../utils/bropaySections';
import { formatCurrency } from '../utils/finance';
import {
  authenticateBiometricUnlock,
  isPlatformBiometricSupported,
} from '../utils/nativeBiometric';
import {
  DELETE_ACCOUNT_CONFIRM_PHRASE,
  getCustomVaultPin,
  hasCustomVaultPin,
  maskGmailDomainOnly,
  maskPhoneLast2Digits,
  maskUpiHandleSensitive,
  setCustomVaultPin,
  validateDeleteAccountConfirmation,
} from '../utils/rewardsPromo';
import { useAndroidBackHandler } from '../utils/androidBack';

type MyOrdersSheetKind = 'balance' | 'earn' | 'buy' | 'sell' | null;

interface ProfileScreenProps {
  user: UserProfile;
  isAdmin: boolean;
  walletBalance: number;
  settings: AppSettings;
  rewardHistory: RewardHistoryEntry[];
  transactions: Transaction[];
  appVersionLabel?: string;
  isNativeApp?: boolean;
  appUpdateInfo?: AppUpdateCheckResult | null;
  checkingAppUpdate?: boolean;
  updateCheckFeedback?: string | null;
  apkDownloadProgress?: number | null;
  apkDownloadStatus?: string | null;
  onCheckForUpdates?: () => void;
  onDownloadApk?: (url: string) => void;
  onLockVaultNow: () => void;
  onUpdateSetting: (key: keyof AppSettings) => void;
  onSetBiometricLock: (enabled: boolean) => void;
  onSaveSecurityPin?: (pin: string) => Promise<void> | void;
  onOpenServiceModal: () => void;
  onOpenOrderCheck: () => void;
  onOpenAdminPanel: () => void;
  onOpenHistory?: () => void;
  onSelectTransaction?: (txn: Transaction) => void;
  onDeleteAccountPermanently?: () => Promise<void>;
  onLogout: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  isAdmin,
  walletBalance,
  settings,
  rewardHistory,
  transactions,
  appVersionLabel = 'v1.0.1',
  isNativeApp = false,
  appUpdateInfo,
  checkingAppUpdate = false,
  updateCheckFeedback,
  apkDownloadProgress = null,
  apkDownloadStatus = null,
  onCheckForUpdates,
  onDownloadApk,
  onLockVaultNow,
  onUpdateSetting,
  onSetBiometricLock,
  onSaveSecurityPin,
  onOpenServiceModal,
  onOpenOrderCheck,
  onOpenAdminPanel,
  onOpenHistory,
  onSelectTransaction,
  onDeleteAccountPermanently,
  onLogout,
}) => {
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [recordsSheet, setRecordsSheet] = useState<MyOrdersSheetKind>(null);
  const [pinDraft, setPinDraft] = useState('');
  const [securityFeedback, setSecurityFeedback] = useState<string | null>(null);
  const [verifyingBiometricLock, setVerifyingBiometricLock] = useState(false);
  const [pendingPinConfirmMode, setPendingPinConfirmMode] = useState<'enable' | 'disable' | null>(null);
  const [confirmPinDraft, setConfirmPinDraft] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteAgreed, setDeleteAgreed] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [copiedField, setCopiedField] = useState<'uid' | 'upi' | null>(null);
  const [pinSavedThisSession, setPinSavedThisSession] = useState(false);

  useAndroidBackHandler(Boolean(deleteModalOpen || recordsSheet), () => {
    if (deleteModalOpen) {
      setDeleteModalOpen(false);
      return;
    }
    if (recordsSheet) {
      setRecordsSheet(null);
    }
  });

  const memberUid = useMemo(() => {
    const clean = user.id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return clean.slice(0, 8) || 'USER';
  }, [user.id]);

  const pinAlreadyConfigured = useMemo(
    () => pinSavedThisSession || hasCustomVaultPin(user.id, user.securityPin),
    [pinSavedThisSession, user.id, user.securityPin]
  );

  const handleCopyText = async (field: 'uid' | 'upi', value: string) => {
    if (!value) return;
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        copied = true;
      }
    } catch {
      copied = false;
    }
    if (!copied && typeof document !== 'undefined') {
      try {
        const el = document.createElement('textarea');
        el.value = value;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        copied = document.execCommand('copy');
        document.body.removeChild(el);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((curr) => (curr === field ? null : curr));
      }, 1800);
    }
  };

  const { todayEarnInr, totalEarnInr } = useMemo(() => {
    let today = 0;
    let total = 0;
    for (const r of rewardHistory) {
      total += r.amountInr;
      if (
        r.timestamp.toLowerCase().includes('just now') ||
        r.timestamp.toLowerCase().includes('today')
      ) {
        today += r.amountInr;
      }
    }
    return {
      todayEarnInr: Math.round(today * 100) / 100,
      totalEarnInr: Math.round(total * 100) / 100,
    };
  }, [rewardHistory]);

  const buyOrders = useMemo(
    () => transactions.filter((t) => t.type === 'invest'),
    [transactions]
  );

  const sellOrders = useMemo(
    () => transactions.filter((t) => t.type === 'withdraw' || t.type === 'transfer'),
    [transactions]
  );

  const settingRows: {
    key: keyof AppSettings;
    label: string;
    description: string;
  }[] = [
    {
      key: 'biometricLock',
      label: 'Fingerprint App Lock',
      description: 'Verify your fingerprint to turn ON, turn OFF, or unlock BroPay',
    },
    {
      key: 'pushAlerts',
      label: 'Transaction & ROI Alerts',
      description: 'Instant push notifications for deposits, payouts & market moves',
    },
    {
      key: 'twoFactorEnabled',
      label: '2-Step Settlement Window Guard',
      description: 'Extra OTP confirmation on Settlement Window payouts above ₹10,000',
    },
  ];

  const handleToggleBiometricLock = async () => {
    if (verifyingBiometricLock) return;
    const currentlyEnabled = settings.biometricLock;
    const targetEnabled = !currentlyEnabled;
    setSecurityFeedback(null);
    setPendingPinConfirmMode(null);
    setVerifyingBiometricLock(true);

    try {
      const support = await isPlatformBiometricSupported();
      if (!support.supported) {
        setPendingPinConfirmMode(targetEnabled ? 'enable' : 'disable');
        setConfirmPinDraft('');
        setSecurityFeedback(
          `Fingerprint sensor not detected in this browser. Enter your 4-digit Security PIN to ${
            targetEnabled ? 'enable' : 'turn off'
          } App Lock.`
        );
        return;
      }

      const authRes = await authenticateBiometricUnlock(
        targetEnabled ? 'Enable Fingerprint App Lock' : 'Disable Fingerprint App Lock',
        targetEnabled
          ? 'Scan your fingerprint once to enable App Lock'
          : 'Scan your fingerprint to confirm turning off App Lock'
      );

      if (authRes.ok) {
        onSetBiometricLock(targetEnabled);
        setSecurityFeedback(
          targetEnabled
            ? 'Fingerprint verified! App Lock is now ON.'
            : 'Fingerprint verified! App Lock is now OFF.'
        );
      } else {
        setSecurityFeedback(
          authRes.error ||
            `Fingerprint verification failed. App Lock remains ${currentlyEnabled ? 'ON' : 'OFF'}.`
        );
      }
    } catch {
      setSecurityFeedback(
        `Fingerprint verification failed. App Lock remains ${currentlyEnabled ? 'ON' : 'OFF'}.`
      );
    } finally {
      setVerifyingBiometricLock(false);
    }
  };

  const handleConfirmBiometricViaPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPinConfirmMode) return;
    const expectedPin = getCustomVaultPin(user.id, user.securityPin);
    const check = verifyFallbackPin(confirmPinDraft, expectedPin);
    if (!check.valid) {
      setSecurityFeedback(check.error ?? 'Incorrect 4-digit Security PIN.');
      return;
    }
    const nextEnabled = pendingPinConfirmMode === 'enable';
    onSetBiometricLock(nextEnabled);
    setPendingPinConfirmMode(null);
    setConfirmPinDraft('');
    setSecurityFeedback(
      nextEnabled
        ? 'Verified! Fingerprint App Lock is now ON.'
        : 'Verified! Fingerprint App Lock is now OFF.'
    );
  };

  return (
    <div className="space-y-4">
      {/* My BroPay Member Header + Gold Earnings Card */}
      <section
        aria-label="Member Earnings Overview"
        data-testid="my-profile-header"
        className="space-y-3"
      >
        <div className="flex items-center gap-3">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-full object-cover border border-amber-400 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-[#FFD600] text-[#0A0A0A] font-extrabold text-lg flex items-center justify-center shrink-0">
              {user.initials}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h1
              data-testid="profile-masked-email"
              className="text-lg sm:text-xl font-bold text-neutral-950 truncate"
            >
              {maskGmailDomainOnly(user.email)}
            </h1>
            <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-500 mt-0.5 min-w-0">
              <span className="shrink-0">UID: {memberUid}</span>
              <button
                type="button"
                onClick={() => {
                  void handleCopyText('uid', memberUid);
                }}
                aria-label="Copy UID"
                data-testid="copy-uid-btn"
                title="Copy UID"
                className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-neutral-100 hover:bg-amber-100 text-neutral-600 hover:text-amber-800 transition-colors shrink-0"
              >
                {copiedField === 'uid' ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
              <span aria-hidden="true" className="text-neutral-300 shrink-0">
                ·
              </span>
              <span className="truncate">{user.name}</span>
            </div>
          </div>
        </div>

        {/* Yellow Earnings Summary Card (Today's Earn | Total's Earn) */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-[#FFD600] text-[#0A0A0A] shadow-xs grid grid-cols-2 divide-x divide-[#0A0A0A]/20">
          <div className="text-center pr-3 min-w-0">
            <p className="text-[11px] font-semibold text-[#0A0A0A]/80 truncate">Today&apos;s Earn</p>
            <p
              className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-0.5 truncate"
              data-testid="profile-today-earn"
            >
              ₹{todayEarnInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="text-center pl-3 min-w-0">
            <p className="text-[11px] font-semibold text-[#0A0A0A]/80 truncate">Total&apos;s Earn</p>
            <p
              className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums mt-0.5 truncate"
              data-testid="profile-total-earn"
            >
              ₹{totalEarnInr.toLocaleString('en-IN')}
            </p>
          </div>
        </div>

        {/* My Orders 4-Icon Quick Grid */}
        <div className="p-3.5 sm:p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-2.5">
          <h2 className="text-sm font-bold text-neutral-950">My Orders</h2>
          <div className="grid grid-cols-4 gap-1.5 sm:gap-3">
            <button
              type="button"
              onClick={() => setRecordsSheet('balance')}
              data-testid="my-orders-balance-btn"
              className="flex flex-col items-center gap-1.5 p-1.5 sm:p-2 rounded-xl hover:bg-neutral-50 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-semibold text-neutral-700 whitespace-nowrap">Balance</span>
            </button>

            <button
              type="button"
              onClick={() => setRecordsSheet('earn')}
              data-testid="my-orders-earn-btn"
              className="flex flex-col items-center gap-1.5 p-1.5 sm:p-2 rounded-xl hover:bg-neutral-50 transition-colors"
            >
              <BonusAmountIcon className="w-10 h-10 shrink-0" />
              <span className="text-[11px] font-semibold text-neutral-700 whitespace-nowrap">Earn Record</span>
            </button>

            <button
              type="button"
              onClick={() => setRecordsSheet('buy')}
              data-testid="my-orders-buy-btn"
              className="flex flex-col items-center gap-1.5 p-1.5 sm:p-2 rounded-xl hover:bg-neutral-50 transition-colors"
            >
              <IncomingCreditIcon className="w-10 h-10 shrink-0" />
              <span className="text-[11px] font-semibold text-neutral-700 whitespace-nowrap">Buy Order</span>
            </button>

            <button
              type="button"
              onClick={() => setRecordsSheet('sell')}
              data-testid="my-orders-sell-btn"
              className="flex flex-col items-center gap-1.5 p-1.5 sm:p-2 rounded-xl hover:bg-neutral-50 transition-colors"
            >
              <OutgoingDebitIcon className="w-10 h-10 shrink-0" />
              <span className="text-[11px] font-semibold text-neutral-700 whitespace-nowrap">Sell Order</span>
            </button>
          </div>
        </div>

        {/* Service, Order Check, Admin Panel Rows */}
        <div className="rounded-2xl bg-white border border-neutral-200 shadow-xs divide-y divide-neutral-200 overflow-hidden">
          <button
            type="button"
            onClick={onOpenServiceModal}
            data-testid="profile-service-row"
            className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <Headphones className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-semibold text-neutral-950">Service</span>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          </button>

          <button
            type="button"
            onClick={onOpenOrderCheck}
            data-testid="profile-order-check-row"
            className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors text-left"
          >
            <div className="flex items-center gap-3">
              <ClipboardCheck className="w-4 h-4 text-amber-600" />
              <span className="text-sm font-semibold text-neutral-950">Order Check</span>
            </div>
            <ChevronRight className="w-4 h-4 text-neutral-400" />
          </button>

          {onOpenHistory && (
            <button
              type="button"
              onClick={onOpenHistory}
              data-testid="profile-history-row"
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <Receipt className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-semibold text-neutral-950">
                  Transaction History &amp; Receipts
                </span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </button>
          )}

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              data-testid="profile-admin-panel-row"
              className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                <span className="text-sm font-semibold text-neutral-950">Admin Panel</span>
              </div>
              <ChevronRight className="w-4 h-4 text-neutral-400" />
            </button>
          )}
        </div>
      </section>

      {/* Account Details Card */}
      <section
        aria-label="User Information"
        className="p-4 sm:p-5 rounded-2xl bg-white border border-amber-300/80 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#FFD600] text-[#0A0A0A] font-extrabold text-base flex items-center justify-center shrink-0">
              {user.initials}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-neutral-950 truncate">{user.name}</h2>
              <p className="text-xs font-medium text-amber-700 mt-0.5">
                Signed in via {user.authProvider} · Member since {user.memberSince}
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700">
            Verified Account
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3.5 mt-3.5 border-t border-neutral-200 text-xs">
          <div className="min-w-0">
            <p className="text-xs text-neutral-500">BroPay UPI Handle</p>
            <div className="flex items-center gap-2 mt-0.5 min-w-0">
              <p
                data-testid="profile-masked-upi"
                className="font-mono font-semibold text-neutral-950 truncate"
              >
                {maskUpiHandleSensitive(user.upiId)}
              </p>
              <button
                type="button"
                onClick={() => {
                  void handleCopyText('upi', user.upiId);
                }}
                aria-label="Copy BroPay UPI Handle"
                data-testid="copy-upi-handle-btn"
                title="Copy UPI Handle"
                className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-neutral-100 hover:bg-amber-100 text-neutral-600 hover:text-amber-800 transition-colors shrink-0"
              >
                {copiedField === 'upi' ? (
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
          <div className="min-w-0">
            <p className="text-xs text-neutral-500">Registered Phone</p>
            <p
              data-testid="profile-masked-phone"
              className="font-mono font-semibold text-neutral-950 mt-0.5 truncate"
            >
              {maskPhoneLast2Digits(user.phone)}
            </p>
          </div>
        </div>
      </section>

      {/* Settings + Help & Support */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <section
          aria-label="Account Settings"
          className="lg:col-span-6 p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs"
        >
          <h2 className="text-sm sm:text-base font-bold text-neutral-950 mb-3">Security &amp; Settings</h2>
          <div className="divide-y divide-neutral-200">
            {settingRows.map((row) => {
              const enabled = settings[row.key];
              return (
                <div key={row.key} className="py-2.5 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm font-semibold text-neutral-950">{row.label}</p>
                      <p className="text-xs text-neutral-500 mt-0.5">{row.description}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={enabled}
                      aria-label={row.label}
                      disabled={row.key === 'biometricLock' && verifyingBiometricLock}
                      onClick={() => {
                        if (row.key === 'biometricLock') {
                          void handleToggleBiometricLock();
                        } else {
                          onUpdateSetting(row.key);
                        }
                      }}
                      className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 disabled:opacity-60 ${
                        enabled ? 'bg-[#FFD600]' : 'bg-neutral-200'
                      }`}
                    >
                      <span
                        className={`block w-5 h-5 rounded-full transition-transform ${
                          enabled
                            ? 'translate-x-5 bg-[#0A0A0A]'
                            : 'translate-x-0 bg-white shadow-xs'
                        }`}
                      />
                    </button>
                  </div>

                  {row.key === 'biometricLock' && pendingPinConfirmMode && (
                    <form
                      onSubmit={handleConfirmBiometricViaPin}
                      className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2"
                    >
                      <p className="text-xs font-semibold text-neutral-900">
                        Confirm with 4-digit Security PIN to{' '}
                        {pendingPinConfirmMode === 'enable' ? 'enable' : 'turn off'} App Lock
                      </p>
                      <div className="flex items-center gap-2">
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={4}
                          value={confirmPinDraft}
                          onChange={(e) =>
                            setConfirmPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))
                          }
                          placeholder="Enter 4-digit PIN"
                          aria-label="Confirm Security PIN"
                          className="flex-1 min-h-[38px] px-3 rounded-xl bg-white border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
                        />
                        <button
                          type="submit"
                          className="min-h-[38px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold shrink-0"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setPendingPinConfirmMode(null);
                            setConfirmPinDraft('');
                            setSecurityFeedback(null);
                          }}
                          className="min-h-[38px] px-3 rounded-xl bg-white border border-neutral-200 text-neutral-700 text-xs font-semibold shrink-0"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {row.key === 'biometricLock' && enabled && (
                    <div className="space-y-2.5 pt-1">
                      <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Fingerprint className="w-5 h-5 text-emerald-700 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-emerald-800">
                              Fingerprint App Lock Active
                            </p>
                            <p className="text-[11px] text-emerald-700 truncate">
                              Fingerprint verification required to unlock or turn off
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={onLockVaultNow}
                          data-testid="lock-vault-btn"
                          className="min-h-[34px] px-3 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-xs font-bold text-emerald-800 inline-flex items-center gap-1.5 shrink-0 transition-colors"
                        >
                          <Lock className="w-3.5 h-3.5" />
                          <span>Lock Now</span>
                        </button>
                      </div>

                      {/* One-time 4-digit backup Security PIN setup (hidden once set) */}
                      {!pinAlreadyConfigured && (
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            const pinRes = setCustomVaultPin(pinDraft, user.id);
                            if (!pinRes.ok) {
                              setSecurityFeedback(
                                pinRes.error ?? 'Please enter an exact 4-digit numeric Security PIN.'
                              );
                              return;
                            }
                            const cleanPin = pinDraft.trim();
                            setPinDraft('');
                            setPinSavedThisSession(true);
                            if (onSaveSecurityPin) {
                              await onSaveSecurityPin(cleanPin);
                            }
                            setSecurityFeedback('4-digit Security PIN saved & synced across your account.');
                          }}
                          data-testid="profile-one-time-pin-form"
                          className="flex items-center gap-2"
                        >
                          <input
                            type="password"
                            inputMode="numeric"
                            maxLength={4}
                            value={pinDraft}
                            onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                            placeholder="Set 4-digit backup PIN"
                            aria-label="Set 4-digit backup Security PIN"
                            className="flex-1 min-h-[38px] px-3 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-amber-500 text-xs font-mono text-neutral-950 outline-none"
                          />
                          <button
                            type="submit"
                            className="min-h-[38px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold shrink-0"
                          >
                            Save PIN
                          </button>
                        </form>
                      )}
                    </div>
                  )}

                  {row.key === 'biometricLock' && securityFeedback && (
                    <div
                      role="status"
                      data-testid="profile-security-feedback"
                      className={`p-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold ${
                        /verified|saved|now on|now off/i.test(securityFeedback)
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {/verified|saved|now on|now off/i.test(securityFeedback) && (
                        <AnimatedSuccessTickIcon className="w-5 h-5 shrink-0" />
                      )}
                      <span>{securityFeedback}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Help & Support */}
        <section
          aria-label="Help and Support"
          className="lg:col-span-6 p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs"
        >
          <div className="flex items-center gap-2 mb-3">
            <HelpCircle className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm sm:text-base font-bold text-neutral-950">Help &amp; Support</h2>
          </div>

          <div className="divide-y divide-neutral-200">
            {HELP_FAQS.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={faq.q} className="py-2 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="w-full min-h-[36px] flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-neutral-950 hover:text-amber-700 transition-colors"
                  >
                    <span>{faq.q}</span>
                    {isOpen ? (
                      <ChevronDown className="w-4 h-4 text-amber-600 shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="text-xs text-neutral-600 mt-1.5 leading-relaxed">{faq.a}</p>
                  )}
                </div>
              );
            })}
          </div>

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
            data-testid="profile-telegram-community-link"
            className="mt-4 p-3 rounded-xl bg-sky-50 hover:bg-sky-100/80 dark:bg-[#101B29] dark:hover:bg-[#142336] border border-[#229ED9]/40 flex items-center justify-between gap-2.5 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#229ED9] text-white flex items-center justify-center shrink-0">
                <Send className="w-3.5 h-3.5 -translate-x-0.5 translate-y-0.5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-neutral-950 dark:text-white truncate">
                  BroPay Public Talks
                </p>
                <p className="text-[11px] text-[#0284C7] dark:text-sky-300 truncate">
                  Official Telegram Group · @BroPayPublicTalks
                </p>
              </div>
            </div>
            <span className="min-h-[32px] px-3 rounded-lg bg-[#229ED9] text-white text-xs font-extrabold inline-flex items-center gap-1 shrink-0 whitespace-nowrap">
              <span>Join</span>
              <ExternalLink className="w-3 h-3" />
            </span>
          </a>
        </section>
      </div>

      {/* App Version, APK Download & Updates Card */}
      <section
        aria-label="App Version and Updates"
        data-testid="profile-app-updates-card"
        className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs flex flex-wrap items-center justify-between gap-3"
      >
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-bold text-neutral-950">
            BroPay {isNativeApp ? 'Android APK' : 'Web App'} · {appVersionLabel}
          </p>
          <p className="text-xs text-neutral-500">
            {updateCheckFeedback ||
              (appUpdateInfo?.apkUpdate.hasUpdate && isNativeApp
                ? `Update ready: v${appUpdateInfo.apkUpdate.latestVersion} (Build #${appUpdateInfo.apkUpdate.latestBuild})`
                : appUpdateInfo?.webUpdateAvailable && !isNativeApp
                ? 'New Web update available — tap Check Updates or refresh.'
                : 'Automatic update checks enabled for Web & Android APK.')}
          </p>
          <div className="space-y-1">
            {apkDownloadStatus && (
              <p className="text-xs font-semibold text-amber-800">{apkDownloadStatus}</p>
            )}
            {typeof apkDownloadProgress === 'number' && (
              <div className="w-full h-2 rounded-full bg-neutral-200 overflow-hidden mt-1.5">
                <div
                  className={`h-full bg-[#FFD600] transition-all duration-200 ${
                    apkDownloadProgress < 0 ? 'animate-pulse' : ''
                  }`}
                  style={{
                    width: `${
                      apkDownloadProgress < 0 ? 45 : Math.max(4, Math.min(100, apkDownloadProgress))
                    }%`,
                  }}
                />
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onCheckForUpdates && (
            <button
              type="button"
              onClick={onCheckForUpdates}
              disabled={checkingAppUpdate}
              data-testid="profile-check-updates-btn"
              className="min-h-[38px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 text-xs font-bold text-neutral-950 inline-flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-amber-600 ${checkingAppUpdate ? 'animate-spin' : ''}`}
              />
              <span>{checkingAppUpdate ? 'Checking...' : 'Check Updates'}</span>
            </button>
          )}

          {!isNativeApp ? (
            <a
              href={appUpdateInfo?.apkUpdate.downloadUrl || PUBLIC_APK_DOWNLOAD_URL}
              download="BroPay-Android.apk"
              data-testid="profile-download-apk-btn"
              className="min-h-[38px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download APK</span>
            </a>
          ) : (
            appUpdateInfo?.apkUpdate.hasUpdate &&
            onDownloadApk && (
              <button
                type="button"
                disabled={typeof apkDownloadProgress === 'number' && apkDownloadProgress < 100}
                onClick={() =>
                  onDownloadApk(
                    appUpdateInfo.apkUpdate.downloadUrl || PUBLIC_APK_DOWNLOAD_URL
                  )
                }
                data-testid="profile-install-apk-update-btn"
                className="min-h-[38px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] disabled:opacity-60 text-[#0A0A0A] text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {typeof apkDownloadProgress === 'number' && apkDownloadProgress < 100
                    ? apkDownloadProgress < 0
                      ? 'Downloading...'
                      : `Downloading ${apkDownloadProgress}%`
                    : typeof apkDownloadProgress === 'number' && apkDownloadProgress >= 100
                    ? 'Open Installer'
                    : 'Update APK'}
                </span>
              </button>
            )
          )}
        </div>
      </section>

      {/* LogOut Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onLogout}
          className="w-full min-h-[44px] px-6 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] font-extrabold text-sm inline-flex items-center justify-center gap-2 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>LogOut</span>
        </button>
      </div>

      {/* Permanent Account Deletion Danger Zone */}
      {onDeleteAccountPermanently && (
        <section
          aria-label="Account Deletion"
          data-testid="profile-delete-account-section"
          className="p-4 rounded-2xl bg-red-50/70 border border-red-200 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-0.5">
            <p className="text-sm font-bold text-red-900">Delete BroPay Account</p>
            <p className="text-xs text-red-700">
              Permanently erase your wallet profile, linked payment handles, and login credentials.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteAgreed(false);
              setDeletePhrase('');
              setDeleteError('');
              setDeleteModalOpen(true);
            }}
            data-testid="profile-open-delete-account-btn"
            className="min-h-[40px] px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Account</span>
          </button>
        </section>
      )}

      {/* My Orders Interactive Records Full-Screen View (Balance / Earn Record / Buy Order / Sell Order) */}
      {recordsSheet && (
        <div
          className="fixed inset-0 z-50 bg-[#F7F8FA] dark:bg-[#0B0D12] overflow-y-auto"
          role="dialog"
          aria-modal="true"
          data-testid="my-orders-sheet"
        >
          <header className="sticky top-0 z-20 bg-white/95 dark:bg-[#151922]/95 backdrop-blur-md border-b border-neutral-200 dark:border-[#2B3242]">
            <div className="max-w-2xl mx-auto px-4 sm:px-6 py-3 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setRecordsSheet(null)}
                aria-label="Back from records view"
                className="min-h-[40px] min-w-[40px] rounded-xl bg-neutral-50 border border-neutral-200 text-neutral-700 hover:text-neutral-950 hover:border-amber-400 flex items-center justify-center shrink-0 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h2 className="text-base sm:text-lg font-extrabold text-neutral-950 truncate">
                {recordsSheet === 'balance'
                  ? 'BroPay Balance Summary'
                  : recordsSheet === 'earn'
                  ? 'Earn Record'
                  : recordsSheet === 'buy'
                  ? 'Buy Order History'
                  : 'Sell Order History'}
              </h2>
            </div>
          </header>

          <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-14">
            <div className="rounded-2xl bg-white border border-neutral-200 shadow-xs p-5 space-y-4">

            {recordsSheet === 'balance' && (
              <div className="p-5 rounded-2xl bg-neutral-50 border border-neutral-200 space-y-2">
                <p className="text-xs text-neutral-500">Available INR Balance</p>
                <p className="text-3xl font-extrabold font-mono text-amber-700 tabular-nums">
                  {formatCurrency(walletBalance)}
                </p>
                <p className="text-xs text-neutral-500">
                  Total Rewards Earned: ₹{totalEarnInr.toLocaleString('en-IN')}
                </p>
              </div>
            )}

            {recordsSheet === 'earn' && (
              <div className="space-y-2.5">
                {rewardHistory.length === 0 ? (
                  <p className="text-xs text-neutral-500 text-center py-8">No earnings yet.</p>
                ) : (
                  rewardHistory.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center justify-between gap-3 text-xs overflow-hidden"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-neutral-950 truncate">{item.title}</p>
                        <div className="flex items-center gap-1.5 min-w-0 mt-0.5 text-[11px] text-neutral-500">
                          <span className="truncate min-w-0">{item.category}</span>
                          <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                          <span className="whitespace-nowrap shrink-0 tabular-nums">
                            {item.timestamp}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono font-extrabold text-emerald-600 tabular-nums whitespace-nowrap shrink-0">
                        +₹{item.amountInr.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {(recordsSheet === 'buy' || recordsSheet === 'sell') && (
              <div className="space-y-2.5">
                {(recordsSheet === 'buy' ? buyOrders : sellOrders).length === 0 ? (
                  <p className="text-xs text-neutral-500 text-center py-8">
                    No {recordsSheet} orders recorded yet.
                  </p>
                ) : (
                  (recordsSheet === 'buy' ? buyOrders : sellOrders).map((txn) => (
                    <button
                      key={txn.id}
                      type="button"
                      onClick={() => {
                        setRecordsSheet(null);
                        onSelectTransaction?.(txn);
                      }}
                      className="w-full p-3.5 rounded-xl bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 flex items-center justify-between gap-3 text-xs text-left overflow-hidden transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-neutral-950 truncate">{txn.title}</p>
                        <div className="flex items-center gap-1.5 min-w-0 mt-0.5 text-[11px] text-neutral-500">
                          <span className="truncate min-w-0">{txn.subtitle}</span>
                          <span aria-hidden="true" className="text-neutral-300 shrink-0">·</span>
                          <span className="whitespace-nowrap shrink-0 tabular-nums">
                            {txn.timestamp}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono font-extrabold text-amber-700 tabular-nums whitespace-nowrap">
                          {formatCurrency(Math.abs(txn.amount))}
                        </p>
                        <p
                          className={`text-[10px] font-bold uppercase whitespace-nowrap ${
                            txn.status === 'completed'
                              ? 'text-emerald-600'
                              : txn.status === 'failed'
                              ? 'text-red-600'
                              : 'text-amber-700'
                          }`}
                        >
                          {txn.status}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
            </div>
          </div>
        </div>
      )}

      {/* Permanent Account Deletion Modal */}
      {deleteModalOpen && onDeleteAccountPermanently && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-modal-title"
          data-testid="delete-account-modal"
        >
          <div className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white border border-red-200 shadow-2xl p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="delete-account-modal-title" className="text-base font-extrabold text-neutral-950">
                    Delete BroPay Account Permanently
                  </h2>
                  <p className="text-xs text-red-600 font-semibold">
                    This action cannot be undone
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                aria-label="Close delete account dialog"
                className="min-h-[38px] min-w-[38px] rounded-xl text-neutral-500 hover:text-neutral-950 hover:bg-neutral-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 space-y-1.5 leading-relaxed">
              <p className="font-bold">What happens when you delete your account:</p>
              <p>
                • Your BroPay profile, wallet history, USDT &amp; INR balances, linked bank/UPI handles, and referral code will be permanently deleted.
              </p>
              <p>
                • You will be signed out immediately and your Firebase authentication login will be removed.
              </p>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-neutral-800 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deleteAgreed}
                onChange={(e) => {
                  setDeleteAgreed(e.target.checked);
                  if (deleteError) setDeleteError('');
                }}
                data-testid="delete-account-agree-checkbox"
                className="mt-0.5 w-4 h-4 accent-red-600 rounded shrink-0"
              />
              <span>
                I understand and agree that deleting my BroPay account is permanent, irreversible, and removes all remaining balances and records.
              </span>
            </label>

            <div className="space-y-1.5">
              <label htmlFor="delete-phrase-input" className="block text-xs font-semibold text-neutral-800">
                Type exact phrase:{' '}
                <span className="font-mono font-bold text-red-700 select-all">
                  {DELETE_ACCOUNT_CONFIRM_PHRASE}
                </span>
              </label>
              <input
                id="delete-phrase-input"
                type="text"
                value={deletePhrase}
                onChange={(e) => {
                  setDeletePhrase(e.target.value);
                  if (deleteError) setDeleteError('');
                }}
                placeholder={DELETE_ACCOUNT_CONFIRM_PHRASE}
                data-testid="delete-account-phrase-input"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-red-500 text-xs font-mono text-neutral-950 outline-none"
              />
            </div>

            {deleteError && (
              <p className="text-xs font-semibold text-red-600" role="alert">
                {deleteError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setDeleteModalOpen(false)}
                className="min-h-[44px] rounded-xl bg-neutral-100 hover:bg-neutral-200 text-neutral-800 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                data-testid="confirm-delete-account-btn"
                onClick={async () => {
                  const validation = validateDeleteAccountConfirmation(
                    deleteAgreed,
                    deletePhrase
                  );
                  if (!validation.ok) {
                    setDeleteError(validation.error ?? 'Confirmation required.');
                    return;
                  }
                  setDeleteError('');
                  setDeletingAccount(true);
                  try {
                    await onDeleteAccountPermanently();
                  } catch (err) {
                    setDeleteError(
                      err instanceof Error && err.message
                        ? err.message
                        : 'Unable to delete account right now. Please sign in again and retry.'
                    );
                    setDeletingAccount(false);
                  }
                }}
                className="min-h-[44px] rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-extrabold"
              >
                {deletingAccount ? 'Deleting Account...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
