import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
import {
  GoogleAuthProvider,
  deleteUser,
  getRedirectResult,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  increment,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BellRing,
  Home,
  Moon,
  ShoppingBag,
  Sun,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { AppUpdateBanner } from './components/AppUpdateBanner';
import { BiometricLockGate } from './components/BiometricLockGate';
import { BroPayLogo } from './components/BroPayLogo';
import {
  AdminCrestIcon,
  NotificationBellIcon,
  PendingTimerIcon,
  VaultLockIcon,
} from './components/BroPayStatusIcons';
import { CompleteProfileModal } from './components/CompleteProfileModal';
import { FloatingTelegramSupport } from './components/FloatingTelegramSupport';
import { HowBroPayPaysModal } from './components/HowBroPayPaysModal';
import { NativeAuthBridge } from './components/NativeAuthBridge';
import {
  OrderBuyCheckoutModal,
  type CaughtOrderCompletionPayload,
} from './components/OrderBuyCheckoutModal';
import { PullToRefresh } from './components/PullToRefresh';
import {
  SaveConfirmationToast,
  type SaveConfirmationPayload,
} from './components/SaveConfirmationToast';
import {
  OrderCheckModal,
  ServiceBotModal,
} from './components/ServiceBotModal';
import { SplashAndOnboarding } from './components/SplashAndOnboarding';
import {
  WalletActionModal,
  type WalletActionKind,
} from './components/WalletModals';
import { INVESTMENT_PLANS } from './data/catalog';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './firebase';
import { AdminPanelScreen } from './screens/AdminPanelScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { HomeScreen } from './screens/HomeScreen';
import { OrderScreen } from './screens/OrderScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { RewardsScreen } from './screens/RewardsScreen';
import {
  NotificationsDrawer,
  StatusResultModal,
  TransactionDetailModal,
} from './screens/SecondaryScreens';
import { NetworkAccessGate } from './components/NetworkAccessGate';
import { WelcomeScratchCardModal } from './components/WelcomeScratchCardModal';
import { TeamScreen } from './screens/TeamScreen';
import { WalletScreen } from './screens/WalletScreen';
import { WithdrawalScreen } from './screens/WithdrawalScreen';
import type {
  ActiveInvestment,
  AlertDirection,
  AlertMetric,
  AppSettings,
  AuthStage,
  InvestmentPlan,
  MainTab,
  NotificationItem,
  OrderFeedConfig,
  PaymentMethod,
  PriceAlert,
  ReferralInvite,
  ReferralPayoutEntry,
  StatusResult,
  Transaction,
  UserProfile,
} from './types/bropay';
import {
  applySimulatedMarketMove,
  evaluatePriceAlerts,
  formatAlertCondition,
} from './utils/alerts';
import { shouldEngageBiometricGate } from './utils/biometric';
import {
  computePortfolioSummary,
  formatCurrency,
  generateTxnRef,
} from './utils/finance';
import {
  BANNED_ACCOUNT_MESSAGE,
  applyWalletAdjustment,
  extractIndianMobile10,
  type AdminAuditEntry,
  type AdminOrderRequest,
  type AdminUserRecord,
  type AdminWithdrawalRequest,
} from './utils/admin';
import {
  computeTodayOrderCounts,
  type LinkedUpiAccount,
  type RewardHistoryEntry,
} from './utils/bropaySections';
import {
  DEFAULT_ORDER_FEED_CONFIG,
  calculatePrincipalPlusRewardCredit,
  isDuplicateUtr,
  sanitizeOrderFeedConfig,
  type LiveOrder,
} from './utils/orders';
import {
  buildDeviceConflictMessage,
  evaluateNetworkAccess,
  formatGeoLocation,
  generateWelcomeScratchReward,
  getOrCreateDeviceId,
  isSameAccountForDeviceLock,
  isValidPublicIp,
  isValidWelcomeScratchReward,
  toIpLockKey,
  type NetworkAccessDecision,
} from './utils/deviceSecurity';
import {
  PUBLIC_APK_DOWNLOAD_URL,
  checkForAppUpdates,
  getCurrentWebVersion,
  type AppUpdateCheckResult,
} from './utils/appUpdate';
import {
  consumePendingPermissionInstallNative,
  downloadAndInstallApkNative,
  getPendingApkStatusNative,
  openExternalApkDownloadNative,
  retryInstallDownloadedApkNative,
} from './utils/nativeApkUpdater';
import {
  dispatchSystemNotification,
  pickMotivationalBuyAlert,
  requestPushNotificationPermission,
} from './utils/nativeNotifications';
import {
  buildNativeAuthBridgeUrl,
  createNativeAuthState,
  parseNativeAuthCallbackUrl,
} from './utils/nativeAuth';
import {
  JOIN_COMPLETION_BONUS_POINTS,
  NEWBIE_FIRST_ORDER_BONUS_INR,
  REFERRAL_BUY_COMMISSION_RATE,
  REFERRAL_FIRST_ORDER_FLAT_INR,
  clearPendingReferralCode,
  computeReferralOrderCommission,
  extractReferralCodeFromUrl,
  generateReferralCode,
  getPendingReferralCode,
  normalizeReferralCodeInput,
  savePendingReferralCode,
} from './utils/referrals';
import {
  NEW_USER_BOOST_WINDOW_MS,
  ORDER_MILESTONES,
  computeBoostedOrderCommission,
  evaluateDailyCheckIn,
  evaluateOrderMilestones,
  setCustomVaultPin,
} from './utils/rewardsPromo';
import {
  buildFailedOrderStatusResult,
  clearHeldOrder,
  formatHoldCountdownMmSs,
  getHeldOrderRemainingMs,
  isHeldOrderExpired,
  loadHeldOrder,
  saveHeldOrder,
  type HeldOrderRecord,
} from './utils/orderHold';
import {
  buildUserLookupEntries,
  parseRecipientQuery,
  validateP2PRecipientForTransfer,
  type VerifiedBroPayRecipient,
} from './utils/transfer';
import {
  checkWithdrawalEligibility,
  computeTodayWithdrawalUsage,
  validateCustomWithdrawalAmount,
} from './utils/withdrawal';
import { computeLifetimeCompletedBuyOrders } from './utils/bropaySections';
import { UPI_POOL, type PoolUpiAccount } from './utils/upiCheckout';
import { runRegisteredBackHandlers } from './utils/androidBack';

const BOOTSTRAP_ADMIN_EMAIL = 'ima665931@gmail.com';
const MAX_RECEIPT_DATA_URL_CHARS = 440000;

const EMPTY_USER_PROFILE: UserProfile = {
  id: '',
  name: 'BroPay Member',
  email: '',
  initials: 'BP',
  phone: '',
  upiId: '',
  memberSince: '',
  authProvider: 'Google',
};

const TAB_ITEMS: {
  id: MainTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'team', label: 'Team', icon: Users },
  { id: 'order', label: 'Order', icon: ShoppingBag },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'profile', label: 'Profile', icon: User },
];

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      result[key] = val;
    }
  }
  return result;
}

function makeDocId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (ts && typeof ts === 'object' && 'seconds' in ts && typeof (ts as { seconds: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return 0;
}

function formatTodayDateLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function formatMemberSinceLabel(): string {
  return new Date().toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
  });
}

function formatTimeNowLabel(): string {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function deriveInitials(name: string, email: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase().slice(0, 4);
  }
  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  const cleanEmail = email.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return (cleanEmail.slice(0, 2) || 'BP').slice(0, 4);
}

function deriveUpiHandle(email: string, uid: string): string {
  const local = (email.split('@')[0] || '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, '')
    .slice(0, 40);
  const base = local || `bp${uid.slice(0, 10).toLowerCase()}`;
  return `${base}@bropay`;
}

function detectDeviceInfo(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'Android Mobile Browser';
  if (/iPhone|iPad/i.test(ua)) return 'iOS Safari Browser';
  if (/Mac/i.test(ua)) return 'macOS Web Browser';
  if (/Windows/i.test(ua)) return 'Windows Web Browser';
  if (/Linux/i.test(ua)) return 'Linux Web Browser';
  return 'Web Browser';
}

function sanitizeOrderForFirestore(order: LiveOrder): Record<string, unknown> {
  return stripUndefined({
    id: order.id,
    orderCode: order.orderCode,
    orderType: order.orderType,
    planId: order.planId,
    planName: order.planName,
    shortName: order.shortName,
    category: order.category,
    side: order.side,
    amount: order.amount,
    platformFeeInr: 0,
    pointDiscountInr: order.pointDiscountInr,
    commissionInr: order.commissionInr,
    totalPayableInr: order.totalPayableInr,
    usdtQty: order.usdtQty,
    usdtMarketRateInr: order.usdtMarketRateInr,
    usdtBuyRateInr: order.usdtBuyRateInr,
    network: order.network,
    custodyAddress: order.custodyAddress
      ? order.custodyAddress.slice(0, 128)
      : undefined,
    roiPct: order.roiPct,
    traderHandle: order.traderHandle,
    ageSeconds: order.ageSeconds,
  });
}

function isPermissionDeniedError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message : String(err);
  return (
    code === 'permission-denied' ||
    msg.includes('Missing or insufficient permissions') ||
    msg.includes('permission-denied')
  );
}

function mapFirebaseAuthError(err: unknown): string {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing login.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup was blocked by your browser. Please allow popups for BroPay and try again.';
  }
  if (code === 'auth/cancelled-popup-request') {
    return 'Sign-in is already open. Please finish or retry.';
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
    return `Domain "${host}" is not authorized in Firebase Auth. Add it under Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/network-request-failed') {
    return 'Network error while connecting to Google Auth. Check your connection and retry.';
  }
  if (err instanceof Error && err.message) {
    return err.message;
  }
  return 'Google sign-in failed. Please try again.';
}

export default function App() {
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const forceLockParam = searchParams?.get('lock') === '1';
  const initialAdminParam = searchParams?.get('admin') === '1';
  const isNativeAuthBridge =
    !Capacitor.isNativePlatform() && searchParams?.get('native_auth') === '1';
  const nativeAuthBridgeState = searchParams?.get('state') || '';

  const readStoredBiometricLock = (): boolean => {
    try {
      const saved = window.localStorage.getItem('bropay_biometric_lock');
      return saved === null ? false : saved === 'true';
    } catch {
      return false;
    }
  };

  const readReturningSession = (): boolean => {
    try {
      return window.localStorage.getItem('bropay_has_session') === 'true';
    } catch {
      return false;
    }
  };

  const initialBiometricEnabled =
    typeof window !== 'undefined' ? readStoredBiometricLock() : false;

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [authStage, setAuthStage] = useState<AuthStage>('splash');
  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [isAdminView, setIsAdminView] = useState<boolean>(false);
  const [user, setUser] = useState<UserProfile>(EMPTY_USER_PROFILE);
  const [primaryAdminUser, setPrimaryAdminUser] = useState<AdminUserRecord | null>(null);
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>([]);
  const [adminOrders, setAdminOrders] = useState<AdminOrderRequest[]>([]);
  const [directWithdrawals, setDirectWithdrawals] = useState<
    (AdminWithdrawalRequest & { _ms: number })[]
  >([]);
  const [orderBackedWithdrawals, setOrderBackedWithdrawals] = useState<
    (AdminWithdrawalRequest & { _ms: number })[]
  >([]);
  const [upiPool, setUpiPool] = useState<PoolUpiAccount[]>(UPI_POOL);
  const [auditLog, setAuditLog] = useState<AdminAuditEntry[]>([]);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState<boolean>(
    () =>
      !shouldEngageBiometricGate({
        biometricEnabled: initialBiometricEnabled,
        isAutostart: false,
        forceLockParam,
        isReturningSession:
          typeof window !== 'undefined' ? readReturningSession() : false,
      })
  );

  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [maskBalances, setMaskBalances] = useState<boolean>(false);
  const [holdings, setHoldings] = useState<ActiveInvestment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [plans, setPlans] = useState<InvestmentPlan[]>(INVESTMENT_PLANS);
  const [priceAlerts, setPriceAlerts] = useState<PriceAlert[]>([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState<{
    id: string;
    planName: string;
    detail: string;
  } | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [referrals, setReferrals] = useState<ReferralInvite[]>([]);
  const [referralPayouts, setReferralPayouts] = useState<ReferralPayoutEntry[]>([]);
  const [redeemedPoints, setRedeemedPoints] = useState<number>(0);
  const [settings, setSettings] = useState<AppSettings>({
    biometricLock: initialBiometricEnabled,
    pushAlerts: true,
    twoFactorEnabled: true,
    autoReinvestDividends: false,
  });

  // BroPay sections state (Rewards, Linked UPI, Referral link capture)
  const [firstBuyClaimed, setFirstBuyClaimed] = useState<boolean>(false);
  const [pendingReferralCode, setPendingReferralCode] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    const fromUrl = extractReferralCodeFromUrl(window.location.href);
    if (fromUrl) {
      savePendingReferralCode(fromUrl);
      return fromUrl;
    }
    return getPendingReferralCode() ?? '';
  });
  const [linkedUpiAccounts, setLinkedUpiAccounts] = useState<LinkedUpiAccount[]>([]);
  const [rewardHistory, setRewardHistory] = useState<RewardHistoryEntry[]>([]);

  // Modals & secondary screens
  const [walletModalKind, setWalletModalKind] =
    useState<WalletActionKind | null>(null);
  const [editingPaymentMethod, setEditingPaymentMethod] =
    useState<PaymentMethod | null>(null);
  const [withdrawalViewOpen, setWithdrawalViewOpen] = useState<boolean>(false);
  const [historyViewOpen, setHistoryViewOpen] = useState<boolean>(false);
  const [rewardsViewOpen, setRewardsViewOpen] = useState<boolean>(false);
  const [orderFeedConfig, setOrderFeedConfig] = useState<OrderFeedConfig>(() => {
    try {
      const cached = localStorage.getItem('bropay_order_feed_config_v1');
      if (cached) {
        return sanitizeOrderFeedConfig(JSON.parse(cached));
      }
    } catch {
      // ignore storage/parse errors
    }
    return DEFAULT_ORDER_FEED_CONFIG;
  });
  const [bannedAuthNotice, setBannedAuthNotice] = useState<string | null>(null);
  const [networkDecision, setNetworkDecision] = useState<NetworkAccessDecision | null>(null);
  const [checkingNetwork, setCheckingNetwork] = useState<boolean>(true);
  const [welcomeScratchOpen, setWelcomeScratchOpen] = useState<boolean>(false);
  const [claimingScratch, setClaimingScratch] = useState<boolean>(false);
  const [scratchError, setScratchError] = useState<string | undefined>(undefined);
  const autoShownScratchUidRef = useRef<string | null>(null);
  const verifiedNetworkRef = useRef<NetworkAccessDecision | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [selectedTransaction, setSelectedTransaction] =
    useState<Transaction | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [dailyGuideOpen, setDailyGuideOpen] = useState(false);
  const [saveConfirmation, setSaveConfirmation] =
    useState<SaveConfirmationPayload | null>(null);
  const saveConfirmationTimerRef = useRef<number | null>(null);
  const showSaveConfirmation = useCallback((title: string, subtitle?: string) => {
    if (saveConfirmationTimerRef.current) {
      window.clearTimeout(saveConfirmationTimerRef.current);
    }
    const id = Date.now();
    setSaveConfirmation({ id, title, subtitle });
    saveConfirmationTimerRef.current = window.setTimeout(() => {
      setSaveConfirmation((curr) => (curr?.id === id ? null : curr));
    }, 2800);
  }, []);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [orderCheckOpen, setOrderCheckOpen] = useState(false);
  const [statusResult, setStatusResult] = useState<StatusResult | null>(null);
  const [lastRetryAction, setLastRetryAction] = useState<(() => void) | null>(
    null
  );
  const [appUpdateInfo, setAppUpdateInfo] = useState<AppUpdateCheckResult | null>(
    null
  );
  const [checkingAppUpdate, setCheckingAppUpdate] = useState(false);
  const [updateBannerDismissed, setUpdateBannerDismissed] = useState(false);
  const [updateCheckFeedback, setUpdateCheckFeedback] = useState<string | null>(
    null
  );
  const [apkDownloadProgress, setApkDownloadProgress] = useState<number | null>(
    null
  );
  const [apkDownloadStatus, setApkDownloadStatus] = useState<string | null>(
    null
  );
  const [apkReadyToInstall, setApkReadyToInstall] = useState<boolean>(false);
  const [appVersionLabel, setAppVersionLabel] = useState<string>(
    () => `v${getCurrentWebVersion()}`
  );
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>(() => {
    if (typeof window === 'undefined') return 'light';
    return window.localStorage.getItem('bropay_theme') === 'dark'
      ? 'dark'
      : 'light';
  });
  const [heldOrder, setHeldOrder] = useState<HeldOrderRecord | null>(null);
  const [heldModalOpen, setHeldModalOpen] = useState<boolean>(false);
  const [heldTickNowMs, setHeldTickNowMs] = useState<number>(() => Date.now());

  const poolSeededRef = useRef(false);
  const orderStatusesRef = useRef<Record<string, string> | null>(null);
  const withdrawalStatusesRef = useRef<Record<string, string> | null>(null);
  const withdrawalRulesReadyRef = useRef<boolean>(true);
  const ordersHydratedRef = useRef<boolean>(false);
  const queuedStatusPopupRef = useRef<StatusResult | null>(null);
  const isAdminViewRef = useRef(false);
  const pendingNativeAuthRef = useRef<{
    state: string;
    resolve: () => void;
    reject: (err: Error) => void;
  } | null>(null);
  const apkDownloadingRef = useRef(false);
  const actionMutexRef = useRef<Set<string>>(new Set());
  const seenNotificationIdsRef = useRef<Set<string> | null>(null);
  const pushAlertsEnabledRef = useRef(settings.pushAlerts);
  const buyNudgeTriggeredRef = useRef(false);
  const tabHistoryRef = useRef<MainTab[]>([]);
  const lastBackExitAttemptRef = useRef(0);
  const exitToastTimerRef = useRef<number | null>(null);
  const [exitPromptVisible, setExitPromptVisible] = useState(false);
  const handleHardwareBackRef = useRef<() => void>(() => {});

  const acquireActionLock = useCallback((key: string): boolean => {
    if (actionMutexRef.current.has(key)) return false;
    actionMutexRef.current.add(key);
    return true;
  }, []);

  const releaseActionLock = useCallback((key: string) => {
    actionMutexRef.current.delete(key);
  }, []);

  useEffect(() => {
    pushAlertsEnabledRef.current = settings.pushAlerts;
  }, [settings.pushAlerts]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
    try {
      window.localStorage.setItem('bropay_theme', themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  useEffect(() => {
    if (!firebaseUser) {
      setHeldOrder(null);
      setHeldModalOpen(false);
      return;
    }
    const existing = loadHeldOrder(firebaseUser.uid);
    if (!existing) {
      setHeldOrder(null);
      return;
    }
    if (isHeldOrderExpired(existing)) {
      clearHeldOrder(firebaseUser.uid);
      setHeldOrder(null);
      setHeldModalOpen(false);
      setStatusResult(
        buildFailedOrderStatusResult({
          order: existing.order,
          upiAppName: existing.selectedUpiId,
          referenceId: generateTxnRef(),
          timestamp: formatTimeNowLabel(),
          reason:
            'Your 5-minute order hold window expired while the app was closed. Order marked failed.',
        })
      );
      return;
    }
    setHeldOrder(existing);
    setHeldTickNowMs(Date.now());
  }, [firebaseUser]);

  useEffect(() => {
    if (!heldOrder || !firebaseUser) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setHeldTickNowMs(now);
      if (isHeldOrderExpired(heldOrder, now)) {
        clearHeldOrder(firebaseUser.uid);
        setHeldOrder(null);
        setHeldModalOpen(false);
        setStatusResult(
          buildFailedOrderStatusResult({
            order: heldOrder.order,
            upiAppName: heldOrder.selectedUpiId,
            referenceId: generateTxnRef(),
            timestamp: formatTimeNowLabel(),
            reason:
              '5-minute order hold timer expired before UTR payment proof was submitted.',
          })
        );
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [heldOrder, firebaseUser]);

  useEffect(() => {
    isAdminViewRef.current = isAdminView;
    if (!isAdminView && queuedStatusPopupRef.current) {
      setStatusResult(queuedStatusPopupRef.current);
      queuedStatusPopupRef.current = null;
    }
  }, [isAdminView]);

  const showOrQueueUserStatusResult = useCallback((result: StatusResult) => {
    if (isAdminViewRef.current) {
      queuedStatusPopupRef.current = result;
    } else {
      setStatusResult(result);
    }
  }, []);

  const referralCode = useMemo(
    () => generateReferralCode(user.name),
    [user.name]
  );

  const portfolioSummary = useMemo(
    () => computePortfolioSummary(holdings),
    [holdings]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const existingUtrs = useMemo(() => {
    const set = new Set<string>();
    for (const o of adminOrders) {
      if (o.status !== 'rejected' && o.utr) set.add(o.utr.trim());
    }
    for (const t of transactions) {
      if (t.status !== 'failed' && t.utr) set.add(t.utr.trim());
    }
    return Array.from(set);
  }, [adminOrders, transactions]);

  const adminWithdrawals = useMemo<AdminWithdrawalRequest[]>(() => {
    const merged = new Map<string, AdminWithdrawalRequest & { _ms: number }>();
    for (const w of orderBackedWithdrawals) {
      merged.set(w.id, w);
    }
    for (const w of directWithdrawals) {
      merged.set(w.id, w);
    }
    return Array.from(merged.values())
      .sort((a, b) => b._ms - a._ms)
      .map(({ _ms: _, ...rest }) => rest);
  }, [directWithdrawals, orderBackedWithdrawals]);

  const pendingAdminOrdersCount = useMemo(
    () => adminOrders.filter((o) => o.status === 'pending').length,
    [adminOrders]
  );

  const pendingAdminWithdrawalsCount = useMemo(
    () => adminWithdrawals.filter((w) => w.status === 'pending').length,
    [adminWithdrawals]
  );

  const totalPendingAdminCount =
    pendingAdminOrdersCount + pendingAdminWithdrawalsCount;

  const todayWithdrawalUsage = useMemo(() => {
    if (!firebaseUser) return { count: 0, amountInr: 0 };
    return computeTodayWithdrawalUsage(
      adminWithdrawals,
      firebaseUser.uid,
      formatTodayDateLabel()
    );
  }, [adminWithdrawals, firebaseUser]);

  const todayOrderCounts = useMemo(
    () => computeTodayOrderCounts(transactions),
    [transactions]
  );

  const resetUserScopedState = useCallback(() => {
    setIsAdmin(false);
    setIsAdminView(false);
    setWithdrawalViewOpen(false);
    setHistoryViewOpen(false);
    setRewardsViewOpen(false);
    setWelcomeScratchOpen(false);
    setScratchError(undefined);
    autoShownScratchUidRef.current = null;
    setApkDownloadProgress(null);
    setApkDownloadStatus(null);
    setApkReadyToInstall(false);
    setOrderFeedConfig(DEFAULT_ORDER_FEED_CONFIG);
    setUser(EMPTY_USER_PROFILE);
    setPrimaryAdminUser(null);
    setAdminUsers([]);
    setAdminOrders([]);
    setDirectWithdrawals([]);
    setOrderBackedWithdrawals([]);
    setUpiPool(UPI_POOL);
    setAuditLog([]);
    setWalletBalance(0);
    setHoldings([]);
    setTransactions([]);
    setPaymentMethods([]);
    setPriceAlerts([]);
    setActiveAlertBanner(null);
    setNotifications([]);
    setReferrals([]);
    setReferralPayouts([]);
    setRedeemedPoints(0);
    setFirstBuyClaimed(false);
    setLinkedUpiAccounts([]);
    setRewardHistory([]);
    setSelectedPlanId(null);
    setSelectedTransaction(null);
    setStatusResult(null);
    setHeldOrder(null);
    setHeldModalOpen(false);
    setEditingPaymentMethod(null);
    poolSeededRef.current = false;
    orderStatusesRef.current = null;
    withdrawalStatusesRef.current = null;
    withdrawalRulesReadyRef.current = true;
    ordersHydratedRef.current = false;
    queuedStatusPopupRef.current = null;
    seenNotificationIdsRef.current = null;
    buyNudgeTriggeredRef.current = false;
    apkDownloadingRef.current = false;
    tabHistoryRef.current = [];
    actionMutexRef.current.clear();
  }, []);

  // Handle Android deep-link callback from Chrome Custom Tabs Google Sign-In & referral links
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let active = true;
    let cancelTimer: number | null = null;

    const handleDeepLinkUrl = async (rawUrl: string) => {
      const refFromDeepLink = extractReferralCodeFromUrl(rawUrl);
      if (refFromDeepLink && active) {
        savePendingReferralCode(refFromDeepLink);
        setPendingReferralCode(refFromDeepLink);
      }
      const payload = parseNativeAuthCallbackUrl(rawUrl);
      if (!payload || !active) return;

      if (cancelTimer !== null) {
        window.clearTimeout(cancelTimer);
        cancelTimer = null;
      }

      const pending = pendingNativeAuthRef.current;
      pendingNativeAuthRef.current = null;
      void Browser.close().catch(() => {});

      let expectedState = pending?.state || '';
      if (!expectedState) {
        try {
          expectedState =
            window.localStorage.getItem('bropay_pending_native_auth_state') || '';
        } catch {
          expectedState = '';
        }
      }
      try {
        window.localStorage.removeItem('bropay_pending_native_auth_state');
      } catch {
        // ignore
      }

      if (expectedState && payload.state && payload.state !== expectedState) {
        pending?.reject(
          new Error('Google sign-in session state mismatch. Please retry.')
        );
        return;
      }

      if (payload.error) {
        pending?.reject(
          new Error(
            payload.error === 'cancelled'
              ? 'Google sign-in was cancelled.'
              : payload.error
          )
        );
        return;
      }

      if (!payload.idToken && !payload.accessToken) {
        pending?.reject(
          new Error('Google credential tokens missing from callback. Please retry.')
        );
        return;
      }

      try {
        const credential = GoogleAuthProvider.credential(
          payload.idToken ?? null,
          payload.accessToken ?? null
        );
        const cred = await signInWithCredential(auth, credential);
        if (!cred.user.emailVerified) {
          await signOut(auth);
          throw new Error('Your Google account email must be verified to sign in.');
        }
        setActiveTab('home');
        setIsVaultUnlocked(true);
        pending?.resolve();
      } catch (err) {
        pending?.reject(new Error(mapFirebaseAuthError(err)));
      }
    };

    const urlListenerPromise = CapacitorApp.addListener('appUrlOpen', ({ url }) => {
      void handleDeepLinkUrl(url);
    });

    const browserListenerPromise = Browser.addListener('browserFinished', () => {
      if (!pendingNativeAuthRef.current) return;
      cancelTimer = window.setTimeout(() => {
        const pending = pendingNativeAuthRef.current;
        if (!pending) return;
        pendingNativeAuthRef.current = null;
        try {
          window.localStorage.removeItem('bropay_pending_native_auth_state');
        } catch {
          // ignore
        }
        pending.reject(
          new Error('Google sign-in was cancelled before completing.')
        );
      }, 700);
    });

    void CapacitorApp.getLaunchUrl()
      .then((launch) => {
        if (launch?.url) {
          void handleDeepLinkUrl(launch.url);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      if (cancelTimer !== null) {
        window.clearTimeout(cancelTimer);
      }
      void urlListenerPromise.then((h) => h.remove()).catch(() => {});
      void browserListenerPromise.then((h) => h.remove()).catch(() => {});
    };
  }, []);

  const runAppUpdateCheck = useCallback(
    async (options?: { forceRefresh?: boolean; showFeedback?: boolean }) => {
      if (isNativeAuthBridge) return;
      setCheckingAppUpdate(true);
      if (options?.showFeedback) {
        setUpdateCheckFeedback(null);
      }
      try {
        const isNative = Capacitor.isNativePlatform();
        let installedBuild = 0;
        let installedVersion = getCurrentWebVersion();

        if (isNative) {
          try {
            const info = await CapacitorApp.getInfo();
            installedBuild = parseInt(info.build, 10) || 1;
            installedVersion = info.version || installedVersion;
            setAppVersionLabel(`v${installedVersion} (Build #${installedBuild})`);
          } catch {
            installedBuild = 1;
          }
        } else {
          setAppVersionLabel(`v${installedVersion}`);
        }

        const result = await checkForAppUpdates({
          isNative,
          installedBuild,
          installedVersion,
          forceRefresh: options?.forceRefresh,
        });
        setAppUpdateInfo(result);

        if (result.webUpdateAvailable || result.apkUpdate.hasUpdate) {
          setUpdateBannerDismissed(false);
        }

        if (options?.showFeedback) {
          if (isNative && result.apkUpdate.hasUpdate) {
            setUpdateCheckFeedback(
              `Update ready: v${result.apkUpdate.latestVersion} (Build #${result.apkUpdate.latestBuild})`
            );
          } else if (!isNative && result.webUpdateAvailable) {
            setUpdateCheckFeedback(
              `New Web version v${result.remoteManifest?.version ?? 'Latest'} ready — refresh to update.`
            );
          } else {
            setUpdateCheckFeedback('You are running the latest version.');
          }
        }
      } catch {
        if (options?.showFeedback) {
          setUpdateCheckFeedback('Unable to check updates right now. Try again shortly.');
        }
      } finally {
        setCheckingAppUpdate(false);
      }
    },
    [isNativeAuthBridge]
  );

  const handleDownloadApk = useCallback(
    (url: string) => {
      const targetUrl = url || PUBLIC_APK_DOWNLOAD_URL;
      if (Capacitor.isNativePlatform()) {
        if (apkDownloadingRef.current) return;
        apkDownloadingRef.current = true;
        const runUpdateOrInstall = async () => {
          if (apkReadyToInstall) {
            const pending = await getPendingApkStatusNative();
            if (pending.ready) {
              setApkDownloadProgress(100);
              setApkDownloadStatus('Opening Android Package Installer...');
              const installRes = await retryInstallDownloadedApkNative();
              if (installRes.needsPermission) {
                setApkDownloadProgress(null);
                setApkDownloadStatus(
                  'Enable "Install unknown apps" for BroPay in Android Settings, then return to auto-open installer.'
                );
              } else if (installRes.started) {
                setApkDownloadProgress(100);
                setApkDownloadStatus('Installer opened — tap Install to complete update.');
              } else {
                setApkReadyToInstall(false);
                setApkDownloadProgress(null);
                setApkDownloadStatus('Could not open installer. Tap Update or Open Browser.');
              }
              return;
            }
            setApkReadyToInstall(false);
          }

          setApkDownloadProgress(0);
          setApkDownloadStatus('Connecting to BroPay update server...');
          const res = await downloadAndInstallApkNative(
            targetUrl,
            (event) => {
              if (event.state === 'starting') {
                setApkDownloadProgress(0);
                setApkDownloadStatus('Downloading BroPay update...');
              } else if (event.state === 'downloading') {
                setApkDownloadProgress(event.percent);
                setApkDownloadStatus(
                  event.percent < 0
                    ? 'Downloading update package...'
                    : `Downloading update (${event.percent}%)...`
                );
              } else if (event.state === 'ready') {
                setApkReadyToInstall(true);
                setApkDownloadProgress(100);
                setApkDownloadStatus('Opening Android Package Installer...');
              } else if (event.state === 'error') {
                setApkReadyToInstall(false);
                setApkDownloadProgress(null);
                setApkDownloadStatus('Download interrupted. Tap Update or Open Browser.');
              }
            },
            appUpdateInfo?.apkUpdate.sizeBytes
          );
          if (res.needsPermission) {
            setApkReadyToInstall(true);
            setApkDownloadProgress(null);
            setApkDownloadStatus(
              'Enable "Install unknown apps" for BroPay in Android Settings, then return — installer will open automatically.'
            );
          } else if (!res.started) {
            setApkDownloadProgress(null);
            setApkDownloadStatus('Could not start installer automatically. Try Open Browser.');
          } else {
            setApkReadyToInstall(true);
            setApkDownloadProgress(100);
            setApkDownloadStatus('Installer opened — tap Install to complete update.');
          }
        };

        void runUpdateOrInstall()
          .catch(() => {
            setApkReadyToInstall(false);
            setApkDownloadProgress(null);
            setApkDownloadStatus('Update download failed. Tap Update or Open Browser.');
          })
          .finally(() => {
            apkDownloadingRef.current = false;
          });
        return;
      }
      const anchor = document.createElement('a');
      anchor.href = targetUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    },
    [apkReadyToInstall, appUpdateInfo?.apkUpdate.sizeBytes]
  );

  const handleOpenBrowserApkDownload = useCallback((url: string) => {
    const targetUrl = url || PUBLIC_APK_DOWNLOAD_URL;
    if (Capacitor.isNativePlatform()) {
      void openExternalApkDownloadNative(targetUrl).then((opened) => {
        if (!opened) {
          setApkDownloadStatus('Could not open System Browser. Please retry Update.');
        } else {
          setApkDownloadStatus('Opened direct APK link in your default Android browser.');
        }
      });
      return;
    }
    const anchor = document.createElement('a');
    anchor.href = targetUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }, []);

  const handleRefreshWeb = useCallback(() => {
    window.location.reload();
  }, []);

  useEffect(() => {
    if (isNativeAuthBridge) return;
    void runAppUpdateCheck();

    const checkPendingApkInstallOnResume = async () => {
      if (!Capacitor.isNativePlatform()) return;
      try {
        const consumed = await consumePendingPermissionInstallNative();
        if (consumed.started) {
          setApkReadyToInstall(true);
          setApkDownloadProgress(100);
          setApkDownloadStatus('Installer opened — tap Install to complete update.');
          return;
        }
        const pending = await getPendingApkStatusNative();
        if (pending.ready) {
          setApkReadyToInstall(true);
          if (pending.canInstall) {
            setApkDownloadProgress(100);
            setApkDownloadStatus('Opening Android Package Installer...');
            const retryRes = await retryInstallDownloadedApkNative();
            if (retryRes.started) {
              setApkDownloadStatus('Installer opened — tap Install to complete update.');
            }
          }
        }
      } catch {
        // Non-blocking native resume check
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void runAppUpdateCheck();
        void checkPendingApkInstallOnResume();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let appStateHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      void CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) {
          void runAppUpdateCheck();
          void checkPendingApkInstallOnResume();
        }
      })
        .then((handle) => {
          appStateHandle = handle;
        })
        .catch(() => {});
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (appStateHandle) {
        void appStateHandle.remove().catch(() => {});
      }
    };
  }, [isNativeAuthBridge, runAppUpdateCheck]);

  const triggerDoubleBackExit = useCallback(() => {
    const now = Date.now();
    if (now - lastBackExitAttemptRef.current < 2200) {
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
        exitToastTimerRef.current = null;
      }
      setExitPromptVisible(false);
      lastBackExitAttemptRef.current = 0;
      void CapacitorApp.exitApp().catch(() => {});
      return;
    }

    lastBackExitAttemptRef.current = now;
    setExitPromptVisible(true);
    if (exitToastTimerRef.current !== null) {
      window.clearTimeout(exitToastTimerRef.current);
    }
    exitToastTimerRef.current = window.setTimeout(() => {
      setExitPromptVisible(false);
      exitToastTimerRef.current = null;
    }, 2200);
  }, []);

  handleHardwareBackRef.current = () => {
    if (isNativeAuthBridge) return;

    // 1. Topmost registered modal / child step handler (Order checkout, Alerts, Team modals, History, Sub-screens)
    if (runRegisteredBackHandlers()) {
      return;
    }

    // 2. Respect Auth, Vault Lock, Forced Update & Incomplete Profile gates (do not bypass)
    const isProfileIncomplete = Boolean(
      primaryAdminUser &&
        primaryAdminUser.accountStatus !== 'banned' &&
        !extractIndianMobile10(user.phone)
    );
    if (
      !authReady ||
      authStage !== 'app' ||
      !firebaseUser ||
      (settings.biometricLock && !isVaultUnlocked) ||
      isProfileIncomplete
    ) {
      triggerDoubleBackExit();
      return;
    }

    // 3. Fallback cleanup for top-level App modals
    if (heldModalOpen) {
      setHeldModalOpen(false);
      return;
    }
    if (dailyGuideOpen) {
      setDailyGuideOpen(false);
      return;
    }
    if (orderCheckOpen) {
      setOrderCheckOpen(false);
      return;
    }
    if (serviceModalOpen) {
      setServiceModalOpen(false);
      return;
    }
    if (notificationsOpen) {
      setNotificationsOpen(false);
      return;
    }
    if (selectedTransaction) {
      setSelectedTransaction(null);
      return;
    }
    if (walletModalKind) {
      setWalletModalKind(null);
      setEditingPaymentMethod(null);
      return;
    }
    if (statusResult) {
      setStatusResult(null);
      setLastRetryAction(null);
      return;
    }

    // 4. Fallback cleanup for full-screen sub-pages
    if (isAdminView) {
      setIsAdminView(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (withdrawalViewOpen) {
      setWithdrawalViewOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (historyViewOpen) {
      setHistoryViewOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (rewardsViewOpen) {
      setRewardsViewOpen(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    // 5. Pop previous tab from navigation stack, or return to Home
    while (tabHistoryRef.current.length > 0) {
      const prevTab = tabHistoryRef.current.pop();
      if (prevTab && prevTab !== activeTab) {
        setActiveTab(prevTab);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }
    }
    if (activeTab !== 'home') {
      setActiveTab('home');
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    // 6. On Home root with nothing open -> confirm exit on second Back press
    triggerDoubleBackExit();
  };

  useEffect(() => {
    if (!Capacitor.isNativePlatform() || isNativeAuthBridge) return;
    let backHandle: { remove: () => Promise<void> } | null = null;
    void CapacitorApp.addListener('backButton', () => {
      handleHardwareBackRef.current();
    })
      .then((handle) => {
        backHandle = handle;
      })
      .catch(() => {});

    return () => {
      if (backHandle) {
        void backHandle.remove().catch(() => {});
      }
      if (exitToastTimerRef.current !== null) {
        window.clearTimeout(exitToastTimerRef.current);
      }
    };
  }, [isNativeAuthBridge]);

  const detectBrowserPublicGeo = useCallback(async (): Promise<{
    ip: string;
    countryCode: string;
    countryName: string;
    city: string;
    region: string;
    location: string;
    isp: string;
    isVpnOrProxy: boolean;
    isDatacenter: boolean;
  } | null> => {
    const fetchWithTimeout = async (url: string, ms = 3500) => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), ms);
      try {
        const res = await fetch(url, { cache: 'no-store', signal: controller.signal });
        if (!res.ok) return null;
        return await res.json();
      } catch {
        return null;
      } finally {
        window.clearTimeout(timer);
      }
    };

    // 1. Primary browser lookup: ipwho.is (HTTPS, CORS-friendly, sees user's REAL IP)
    const who = await fetchWithTimeout('https://ipwho.is/', 3500);
    if (who && who.success !== false && who.ip && who.country_code) {
      const ip = String(who.ip).trim();
      const countryCode = String(who.country_code).trim().toUpperCase();
      const countryName = String(who.country || (countryCode === 'IN' ? 'India' : countryCode)).trim();
      const city = String(who.city || '').trim();
      const region = String(who.region || '').trim();
      const sec = who.security || {};
      return {
        ip,
        countryCode,
        countryName,
        city,
        region,
        location: formatGeoLocation(city, region, countryName),
        isp: String(who.connection?.isp || who.connection?.org || '').trim(),
        isVpnOrProxy: Boolean(sec.vpn || sec.proxy || sec.tor || sec.anonymous),
        isDatacenter: Boolean(sec.hosting),
      };
    }

    // 2. Fallback browser lookup: get.geojs.io
    const geoJs = await fetchWithTimeout('https://get.geojs.io/v1/ip/geo.json', 3500);
    if (geoJs && geoJs.ip && geoJs.country_code) {
      const ip = String(geoJs.ip).trim();
      const countryCode = String(geoJs.country_code).trim().toUpperCase();
      const countryName = String(geoJs.country || (countryCode === 'IN' ? 'India' : countryCode)).trim();
      const city = String(geoJs.city || '').trim();
      const region = String(geoJs.region || '').trim();
      return {
        ip,
        countryCode,
        countryName,
        city,
        region,
        location: formatGeoLocation(city, region, countryName),
        isp: String(geoJs.organization_name || geoJs.organization || '').trim(),
        isVpnOrProxy: false,
        isDatacenter: false,
      };
    }

    return null;
  }, []);

  const verifyNetworkAccess = useCallback(async () => {
    setCheckingNetwork(true);
    try {
      const qs = new URLSearchParams();
      let hasSimulation = false;
      if (typeof window !== 'undefined') {
        const current = new URLSearchParams(window.location.search);
        const simCountry = current.get('simulateCountry');
        const simVpn = current.get('simulateVpn');
        if (simCountry) {
          qs.set('simulateCountry', simCountry);
          hasSimulation = true;
        }
        if (simVpn) {
          qs.set('simulateVpn', simVpn);
          hasSimulation = true;
        }
      }

      const browserGeo = hasSimulation ? null : await detectBrowserPublicGeo();
      if (browserGeo && isValidPublicIp(browserGeo.ip)) {
        qs.set('clientIp', browserGeo.ip);
      }

      const queryStr = qs.toString() ? `?${qs.toString()}` : '';
      let decision: NetworkAccessDecision | null = null;

      try {
        const res = await fetch(`/api/security/network-check${queryStr}`, {
          cache: 'no-store',
        });
        const data = await res.json().catch(() => null);
        if (data && typeof data === 'object' && 'allowed' in data) {
          decision = evaluateNetworkAccess(data);
        }
      } catch {
        decision = null;
      }

      // If server returned pure local-dev placeholder or was unreachable (static APK), use real browser geo
      if (
        browserGeo &&
        (!decision ||
          (decision.isLocalDev && !isValidPublicIp(decision.ip)) ||
          (decision.countryCode === 'XX' && browserGeo.countryCode !== 'XX'))
      ) {
        decision = evaluateNetworkAccess({
          ip: browserGeo.ip,
          countryCode: browserGeo.countryCode,
          countryName: browserGeo.countryName,
          city: browserGeo.city || undefined,
          region: browserGeo.region || undefined,
          location: browserGeo.location,
          isIndia: browserGeo.countryCode === 'IN',
          isVpnOrProxy: browserGeo.isVpnOrProxy,
          isDatacenter: browserGeo.isDatacenter,
          allowed:
            browserGeo.countryCode === 'IN' &&
            !browserGeo.isVpnOrProxy &&
            !browserGeo.isDatacenter,
          isp: browserGeo.isp || undefined,
          checkedAt: new Date().toISOString(),
        });
      }

      if (!decision) {
        decision = evaluateNetworkAccess(null);
      }

      verifiedNetworkRef.current = decision;
      setNetworkDecision(decision);
    } finally {
      setCheckingNetwork(false);
    }
  }, [detectBrowserPublicGeo]);

  useEffect(() => {
    if (isNativeAuthBridge) return;
    void verifyNetworkAccess();
  }, [verifyNetworkAccess]);

  // Keep signed-in user's real IP, city/state/country, and ISP synced in Firestore for Admin Panel accuracy
  useEffect(() => {
    if (!firebaseUser || !networkDecision || !networkDecision.allowed) return;
    if (!isValidPublicIp(networkDecision.ip) || networkDecision.isLocalDev) return;
    const realLocation =
      networkDecision.location ||
      formatGeoLocation(
        networkDecision.city,
        networkDecision.region,
        networkDecision.countryName
      );
    const realIsp = networkDecision.isp || 'Broadband ISP';
    const realCc = networkDecision.countryCode || 'IN';
    if (
      primaryAdminUser &&
      primaryAdminUser.ipAddress === networkDecision.ip &&
      primaryAdminUser.locationLabel === realLocation &&
      primaryAdminUser.ispName === realIsp &&
      primaryAdminUser.networkCountryCode === realCc
    ) {
      return;
    }
    void updateDoc(doc(db, 'users', firebaseUser.uid), {
      ipAddress: networkDecision.ip.slice(0, 64),
      locationLabel: realLocation.slice(0, 160),
      ispName: realIsp.slice(0, 120),
      networkCountryCode: realCc.slice(0, 8),
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking geo sync
    });
  }, [
    firebaseUser,
    networkDecision,
    primaryAdminUser?.ipAddress,
    primaryAdminUser?.ispName,
    primaryAdminUser?.locationLabel,
    primaryAdminUser?.networkCountryCode,
  ]);

  // Listen to real Firebase Authentication state
  useEffect(() => {
    if (isNativeAuthBridge) return;
    void getRedirectResult(auth).catch(() => {
      // Ignore redirect cancellation or stale state
    });
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setFirebaseUser(null);
        resetUserScopedState();
        setAuthStage((prev) => (prev === 'app' ? 'auth' : prev));
        setAuthReady(true);
        return;
      }

      if (!nextUser.emailVerified || !nextUser.email) {
        await signOut(auth);
        setFirebaseUser(null);
        resetUserScopedState();
        setAuthStage('auth');
        setAuthReady(true);
        return;
      }

      setFirebaseUser(nextUser);

      // Resolve Admin privilege via bootstrap email or /admins/{uid}
      let nextIsAdmin =
        nextUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
      if (!nextIsAdmin) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
          nextIsAdmin = adminDoc.exists();
        } catch {
          nextIsAdmin = false;
        }
      }
      setIsAdmin(nextIsAdmin);
      if (nextIsAdmin && initialAdminParam) {
        setIsAdminView(true);
      }

      // Bootstrap or update /users/{uid} with REAL verified network & Google profile info
      let netDecision = verifiedNetworkRef.current;
      if (!netDecision || !isValidPublicIp(netDecision.ip)) {
        const bg = await detectBrowserPublicGeo();
        const ipParam = bg && isValidPublicIp(bg.ip) ? `?clientIp=${encodeURIComponent(bg.ip)}` : '';
        try {
          const netRes = await fetch(`/api/security/network-check${ipParam}`, {
            cache: 'no-store',
          });
          if (netRes.ok) {
            const netJson = await netRes.json();
            netDecision = evaluateNetworkAccess(netJson);
          }
        } catch {
          // fallback below
        }
        if (bg && (!netDecision || !isValidPublicIp(netDecision.ip))) {
          netDecision = evaluateNetworkAccess({
            ip: bg.ip,
            countryCode: bg.countryCode,
            countryName: bg.countryName,
            city: bg.city || undefined,
            region: bg.region || undefined,
            location: bg.location,
            isIndia: bg.countryCode === 'IN',
            isVpnOrProxy: bg.isVpnOrProxy,
            isDatacenter: bg.isDatacenter,
            allowed: bg.countryCode === 'IN' && !bg.isVpnOrProxy && !bg.isDatacenter,
            isp: bg.isp || undefined,
            checkedAt: new Date().toISOString(),
          });
        }
        if (netDecision) {
          verifiedNetworkRef.current = netDecision;
        }
      }

      let sessionIp = (netDecision?.ip && netDecision.ip !== 'unknown' ? netDecision.ip : '0.0.0.0').slice(0, 64);
      let sessionLocation = (
        netDecision?.location ||
        formatGeoLocation(netDecision?.city, netDecision?.region, netDecision?.countryName) ||
        'Unknown'
      ).slice(0, 160);
      let sessionIsp = (netDecision?.isp || 'Broadband ISP').slice(0, 120);
      let sessionCountryCode = (netDecision?.countryCode || 'IN').slice(0, 8);
      let sessionIsLocalDev = Boolean(netDecision?.isLocalDev);

      if (!isValidPublicIp(sessionIp)) {
        try {
          const ipRes = await fetch('/api/session/ip', { cache: 'no-store' });
          if (ipRes.ok) {
            const ipJson = await ipRes.json();
            if (ipJson?.ip) sessionIp = String(ipJson.ip).slice(0, 64);
            if (ipJson?.location && ipJson.location !== 'Unknown') {
              sessionLocation = String(ipJson.location).slice(0, 160);
            }
            if (ipJson?.isp && ipJson.isp !== 'Unknown ISP') {
              sessionIsp = String(ipJson.isp).slice(0, 120);
            }
            if (ipJson?.countryCode && ipJson.countryCode !== 'XX') {
              sessionCountryCode = String(ipJson.countryCode).slice(0, 8);
            }
          }
        } catch {
          // Non-blocking fallback
        }
      }

      const displayName = (nextUser.displayName || nextUser.email.split('@')[0] || 'BroPay Member')
        .trim()
        .slice(0, 120);
      const initials = deriveInitials(displayName, nextUser.email);
      const phone = (nextUser.phoneNumber || '').slice(0, 32);
      const upiId = deriveUpiHandle(nextUser.email, nextUser.uid);
      const photoURL = nextUser.photoURL ? nextUser.photoURL.slice(0, 512) : undefined;
      const deviceInfo = detectDeviceInfo().slice(0, 160);
      const lastActive = `${formatTodayDateLabel()} · ${formatTimeNowLabel()}`;
      const deviceId = await getOrCreateDeviceId();
      const ipKey = toIpLockKey(sessionIp);
      const isBootstrapAdmin =
        nextUser.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL || nextIsAdmin;

      const userRef = doc(db, 'users', nextUser.uid);
      try {
        const existingSnap = await getDoc(userRef);
        if (!existingSnap.exists()) {
          // 1. Enforce strict one account per device ID
          if (!isBootstrapAdmin) {
            try {
              const lockSnap = await getDoc(doc(db, 'deviceLocks', deviceId));
              if (lockSnap.exists()) {
                const lockData = lockSnap.data();
                const sameAccount = isSameAccountForDeviceLock({
                  boundUid: lockData?.boundUid,
                  boundEmail: lockData?.boundEmail,
                  candidateUid: nextUser.uid,
                  candidateEmail: nextUser.email,
                });
                if (!sameAccount) {
                  setBannedAuthNotice(
                    buildDeviceConflictMessage(String(lockData?.boundEmail || 'your existing account'))
                  );
                  await signOut(auth);
                  try {
                    window.localStorage.removeItem('bropay_has_session');
                  } catch {
                    // ignore
                  }
                  setFirebaseUser(null);
                  resetUserScopedState();
                  setAuthStage('auth');
                  setAuthReady(true);
                  return;
                }
              }
            } catch {
              // If deviceLocks cannot be read before rules deploy, continue cautiously
            }
          }

          // 2. Check IP lock for suspicious duplicate registration (non-local IPs only)
          let duplicateIpSuspicious = false;
          let existingIpLockData: Record<string, unknown> | null = null;
          if (!isBootstrapAdmin && !sessionIsLocalDev && sessionIp !== '0.0.0.0') {
            try {
              const ipSnap = await getDoc(doc(db, 'ipLocks', ipKey));
              if (ipSnap.exists()) {
                const ipData = ipSnap.data();
                existingIpLockData = ipData;
                const sameIpAccount = isSameAccountForDeviceLock({
                  boundUid: typeof ipData?.boundUid === 'string' ? ipData.boundUid : undefined,
                  boundEmail: typeof ipData?.boundEmail === 'string' ? ipData.boundEmail : undefined,
                  candidateUid: nextUser.uid,
                  candidateEmail: nextUser.email,
                });
                if (!sameIpAccount) {
                  duplicateIpSuspicious = true;
                }
              }
            } catch {
              // ignore if rules pending
            }
          }

          const memberSince = formatMemberSinceLabel();
          const joinedDate = formatTodayDateLabel();
          const welcomeOfferExpiresAt = Date.now() + NEW_USER_BOOST_WINDOW_MS;
          const scratchRewardAmount = duplicateIpSuspicious
            ? 0
            : generateWelcomeScratchReward();

          await setDoc(
            userRef,
            stripUndefined({
              id: nextUser.uid,
              name: displayName,
              email: nextUser.email,
              initials,
              phone,
              upiId,
              photoURL,
              memberSince,
              authProvider: 'Google',
              accountStatus: duplicateIpSuspicious ? 'blocked' : 'active',
              statusReason: duplicateIpSuspicious
                ? 'Suspicious duplicate registration detected from the same IP address.'
                : undefined,
              walletFrozen: duplicateIpSuspicious,
              walletBalanceInr: 0,
              usdtBalance: 0,
              ipAddress: sessionIp,
              locationLabel: sessionLocation,
              ispName: sessionIsp,
              deviceInfo,
              registeredDeviceId: deviceId,
              registeredIp: sessionIp,
              networkCountryCode: sessionCountryCode,
              lastActive,
              joinedDate,
              riskTier: duplicateIpSuspicious ? 'Watchlist' : 'Standard',
              firstBuyClaimed: false,
              botBound: false,
              channelJoined: false,
              redeemedPoints: 0,
              welcomeOfferExpiresAt,
              welcomeScratchCardAmountInr: scratchRewardAmount,
              welcomeScratchCardClaimed: false,
              referralFirstOrderRewarded: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );

          // Bind persistent device lock & IP lock
          try {
            const devLockRef = doc(db, 'deviceLocks', deviceId);
            const devLockSnap = await getDoc(devLockRef);
            if (!devLockSnap.exists()) {
              await setDoc(devLockRef, {
                id: deviceId,
                boundUid: nextUser.uid,
                boundEmail: nextUser.email.toLowerCase(),
                boundName: displayName,
                registeredIp: sessionIp,
                deviceInfo,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking lock write
          }

          try {
            const ipLockRef = doc(db, 'ipLocks', ipKey);
            if (!existingIpLockData) {
              await setDoc(ipLockRef, {
                id: ipKey,
                ipAddress: sessionIp,
                boundUid: nextUser.uid,
                boundEmail: nextUser.email.toLowerCase(),
                accountCount: 1,
                flagged: false,
                lastSeenAt: lastActive,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else {
              await updateDoc(ipLockRef, {
                accountCount: Number(existingIpLockData.accountCount ?? 1) + 1,
                flagged: true,
                lastSeenAt: lastActive,
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking IP lock write
          }

          if (duplicateIpSuspicious) {
            setBannedAuthNotice(
              'Suspicious duplicate account detected on this IP address. Your new account has been automatically blocked pending admin review.'
            );
            await signOut(auth);
            try {
              window.localStorage.removeItem('bropay_has_session');
            } catch {
              // ignore
            }
            setFirebaseUser(null);
            resetUserScopedState();
            setAuthStage('auth');
            setAuthReady(true);
            return;
          }

          // Pop up the animated Welcome Scratch Card (random surprise reward) immediately!
          autoShownScratchUidRef.current = nextUser.uid;
          setWelcomeScratchOpen(true);

          try {
            const welcomeNotifId = makeDocId('notif');
            await setDoc(doc(db, 'users', nextUser.uid, 'notifications', welcomeNotifId), {
              id: welcomeNotifId,
              userId: nextUser.uid,
              title: 'Welcome Scratch Card Unlocked!',
              message:
                'Scratch your welcome card to reveal a surprise instant cash gift. Withdraw immediately to Bank Account or UPI with zero minimum!',
              timeAgo: formatTimeNowLabel(),
              category: 'promo',
              read: false,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } catch {
            // Non-blocking welcome notification
          }
        } else {
          const existingData = existingSnap.data();
          if (
            isBootstrapAdmin &&
            (existingData?.accountStatus === 'banned' ||
              existingData?.accountStatus === 'blocked' ||
              existingData?.walletFrozen === true)
          ) {
            try {
              await updateDoc(userRef, {
                accountStatus: 'active',
                walletFrozen: false,
                riskTier: 'Standard',
                statusReason: deleteField(),
                updatedAt: serverTimestamp(),
              });
            } catch {
              // Retry handled by real-time snapshot listener
            }
            setBannedAuthNotice('');
          } else if (existingData?.accountStatus === 'banned' || existingData?.accountStatus === 'blocked') {
            setBannedAuthNotice(
              existingData?.accountStatus === 'blocked'
                ? String(
                    existingData?.statusReason ||
                      'Your account has been blocked for suspicious activity. Contact support.'
                  )
                : BANNED_ACCOUNT_MESSAGE
            );
            await signOut(auth);
            try {
              window.localStorage.removeItem('bropay_has_session');
            } catch {
              // ignore
            }
            setFirebaseUser(null);
            resetUserScopedState();
            setAuthStage('auth');
            setAuthReady(true);
            return;
          }
          if (existingData?.accountStatus === 'active') {
            // Ensure device lock stays registered for existing users
            if (!isBootstrapAdmin) {
              try {
                const devLockRef = doc(db, 'deviceLocks', deviceId);
                const devLockSnap = await getDoc(devLockRef);
                if (!devLockSnap.exists()) {
                  await setDoc(devLockRef, {
                    id: deviceId,
                    boundUid: nextUser.uid,
                    boundEmail: nextUser.email.toLowerCase(),
                    boundName: existingData.name || displayName,
                    registeredIp: sessionIp,
                    deviceInfo,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                } else {
                  const ld = devLockSnap.data();
                  const sameAccount = isSameAccountForDeviceLock({
                    boundUid: ld?.boundUid,
                    boundEmail: ld?.boundEmail,
                    candidateUid: nextUser.uid,
                    candidateEmail: nextUser.email,
                  });
                  if (!sameAccount) {
                    setBannedAuthNotice(
                      buildDeviceConflictMessage(String(ld?.boundEmail || 'your existing account'))
                    );
                    await signOut(auth);
                    try {
                      window.localStorage.removeItem('bropay_has_session');
                    } catch {
                      // ignore
                    }
                    setFirebaseUser(null);
                    resetUserScopedState();
                    setAuthStage('auth');
                    setAuthReady(true);
                    return;
                  }
                }
              } catch {
                // ignore if rules pending
              }
            }

            if (
              existingData.welcomeScratchCardClaimed === false &&
              isValidWelcomeScratchReward(existingData.welcomeScratchCardAmountInr) &&
              autoShownScratchUidRef.current !== nextUser.uid
            ) {
              autoShownScratchUidRef.current = nextUser.uid;
              setWelcomeScratchOpen(true);
            }

            await updateDoc(
              userRef,
              stripUndefined({
                name: String(existingData.name || displayName).trim().slice(0, 120) || displayName,
                initials: String(existingData.initials || initials).trim().slice(0, 4).toUpperCase() || initials,
                phone: String(existingData.phone ?? phone).trim().slice(0, 32),
                upiId: String(existingData.upiId || upiId).trim().slice(0, 120) || upiId,
                photoURL,
                ipAddress: sessionIp,
                locationLabel: sessionLocation,
                ispName: sessionIsp,
                networkCountryCode: sessionCountryCode,
                deviceInfo,
                lastActive: lastActive.slice(0, 64),
                ...(isBootstrapAdmin && existingData.walletFrozen === true
                  ? { accountStatus: 'active', walletFrozen: false, riskTier: 'Standard' }
                  : {}),
                welcomeOfferExpiresAt:
                  existingData.welcomeOfferExpiresAt === undefined
                    ? Date.now() + NEW_USER_BOOST_WINDOW_MS
                    : undefined,
                updatedAt: serverTimestamp(),
              })
            );
          }
        }
      } catch (err) {
        console.error(`User profile sync error (users/${nextUser.uid}):`, err);
      }

      // Register user's @bropay handle / phone in /recipientLookups for P2P security verification
      try {
        const lookupEntries = buildUserLookupEntries({
          upiId,
          phone,
        });
        for (const entry of lookupEntries) {
          const lkRef = doc(db, 'recipientLookups', entry.lookupId);
          try {
            const lkSnap = await getDoc(lkRef);
            if (!lkSnap.exists()) {
              await setDoc(lkRef, {
                id: entry.lookupId,
                userId: nextUser.uid,
                displayName,
                initials,
                handleLabel: entry.handleLabel,
                matchType: entry.matchType,
                active: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            } else if (lkSnap.data()?.userId === nextUser.uid) {
              await updateDoc(lkRef, {
                displayName,
                initials,
                handleLabel: entry.handleLabel,
                active: true,
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking per-entry lookup sync
          }
        }
      } catch {
        // Non-blocking lookup sync
      }

      // Register user's unique referral code in /referralCodes/{code}
      try {
        const myRefCode = generateReferralCode(displayName);
        const refCodeDoc = doc(db, 'referralCodes', myRefCode);
        const refSnap = await getDoc(refCodeDoc);
        if (!refSnap.exists()) {
          await setDoc(refCodeDoc, {
            id: myRefCode,
            userId: nextUser.uid,
            code: myRefCode,
            displayName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch {
        // Non-blocking referral code registration
      }

      try {
        window.localStorage.setItem('bropay_has_session', 'true');
      } catch {
        // ignore storage errors
      }
      setBannedAuthNotice(null);
      setAuthStage('app');
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, [initialAdminParam, resetUserScopedState]);

  // Real-time Firestore subscriptions scoped to authenticated user (and admin collections when isAdmin)
  useEffect(() => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const uid = firebaseUser.uid;
    const unsubs: (() => void)[] = [];

    // 1. Own user document
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (!snap.exists()) return;
          const d = snap.data();
          const isPrimaryAdminSession =
            (firebaseUser.email || '').trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL ||
            String(d.email ?? '').trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL;
          if (
            isPrimaryAdminSession &&
            (d.accountStatus === 'banned' || d.accountStatus === 'blocked' || d.walletFrozen === true)
          ) {
            void updateDoc(doc(db, 'users', uid), {
              accountStatus: 'active',
              walletFrozen: false,
              riskTier: 'Standard',
              statusReason: deleteField(),
              updatedAt: serverTimestamp(),
            }).catch(() => {});
            setBannedAuthNotice('');
          } else if (d.accountStatus === 'banned' || d.accountStatus === 'blocked') {
            setBannedAuthNotice(
              d.accountStatus === 'blocked'
                ? String(
                    d.statusReason ||
                      'Your account has been blocked for suspicious activity. Contact support.'
                  )
                : BANNED_ACCOUNT_MESSAGE
            );
            try {
              window.localStorage.removeItem('bropay_has_session');
            } catch {
              // ignore
            }
            resetUserScopedState();
            setAuthStage('auth');
            void signOut(auth);
            return;
          }
          const dailyCount =
            d.dailyWithdrawalCountLimit !== undefined && Number(d.dailyWithdrawalCountLimit) > 0
              ? Number(d.dailyWithdrawalCountLimit)
              : undefined;
          const dailyAmount =
            d.dailyWithdrawalAmountLimit !== undefined && Number(d.dailyWithdrawalAmountLimit) > 0
              ? Number(d.dailyWithdrawalAmountLimit)
              : undefined;

          if (typeof d.securityPin === 'string' && /^\d{4}$/.test(d.securityPin)) {
            setCustomVaultPin(d.securityPin, uid);
          }

          setUser({
            id: d.id,
            name: d.name,
            email: d.email,
            initials: d.initials,
            phone: d.phone ?? '',
            upiId: d.upiId,
            photoURL: d.photoURL,
            memberSince: d.memberSince ?? '',
            authProvider: 'Google',
            dailyWithdrawalCountLimit: dailyCount,
            dailyWithdrawalAmountLimit: dailyAmount,
            withdrawalRuleNote: d.withdrawalRuleNote,
            welcomeOfferExpiresAt:
              typeof d.welcomeOfferExpiresAt === 'number'
                ? d.welcomeOfferExpiresAt
                : undefined,
            dailyCheckInDate: d.dailyCheckInDate,
            dailyCheckInStreak:
              typeof d.dailyCheckInStreak === 'number' ? d.dailyCheckInStreak : undefined,
            claimedOrderMilestonesDate: d.claimedOrderMilestonesDate,
            claimedOrderMilestonesCount:
              typeof d.claimedOrderMilestonesCount === 'number'
                ? d.claimedOrderMilestonesCount
                : undefined,
            referredByCode: d.referredByCode,
            referredByUserId: d.referredByUserId,
            referralFirstOrderRewarded: Boolean(d.referralFirstOrderRewarded),
            securityPin: typeof d.securityPin === 'string' ? d.securityPin : undefined,
            welcomeScratchCardAmountInr:
              typeof d.welcomeScratchCardAmountInr === 'number'
                ? d.welcomeScratchCardAmountInr
                : undefined,
            welcomeScratchCardClaimed: Boolean(d.welcomeScratchCardClaimed),
            welcomeScratchCardClaimedAt: d.welcomeScratchCardClaimedAt,
            registeredDeviceId: d.registeredDeviceId,
            registeredIp: d.registeredIp,
            networkCountryCode: d.networkCountryCode,
          });
          setWalletBalance(Number(d.walletBalanceInr ?? 0));
          setFirstBuyClaimed(Boolean(d.firstBuyClaimed));
          setRedeemedPoints(Number(d.redeemedPoints ?? 0));
          setPrimaryAdminUser({
            id: d.id,
            name: d.name,
            email: d.email,
            initials: d.initials,
            phone: d.phone ?? '',
            upiId: d.upiId,
            photoURL: d.photoURL,
            accountStatus: d.accountStatus ?? 'active',
            statusReason: d.statusReason,
            walletFrozen: Boolean(d.walletFrozen),
            walletBalanceInr: Number(d.walletBalanceInr ?? 0),
            ipAddress: d.ipAddress ?? '',
            locationLabel: d.locationLabel ?? '',
            ispName: d.ispName ?? '',
            deviceInfo: d.deviceInfo ?? '',
            lastActive: d.lastActive ?? '',
            joinedDate: d.joinedDate ?? '',
            riskTier: d.riskTier ?? 'Standard',
            dailyWithdrawalCountLimit: dailyCount,
            dailyWithdrawalAmountLimit: dailyAmount,
            withdrawalRuleNote: d.withdrawalRuleNote,
            referredByUserId: d.referredByUserId,
            referredByCode: d.referredByCode,
            referralFirstOrderRewarded: Boolean(d.referralFirstOrderRewarded),
            securityPin: typeof d.securityPin === 'string' ? d.securityPin : undefined,
            welcomeScratchCardAmountInr:
              typeof d.welcomeScratchCardAmountInr === 'number'
                ? d.welcomeScratchCardAmountInr
                : undefined,
            welcomeScratchCardClaimed: Boolean(d.welcomeScratchCardClaimed),
            registeredDeviceId: d.registeredDeviceId,
            registeredIp: d.registeredIp,
            networkCountryCode: d.networkCountryCode,
            isPrimarySessionUser: true,
          });
        },
        (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
      )
    );

    // 2. Transactions
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'transactions'), orderBy('createdAt', 'desc')),
        (snap) => {
          setTransactions(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                referenceId: d.referenceId,
                title: d.title,
                subtitle: d.subtitle,
                type: d.type,
                amount: Number(d.amount ?? 0),
                status: d.status,
                timestamp: d.timestamp,
                dateLabel: d.dateLabel,
                paymentMethod: d.paymentMethod,
                counterparty: d.counterparty,
                note: d.note,
                orderCode: d.orderCode,
                utr: d.utr,
                feeInr: d.feeInr !== undefined ? Number(d.feeInr) : undefined,
                categoryTag: d.categoryTag,
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/transactions`)
      )
    );

    // 3. Holdings
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'holdings'),
        (snap) => {
          const list: ActiveInvestment[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              planId: d.planId,
              planName: d.planName,
              category: d.category,
              investedAmount: Number(d.investedAmount ?? 0),
              currentValue: Number(d.currentValue ?? 0),
              roiPct: Number(d.roiPct ?? 0),
              startDate: d.startDate,
              maturityDate: d.maturityDate,
              dayChangeAmount: Number(d.dayChangeAmount ?? 0),
              risk: d.risk,
              units: d.units !== undefined ? Number(d.units) : undefined,
            };
          });
          setHoldings(list);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/holdings`)
      )
    );

    // 4. Payment Methods
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'paymentMethods'),
        (snap) => {
          setPaymentMethods(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                kind: d.kind,
                label: d.label,
                identifier: d.identifier,
                isPrimary: Boolean(d.isPrimary),
                provider: d.provider,
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/paymentMethods`)
      )
    );

    // 5. Linked UPI Accounts
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'linkedUpiAccounts'),
        (snap) => {
          const list = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              upiId: d.upiId,
              holderName: d.holderName,
              provider: d.provider,
              isDefault: Boolean(d.isDefault),
              addedAt: d.addedAt,
              _ms: toMillis(d.createdAt),
            };
          });
          list.sort((a, b) => b._ms - a._ms);
          setLinkedUpiAccounts(list.map(({ _ms: _, ...rest }) => rest));
        },
        (err) =>
          handleFirestoreError(
            err,
            OperationType.LIST,
            `users/${uid}/linkedUpiAccounts`
          )
      )
    );

    // 6. Price Alerts
    unsubs.push(
      onSnapshot(
        collection(db, 'users', uid, 'priceAlerts'),
        (snap) => {
          const list = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              planId: d.planId,
              planName: d.planName,
              metric: d.metric,
              direction: d.direction,
              threshold: Number(d.threshold ?? 0),
              status: d.status,
              createdAt: d.createdAtLabel ?? 'Just now',
              triggeredAt: d.triggeredAt,
              triggeredValue:
                d.triggeredValue !== undefined ? Number(d.triggeredValue) : undefined,
              _ms: toMillis(d.createdAt),
            };
          });
          list.sort((a, b) => b._ms - a._ms);
          setPriceAlerts(list.map(({ _ms: _, ...rest }) => rest));
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/priceAlerts`)
      )
    );

    // 7. Notifications (+ real Android/browser system notification bar dispatch)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'notifications'), orderBy('createdAt', 'desc')),
        (snap) => {
          const items: NotificationItem[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: d.title,
              message: d.message,
              timeAgo: d.timeAgo,
              category: d.category,
              read: Boolean(d.read),
            };
          });
          if (seenNotificationIdsRef.current === null) {
            seenNotificationIdsRef.current = new Set(items.map((n) => n.id));
          } else {
            for (const item of items) {
              if (!seenNotificationIdsRef.current.has(item.id)) {
                seenNotificationIdsRef.current.add(item.id);
                if (!item.read && pushAlertsEnabledRef.current) {
                  const channel =
                    item.category === 'promo' || item.category === 'investment'
                      ? 'rewards'
                      : 'transactions';
                  void dispatchSystemNotification({
                    id: item.id,
                    title: item.title,
                    body: item.message,
                    channel,
                  });
                }
              }
            }
          }
          setNotifications(items);
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/notifications`)
      )
    );

    // 8. Referrals
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'referrals'), orderBy('createdAt', 'desc')),
        (snap) => {
          setReferrals(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                friendName: d.friendName,
                friendEmail: d.friendEmail,
                status: d.status,
                pointsAwarded: Number(d.pointsAwarded ?? 0),
                createdAt: d.createdAtLabel ?? 'Just now',
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/referrals`)
      )
    );

    // 8b. Referral Payouts (verified team commission ledger)
    unsubs.push(
      onSnapshot(
        query(collection(db, 'referralPayouts'), where('referrerId', '==', uid)),
        (snap) => {
          const rows = snap.docs
            .map((docSnap) => {
              const d = docSnap.data();
              const ms = toMillis(d.createdAt);
              const createdAtLabel =
                typeof d.createdAtLabel === 'string' && d.createdAtLabel
                  ? d.createdAtLabel
                  : ms > 0
                  ? new Date(ms).toLocaleDateString('en-GB', {
                      day: '2-digit',
                      month: 'short',
                    })
                  : 'Verified';
              return {
                id: docSnap.id,
                referenceId: String(d.referenceId ?? docSnap.id),
                buyerId: String(d.buyerId ?? ''),
                buyerName: String(d.buyerName ?? 'BroPay Member'),
                referrerId: String(d.referrerId ?? uid),
                orderCode: String(d.orderCode ?? ''),
                orderAmountInr: Number(d.orderAmountInr ?? 0),
                flatBonusInr: Number(d.flatBonusInr ?? 0),
                percentCommissionInr: Number(d.percentCommissionInr ?? 0),
                totalCommissionInr: Number(d.totalCommissionInr ?? 0),
                isFirstOrder: Boolean(d.isFirstOrder),
                createdAtLabel,
                createdAtMs: ms,
              };
            })
            .sort((a, b) => b.createdAtMs - a.createdAtMs)
            .map(({ createdAtMs: _, ...rest }) => rest);
          setReferralPayouts(rows);
        },
        (err) => {
          if (isPermissionDeniedError(err)) {
            setReferralPayouts([]);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'referralPayouts');
        }
      )
    );

    // 9. Rewards History
    unsubs.push(
      onSnapshot(
        query(collection(db, 'users', uid, 'rewards'), orderBy('createdAt', 'desc')),
        (snap) => {
          setRewardHistory(
            snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                title: d.title,
                category: d.category,
                amountInr: Number(d.amountInr ?? 0),
                timestamp: d.timestamp,
              };
            })
          );
        },
        (err) =>
          handleFirestoreError(err, OperationType.LIST, `users/${uid}/rewards`)
      )
    );

    // 10. Settlement UPI Pool (all verified users can read; admin seeds once if empty)
    unsubs.push(
      onSnapshot(
        collection(db, 'upiPool'),
        async (snap) => {
          if (snap.empty) {
            if (isAdmin && !poolSeededRef.current) {
              poolSeededRef.current = true;
              try {
                const batch = writeBatch(db);
                for (const p of UPI_POOL) {
                  batch.set(doc(db, 'upiPool', p.id), {
                    ...p,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                  });
                }
                await batch.commit();
              } catch (err) {
                handleFirestoreError(err, OperationType.WRITE, 'upiPool');
              }
            }
            setUpiPool(UPI_POOL);
            return;
          }
          const loaded: PoolUpiAccount[] = snap.docs.map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              vpa: d.vpa,
              payeeName: d.payeeName,
              bankName: d.bankName,
              poolCode: d.poolCode,
              active: Boolean(d.active),
              dailyLimitInr: Number(d.dailyLimitInr ?? 500000),
              collectedInr: Number(d.collectedInr ?? 0),
              txnCount: Number(d.txnCount ?? 0),
            };
          });
          setUpiPool(loaded);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'upiPool')
      )
    );

    // 11. Order Requests (Admin reads all; member reads only their own without composite index)
    const ordersQuery = isAdmin
      ? query(collection(db, 'orderRequests'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'orderRequests'), where('userId', '==', uid));

    unsubs.push(
      onSnapshot(
        ordersQuery,
        (snap) => {
          const orderRows: (AdminOrderRequest & { _ms: number })[] = [];
          const wdRows: (AdminWithdrawalRequest & { _ms: number })[] = [];

          for (const docSnap of snap.docs) {
            const d = docSnap.data();
            const ms = toMillis(d.createdAt);
            if (d.order?.category === 'WITHDRAWAL') {
              const rawKind = d.order?.shortName;
              const methodKind: 'upi' | 'bank' | 'card' =
                rawKind === 'upi' || rawKind === 'bank' || rawKind === 'card'
                  ? rawKind
                  : 'bank';
              wdRows.push({
                id: docSnap.id,
                referenceId: d.referenceId,
                transactionId: d.transactionId,
                userId: d.userId,
                userName: d.userName,
                userEmail: d.userEmail,
                userPhone: d.userPhone ?? '',
                userIp: d.userIp ?? '',
                userLocation: d.userLocation ?? '',
                amount: Number(d.order?.amount ?? 0),
                paymentMethodId: String(d.order?.planId ?? ''),
                methodKind,
                methodLabel: String(d.poolBankName || d.order?.planName || 'Primary Method'),
                methodIdentifier: String(d.poolUpiVpa || ''),
                methodProvider: String(d.upiAppName || d.order?.traderHandle || 'Bank'),
                status: d.status,
                submittedAt: d.submittedAt,
                reviewedAt: d.reviewedAt,
                rejectionReason: d.rejectionReason,
                storageCollection: 'orderRequests',
                _ms: ms,
              });
            } else {
              orderRows.push({
                id: docSnap.id,
                referenceId: String(d.referenceId ?? docSnap.id),
                transactionId: d.transactionId,
                userId: String(d.userId ?? ''),
                userName: String(d.userName ?? 'BroPay Member'),
                userEmail: String(d.userEmail ?? ''),
                userPhone: String(d.userPhone ?? ''),
                userIp: String(d.userIp ?? ''),
                userLocation: String(d.userLocation ?? ''),
                order: (d.order ?? {
                  id: docSnap.id,
                  orderCode: String(d.referenceId ?? 'ORDER'),
                  orderType: 'INR',
                  planId: '',
                  planName: 'INR Order',
                  shortName: 'INR',
                  category: 'INR',
                  side: 'BUY',
                  amount: 0,
                  platformFeeInr: 0,
                  totalPayableInr: 0,
                  roiPct: 0,
                  traderHandle: '',
                  ageSeconds: 0,
                }) as LiveOrder,
                upiAppName: String(d.upiAppName ?? 'UPI'),
                poolUpiVpa: String(d.poolUpiVpa ?? ''),
                poolBankName: String(d.poolBankName ?? ''),
                utr: String(d.utr ?? ''),
                receiptFileName: String(d.receiptFileName ?? 'No receipt'),
                receiptDataUrl: d.receiptDataUrl,
                status: d.status ?? 'pending',
                submittedAt: String(d.submittedAt ?? ''),
                reviewedAt: d.reviewedAt,
                rejectionReason: d.rejectionReason,
                _ms: ms,
              });
            }
          }

          orderRows.sort((a, b) => b._ms - a._ms);
          const cleanRows = orderRows.map(({ _ms: _, ...rest }) => rest);

          // Live transition detection for current user's orders (without showing poolUpiVpa)
          const ownOrders = cleanRows.filter((r) => r.userId === uid);
          const prevMap = orderStatusesRef.current;
          if (prevMap !== null) {
            for (const row of ownOrders) {
              const prevStatus = prevMap[row.id];
              const code = row.order?.orderCode ?? row.referenceId;
              const payable = Number(row.order?.totalPayableInr ?? 0);
              if (prevStatus === 'pending' && row.status === 'accepted') {
                showOrQueueUserStatusResult({
                  success: true,
                  status: 'success',
                  actionType: 'invest',
                  title: 'Order Approved',
                  subtitle: `${code} · Verified & asset credited`,
                  amount: payable,
                  referenceId: row.referenceId,
                  timestamp: row.reviewedAt || formatTimeNowLabel(),
                  paymentMethod: `${row.upiAppName} UPI · UTR ${row.utr}`,
                });
                break;
              }
              if (prevStatus === 'pending' && row.status === 'rejected') {
                showOrQueueUserStatusResult({
                  success: false,
                  status: 'failed',
                  actionType: 'invest',
                  title: 'Order Failed',
                  subtitle: `${code} · Verification declined`,
                  amount: payable,
                  referenceId: row.referenceId,
                  timestamp: row.reviewedAt || formatTimeNowLabel(),
                  paymentMethod: `${row.upiAppName} UPI · UTR ${row.utr}`,
                  errorReason:
                    row.rejectionReason || 'Automated UTR verification failed.',
                });
                break;
              }
            }
          }
          const nextOrderMap: Record<string, string> = {};
          for (const row of ownOrders) {
            nextOrderMap[row.id] = row.status;
          }
          orderStatusesRef.current = nextOrderMap;
          ordersHydratedRef.current = true;

          setAdminOrders(cleanRows);
          setOrderBackedWithdrawals(wdRows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, 'orderRequests')
      )
    );

    // 11b. Withdrawal Requests (Admin reads all; member reads only their own)
    const withdrawalsQuery = isAdmin
      ? query(collection(db, 'withdrawalRequests'), orderBy('createdAt', 'desc'))
      : query(collection(db, 'withdrawalRequests'), where('userId', '==', uid));

    unsubs.push(
      onSnapshot(
        withdrawalsQuery,
        (snap) => {
          withdrawalRulesReadyRef.current = true;
          const rows: (AdminWithdrawalRequest & { _ms: number })[] = snap.docs.map(
            (docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                referenceId: d.referenceId,
                transactionId: d.transactionId,
                userId: d.userId,
                userName: d.userName,
                userEmail: d.userEmail,
                userPhone: d.userPhone ?? '',
                userIp: d.userIp ?? '',
                userLocation: d.userLocation ?? '',
                amount: Number(d.amount ?? 0),
                paymentMethodId: d.paymentMethodId,
                methodKind: d.methodKind,
                methodLabel: d.methodLabel,
                methodIdentifier: d.methodIdentifier,
                methodProvider: d.methodProvider,
                status: d.status,
                submittedAt: d.submittedAt,
                reviewedAt: d.reviewedAt,
                rejectionReason: d.rejectionReason,
                storageCollection: 'withdrawalRequests',
                _ms: toMillis(d.createdAt),
              };
            }
          );
          rows.sort((a, b) => b._ms - a._ms);
          setDirectWithdrawals(rows);
        },
        (err) => {
          if (isPermissionDeniedError(err)) {
            withdrawalRulesReadyRef.current = false;
            console.warn(
              'withdrawalRequests listener using orderRequests fallback until rules deploy:',
              err
            );
            setDirectWithdrawals([]);
            return;
          }
          handleFirestoreError(err, OperationType.LIST, 'withdrawalRequests');
        }
      )
    );

    // 12. Admin-only collections: all users + audit logs
    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          collection(db, 'users'),
          (snap) => {
            const usersList: AdminUserRecord[] = snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                id: docSnap.id,
                name: d.name,
                email: d.email,
                initials: d.initials,
                phone: d.phone ?? '',
                upiId: d.upiId,
                photoURL: d.photoURL,
                accountStatus: d.accountStatus ?? 'active',
                statusReason: d.statusReason,
                walletFrozen: Boolean(d.walletFrozen),
                walletBalanceInr: Number(d.walletBalanceInr ?? 0),
                ipAddress: d.ipAddress ?? '',
                locationLabel: d.locationLabel ?? '',
                ispName: d.ispName ?? '',
                deviceInfo: d.deviceInfo ?? '',
                lastActive: d.lastActive ?? '',
                joinedDate: d.joinedDate ?? '',
                riskTier: d.riskTier ?? 'Standard',
                dailyWithdrawalCountLimit:
                  d.dailyWithdrawalCountLimit !== undefined && Number(d.dailyWithdrawalCountLimit) > 0
                    ? Number(d.dailyWithdrawalCountLimit)
                    : undefined,
                dailyWithdrawalAmountLimit:
                  d.dailyWithdrawalAmountLimit !== undefined && Number(d.dailyWithdrawalAmountLimit) > 0
                    ? Number(d.dailyWithdrawalAmountLimit)
                    : undefined,
                withdrawalRuleNote: d.withdrawalRuleNote,
                referredByUserId: d.referredByUserId,
                referredByCode: d.referredByCode,
                referralFirstOrderRewarded: Boolean(d.referralFirstOrderRewarded),
                securityPin: typeof d.securityPin === 'string' ? d.securityPin : undefined,
                welcomeScratchCardAmountInr:
                  typeof d.welcomeScratchCardAmountInr === 'number'
                    ? d.welcomeScratchCardAmountInr
                    : undefined,
                welcomeScratchCardClaimed: Boolean(d.welcomeScratchCardClaimed),
                registeredDeviceId: d.registeredDeviceId,
                registeredIp: d.registeredIp,
                networkCountryCode: d.networkCountryCode,
                isPrimarySessionUser: docSnap.id === uid,
              };
            });
            setAdminUsers(usersList);
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'users')
        )
      );

      unsubs.push(
        onSnapshot(
          query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc')),
          (snap) => {
            setAuditLog(
              snap.docs.map((docSnap) => {
                const d = docSnap.data();
                return {
                  id: docSnap.id,
                  actor: d.actor,
                  action: d.action,
                  target: d.target,
                  timestamp: d.timestamp,
                };
              })
            );
          },
          (err) => handleFirestoreError(err, OperationType.LIST, 'auditLogs')
        )
      );
    }

    // 13. Platform Order Feed Config
    unsubs.push(
      onSnapshot(
        doc(db, 'platformConfig', 'orderFeed'),
        (snap) => {
          if (!snap.exists()) {
            return;
          }
          const d = snap.data();
          let localPointOverride = false;
          try {
            const raw = localStorage.getItem('bropay_point_system_enabled');
            if (raw === 'true') localPointOverride = true;
          } catch {
            // ignore storage errors
          }
          const nextCfg = sanitizeOrderFeedConfig({
            visibleOrderCount: d.visibleOrderCount,
            minVisibleOrderCount: d.minVisibleOrderCount,
            maxVisibleOrderCount: d.maxVisibleOrderCount,
            minOrderAmountInr: d.minOrderAmountInr,
            maxOrderAmountInr: d.maxOrderAmountInr,
            pointDiscountEnabled:
              typeof d.pointDiscountEnabled === 'boolean'
                ? d.pointDiscountEnabled
                : localPointOverride,
          });
          setOrderFeedConfig(nextCfg);
          try {
            localStorage.setItem('bropay_order_feed_config_v1', JSON.stringify(nextCfg));
            localStorage.setItem(
              'bropay_point_system_enabled',
              nextCfg.pointDiscountEnabled ? 'true' : 'false'
            );
          } catch {
            // ignore storage errors
          }
          if (isAdmin) {
            fetch('/api/orders/config', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(nextCfg),
            }).catch(() => {});
          }
        },
        (err) => {
          console.warn('Order feed config listener warning (keeping last known config):', err);
        }
      )
    );

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [firebaseUser, isAdmin, resetUserScopedState]);

  // Live transition detection for current user's withdrawals (covers both direct & orderRequests-backed)
  useEffect(() => {
    const uid = firebaseUser?.uid;
    if (!uid || !ordersHydratedRef.current) return;

    const ownWithdrawals = adminWithdrawals.filter((r) => r.userId === uid);
    const prevWMap = withdrawalStatusesRef.current;
    if (prevWMap !== null) {
      for (const row of ownWithdrawals) {
        const prevStatus = prevWMap[row.id];
        if (prevStatus === 'pending' && row.status === 'accepted') {
          showOrQueueUserStatusResult({
            success: true,
            status: 'success',
            actionType: 'withdraw',
            title: 'Settlement Window Successful',
            subtitle: 'Settled to your Primary bank account',
            amount: row.amount,
            referenceId: row.referenceId,
            timestamp: row.reviewedAt || formatTimeNowLabel(),
            paymentMethod: `${row.methodLabel} (${row.methodIdentifier}) · ${row.methodProvider}`,
          });
          break;
        }
        if (prevStatus === 'pending' && row.status === 'rejected') {
          showOrQueueUserStatusResult({
            success: false,
            status: 'failed',
            actionType: 'withdraw',
            title: 'Settlement Window Failed',
            subtitle: 'Payout declined · Amount refunded to wallet',
            amount: row.amount,
            referenceId: row.referenceId,
            timestamp: row.reviewedAt || formatTimeNowLabel(),
            paymentMethod: `${row.methodLabel} (${row.methodIdentifier}) · ${row.methodProvider}`,
            errorReason: row.rejectionReason || 'Payout could not be completed automatically.',
          });
          break;
        }
      }
    }
    const nextWMap: Record<string, string> = {};
    for (const row of ownWithdrawals) {
      nextWMap[row.id] = row.status;
    }
    withdrawalStatusesRef.current = nextWMap;
  }, [adminWithdrawals, firebaseUser?.uid, showOrQueueUserStatusResult]);

  const handleGoogleLogin = async () => {
    setBannedAuthNotice(null);
    try {
      if (Capacitor.isNativePlatform()) {
        const state = createNativeAuthState();
        try {
          window.localStorage.setItem('bropay_pending_native_auth_state', state);
        } catch {
          // ignore storage error
        }
        const bridgeUrl = buildNativeAuthBridgeUrl({
          origin: import.meta.env.VITE_PUBLIC_AUTH_ORIGIN,
          state,
        });
        await new Promise<void>((resolve, reject) => {
          pendingNativeAuthRef.current = { state, resolve, reject };
          void Browser.open({
            url: bridgeUrl,
            presentationStyle: 'popover',
          }).catch((openErr) => {
            pendingNativeAuthRef.current = null;
            reject(
              openErr instanceof Error
                ? openErr
                : new Error('Unable to open Chrome browser for Google Sign-In.')
            );
          });
        });
        return;
      }
      const cred = await signInWithPopup(auth, googleProvider);
      if (!cred.user.emailVerified) {
        await signOut(auth);
        throw new Error('Your Google account email must be verified to sign in.');
      }
      setActiveTab('home');
      setIsVaultUnlocked(true);
    } catch (err) {
      throw new Error(mapFirebaseAuthError(err));
    }
  };

  const handleLogout = async () => {
    setBannedAuthNotice(null);
    try {
      await signOut(auth);
      window.localStorage.removeItem('bropay_has_session');
    } catch {
      // ignore storage errors
    }
    resetUserScopedState();
    setAuthStage('auth');
    setActiveTab('home');
    setIsVaultUnlocked(true);
  };

  const handleVerifyReferralCode = useCallback(
    async (
      rawCode: string
    ): Promise<{ valid: boolean; referrerName?: string; message: string }> => {
      const norm = normalizeReferralCodeInput(rawCode);
      if (!norm) {
        return { valid: false, message: 'Enter a referral code to apply.' };
      }
      try {
        const snap = await getDoc(doc(db, 'referralCodes', norm));
        if (!snap.exists()) {
          return {
            valid: false,
            message: 'Referral code not found. Double-check or leave blank.',
          };
        }
        const d = snap.data();
        if (d.userId === firebaseUser?.uid) {
          return {
            valid: false,
            message: 'You cannot use your own referral code.',
          };
        }
        return {
          valid: true,
          referrerName: String(d.displayName || 'BroPay Member'),
          message: `Verified! Friend ${String(d.displayName || 'Member')} receives ₹${REFERRAL_FIRST_ORDER_FLAT_INR} + ${(REFERRAL_BUY_COMMISSION_RATE * 100).toFixed(1)}% when you complete your 1st order.`,
        };
      } catch {
        return {
          valid: false,
          message: 'Unable to verify code right now. You can continue without it.',
        };
      }
    },
    [firebaseUser?.uid]
  );

  const handleCompleteProfile = async (payload: {
    phone: string;
    referralCode?: string;
  }): Promise<string | null> => {
    if (!firebaseUser) return 'Session expired. Please sign in again.';
    const uid = firebaseUser.uid;
    const digits10 = extractIndianMobile10(payload.phone);
    if (!digits10) {
      return 'Please enter a valid 10-digit Indian mobile number starting with 6–9.';
    }

    let referredByUserId: string | undefined;
    let referredByCode: string | undefined;
    if (payload.referralCode) {
      const norm = normalizeReferralCodeInput(payload.referralCode);
      if (norm) {
        const refSnap = await getDoc(doc(db, 'referralCodes', norm));
        if (!refSnap.exists()) {
          return 'Referral code not found. Please verify or clear the field.';
        }
        const refData = refSnap.data();
        if (refData.userId === uid) {
          return 'You cannot apply your own referral code.';
        }
        referredByUserId = String(refData.userId);
        referredByCode = norm;
      }
    }

    try {
      const updates: Record<string, unknown> = {
        phone: payload.phone,
        updatedAt: serverTimestamp(),
      };
      if (referredByUserId && referredByCode && !user.referredByUserId) {
        updates.referredByUserId = referredByUserId;
        updates.referredByCode = referredByCode;
        updates.referralFirstOrderRewarded = false;
      }
      await updateDoc(doc(db, 'users', uid), updates);

      // Register mobile number in P2P recipient lookup
      const lookupEntries = buildUserLookupEntries({
        upiId: user.upiId,
        phone: payload.phone,
      });
      for (const entry of lookupEntries) {
        if (!entry.lookupId.startsWith('lk_mob_')) continue;
        const lkRef = doc(db, 'recipientLookups', entry.lookupId);
        const lkSnap = await getDoc(lkRef);
        if (!lkSnap.exists()) {
          await setDoc(lkRef, {
            id: entry.lookupId,
            userId: uid,
            displayName: user.name,
            initials: user.initials,
            handleLabel: entry.handleLabel,
            matchType: 'phone',
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else if (lkSnap.data()?.userId === uid) {
          await updateDoc(lkRef, {
            displayName: user.name,
            initials: user.initials,
            handleLabel: entry.handleLabel,
            active: true,
            updatedAt: serverTimestamp(),
          });
        }
      }
      clearPendingReferralCode();
      setPendingReferralCode('');
      return null;
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      return 'Could not save your mobile number. Please try again.';
    }
  };

  const handleLockVaultNow = () => {
    if (!settings.biometricLock) return;
    setActiveTab('home');
    setIsVaultUnlocked(false);
  };

  const handleToggleTheme = () => {
    setThemeMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSaveSecurityPin = async (pin: string) => {
    const cleanPin = pin.trim();
    if (!/^\d{4}$/.test(cleanPin)) return;
    if (firebaseUser) {
      setCustomVaultPin(cleanPin, firebaseUser.uid);
      setUser((prev) => ({ ...prev, securityPin: cleanPin }));
      try {
        await updateDoc(doc(db, 'users', firebaseUser.uid), {
          securityPin: cleanPin,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Local device PIN remains persisted cleanly
      }
      showSaveConfirmation('Security PIN Saved', '4-digit backup PIN synced to your account');
    }
  };

  const handlePersistHeldOrder = useCallback((record: HeldOrderRecord) => {
    saveHeldOrder(record);
    setHeldOrder(record);
    setHeldTickNowMs(Date.now());
  }, []);

  const handleCancelCaughtOrder = useCallback(
    (info: { order: LiveOrder; upiAppName: string; reason: string }) => {
      if (firebaseUser) {
        clearHeldOrder(firebaseUser.uid);
      }
      setHeldOrder(null);
      setHeldModalOpen(false);
      setStatusResult(
        buildFailedOrderStatusResult({
          order: info.order,
          upiAppName: info.upiAppName,
          referenceId: generateTxnRef(),
          timestamp: formatTimeNowLabel(),
          reason: info.reason,
        })
      );
    },
    [firebaseUser]
  );

  const handleSetBiometricLock = (enabled: boolean) => {
    setSettings((prev) => ({ ...prev, biometricLock: enabled }));
    setIsVaultUnlocked(true);
    try {
      window.localStorage.setItem('bropay_biometric_lock', String(enabled));
    } catch {
      // ignore
    }
    showSaveConfirmation(
      enabled ? 'Fingerprint App Lock Enabled' : 'Fingerprint App Lock Turned Off',
      enabled ? 'Vault lock protection is now active' : 'Fingerprint verification confirmed'
    );
  };

  const handleToggleSetting = (key: keyof AppSettings) => {
    if (key === 'biometricLock') return;
    setSettings((prev) => {
      const next = !prev[key];
      const label =
        key === 'pushAlerts'
          ? 'Transaction & ROI Alerts'
          : '2-Step Settlement Window Guard';
      showSaveConfirmation(
        `${label} ${next ? 'Enabled' : 'Paused'}`,
        'Account preference saved'
      );
      return { ...prev, [key]: next };
    });
  };

  const selectMainTab = useCallback((nextTab: MainTab) => {
    setIsAdminView(false);
    setWithdrawalViewOpen(false);
    setHistoryViewOpen(false);
    setRewardsViewOpen(false);
    setActiveTab((prev) => {
      if (prev !== nextTab) {
        if (nextTab === 'home') {
          tabHistoryRef.current = [];
        } else {
          tabHistoryRef.current = [...tabHistoryRef.current.slice(-7), prev];
        }
      }
      return nextTab;
    });
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleNavigateTab = (tab: MainTab, planId?: string) => {
    selectMainTab(tab);
    setSelectedPlanId(planId ?? null);
  };

  const handleOpenWalletAction = (kind: WalletActionKind) => {
    if (kind === 'deposit') {
      selectMainTab('order');
      return;
    }
    if (kind === 'withdraw') {
      setIsAdminView(false);
      setHistoryViewOpen(false);
      setRewardsViewOpen(false);
      setWithdrawalViewOpen(true);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      return;
    }
    setWalletModalKind(kind);
  };

  const addNotification = useCallback(
    async (
      title: string,
      message: string,
      category: NotificationItem['category'],
      targetUserId?: string
    ) => {
      const uid = targetUserId ?? firebaseUser?.uid;
      if (!uid) return;
      const notifId = makeDocId('notif');
      try {
        await setDoc(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: title.slice(0, 160),
          message: message.slice(0, 500),
          timeAgo: formatTimeNowLabel(),
          category,
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `users/${uid}/notifications/${notifId}`
        );
      }
    },
    [firebaseUser?.uid]
  );

  const persistTriggeredAlerts = useCallback(
    async (
      newlyTriggered: PriceAlert[],
      uid: string
    ) => {
      if (newlyTriggered.length === 0) return;
      try {
        const batch = writeBatch(db);
        for (const triggered of newlyTriggered) {
          const formattedVal =
            triggered.metric === 'roi'
              ? `${(triggered.triggeredValue ?? 0).toFixed(1)}%`
              : formatCurrency(triggered.triggeredValue ?? 0);
          const conditionText = formatAlertCondition(
            triggered.metric,
            triggered.direction,
            triggered.threshold
          );

          batch.update(doc(db, 'users', uid, 'priceAlerts', triggered.id), {
            status: 'triggered',
            triggeredAt: triggered.triggeredAt ?? formatTimeNowLabel(),
            triggeredValue: triggered.triggeredValue ?? 0,
            updatedAt: serverTimestamp(),
          });

          const notifId = makeDocId('notif');
          batch.set(doc(db, 'users', uid, 'notifications', notifId), {
            id: notifId,
            userId: uid,
            title: `Alert Triggered: ${triggered.planName}`.slice(0, 160),
            message: `${conditionText} reached (Live: ${formattedVal}).`.slice(0, 500),
            timeAgo: formatTimeNowLabel(),
            category: 'investment',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          setActiveAlertBanner({
            id: triggered.id,
            planName: triggered.planName,
            detail: `${conditionText} reached (Live: ${formattedVal})`,
          });
        }
        await batch.commit();
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.UPDATE,
          `users/${uid}/priceAlerts`
        );
      }
    },
    []
  );

  const handleSimulateMarketMove = useCallback(
    (bias: 'up' | 'down' | 'mixed') => {
      const nextPlans = applySimulatedMarketMove(plans, bias);
      setPlans(nextPlans);
      if (!firebaseUser || primaryAdminUser?.accountStatus !== 'active') return;
      const { newlyTriggered } = evaluatePriceAlerts(
        priceAlerts,
        nextPlans,
        formatTimeNowLabel()
      );
      if (newlyTriggered.length > 0) {
        void persistTriggeredAlerts(newlyTriggered, firebaseUser.uid);
      }
    },
    [firebaseUser, persistTriggeredAlerts, plans, priceAlerts, primaryAdminUser?.accountStatus]
  );

  useEffect(() => {
    if (authStage !== 'app') return;
    const interval = window.setInterval(() => {
      handleSimulateMarketMove('mixed');
    }, 18000);
    return () => window.clearInterval(interval);
  }, [authStage, handleSimulateMarketMove]);

  const handleCreateAlert = async (input: {
    plan: InvestmentPlan;
    metric: AlertMetric;
    direction: AlertDirection;
    threshold: number;
  }) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const alertId = makeDocId('alert');
    const createdAtLabel = `${formatTodayDateLabel()} · ${formatTimeNowLabel()}`;
    const candidate: PriceAlert = {
      id: alertId,
      planId: input.plan.id,
      planName: input.plan.name,
      metric: input.metric,
      direction: input.direction,
      threshold: input.threshold,
      status: 'active',
      createdAt: createdAtLabel,
    };

    const { updatedAlerts, newlyTriggered } = evaluatePriceAlerts(
      [candidate],
      plans,
      formatTimeNowLabel()
    );
    const resolved = updatedAlerts[0];

    try {
      await setDoc(
        doc(db, 'users', uid, 'priceAlerts', alertId),
        stripUndefined({
          id: alertId,
          userId: uid,
          planId: resolved.planId,
          planName: resolved.planName,
          metric: resolved.metric,
          direction: resolved.direction,
          threshold: resolved.threshold,
          status: resolved.status,
          createdAtLabel,
          triggeredAt: resolved.triggeredAt,
          triggeredValue: resolved.triggeredValue,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
      if (newlyTriggered.length > 0) {
        const t = newlyTriggered[0];
        const formattedVal =
          t.metric === 'roi'
            ? `${(t.triggeredValue ?? 0).toFixed(1)}%`
            : formatCurrency(t.triggeredValue ?? 0);
        const conditionText = formatAlertCondition(t.metric, t.direction, t.threshold);
        await addNotification(
          `Alert Triggered: ${t.planName}`,
          `${conditionText} reached (Live: ${formattedVal}).`,
          'investment'
        );
        setActiveAlertBanner({
          id: t.id,
          planName: t.planName,
          detail: `${conditionText} reached (Live: ${formattedVal})`,
        });
      }
      showSaveConfirmation(
        'Price Alert Saved',
        `${input.plan.name} alert is now active`
      );
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.CREATE,
        `users/${uid}/priceAlerts/${alertId}`
      );
    }
  };

  const handleToggleAlertStatus = async (alertId: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const target = priceAlerts.find((a) => a.id === alertId);
    if (!target) return;

    try {
      if (target.status === 'triggered' || target.status === 'paused') {
        const reactivated: PriceAlert = {
          ...target,
          status: 'active',
          triggeredAt: undefined,
          triggeredValue: undefined,
        };
        const { updatedAlerts, newlyTriggered } = evaluatePriceAlerts(
          [reactivated],
          plans,
          formatTimeNowLabel()
        );
        const nextAlert = updatedAlerts[0];
        await updateDoc(doc(db, 'users', uid, 'priceAlerts', alertId), {
          status: nextAlert.status,
          triggeredAt:
            nextAlert.triggeredAt !== undefined ? nextAlert.triggeredAt : deleteField(),
          triggeredValue:
            nextAlert.triggeredValue !== undefined
              ? nextAlert.triggeredValue
              : deleteField(),
          updatedAt: serverTimestamp(),
        });
        if (newlyTriggered.length > 0) {
          const t = newlyTriggered[0];
          const formattedVal =
            t.metric === 'roi'
              ? `${(t.triggeredValue ?? 0).toFixed(1)}%`
              : formatCurrency(t.triggeredValue ?? 0);
          const conditionText = formatAlertCondition(t.metric, t.direction, t.threshold);
          await addNotification(
            `Alert Triggered: ${t.planName}`,
            `${conditionText} reached (Live: ${formattedVal}).`,
            'investment'
          );
          setActiveAlertBanner({
            id: t.id,
            planName: t.planName,
            detail: `${conditionText} reached (Live: ${formattedVal})`,
          });
        }
      } else {
        await updateDoc(doc(db, 'users', uid, 'priceAlerts', alertId), {
          status: 'paused',
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.UPDATE,
        `users/${uid}/priceAlerts/${alertId}`
      );
    }
  };

  const handleDeleteAlert = async (alertId: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      await deleteDoc(doc(db, 'users', uid, 'priceAlerts', alertId));
    } catch (err) {
      handleFirestoreError(
        err,
        OperationType.DELETE,
        `users/${uid}/priceAlerts/${alertId}`
      );
    }
  };

  const handleDeposit = async () => {
    // Direct unverified wallet top-ups are disabled: route users to verified UPI QR order flow.
    setWalletModalKind(null);
    handleOpenWalletAction('deposit');
  };

  const handleWithdraw = async () => {
    // Direct bypass withdrawals are disabled: route users to the verified Payouts screen.
    setWalletModalKind(null);
    handleOpenWalletAction('withdraw');
  };

  const handleVerifyBroPayRecipient = useCallback(
    async (rawQuery: string): Promise<VerifiedBroPayRecipient | null> => {
      if (!firebaseUser) return null;
      const parsed = parseRecipientQuery(rawQuery);
      if (parsed.kind === 'invalid' || parsed.lookupIds.length === 0) {
        return null;
      }
      let sawPermissionDenied = false;
      for (const lookupId of parsed.lookupIds) {
        try {
          const snap = await getDoc(doc(db, 'recipientLookups', lookupId));
          if (snap.exists()) {
            const d = snap.data();
            if (d?.active === true && typeof d.userId === 'string') {
              return {
                lookupId: snap.id,
                userId: d.userId,
                displayName: String(d.displayName || 'BroPay Member'),
                initials: String(d.initials || 'BP'),
                handleLabel: String(d.handleLabel || parsed.displayTarget),
                matchType: d.matchType === 'phone' ? 'phone' : 'upi',
              };
            }
          }
        } catch (err) {
          if (isPermissionDeniedError(err)) {
            sawPermissionDenied = true;
          }
        }
      }
      if (sawPermissionDenied) {
        throw new Error(
          'BroPay P2P recipient lookup requires deploying updated firestore.rules on Firebase project named-reactor-clvvl.'
        );
      }
      return null;
    },
    [firebaseUser]
  );

  const handleSubmitWithdrawalRequest = async (
    requestedAmount: number,
    primaryMethod: PaymentMethod
  ): Promise<{ ok: boolean; reason?: string }> => {
    if (!firebaseUser || !acquireActionLock('withdraw')) {
      return {
        ok: false,
        reason: 'Please wait a moment while automated payout completes.',
      };
    }
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const methodSummary = `${primaryMethod.label} (${primaryMethod.identifier}) · ${primaryMethod.provider}`;

    const hasPending = adminWithdrawals.some(
      (w) => w.userId === uid && w.status === 'pending'
    );

    const requestId = makeDocId('wd-req');
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');
    const submittedAt = `${formatTodayDateLabel()} · ${timestamp}`;

    const safeUserName = (user.name || 'BroPay Member').slice(0, 120);
    const safeUserEmail = (
      user.email ||
      firebaseUser.email ||
      'member@bropay.app'
    ).slice(0, 160);
    const safeMethodId = (primaryMethod.id || 'primary-method').slice(0, 128);
    const safeMethodLabel = (primaryMethod.label || 'Primary Method').slice(0, 80);
    const safeMethodIdentifier = (
      primaryMethod.identifier || 'verified-account'
    ).slice(0, 120);
    const safeMethodProvider = (primaryMethod.provider || 'Bank').slice(0, 60);

    const commitWithdrawalTx = async (
      storage: 'withdrawalRequests' | 'orderRequests'
    ): Promise<{
      rejectedReason?: string;
      isBankOnlyIssue?: boolean;
      submittedAmount?: number;
    }> => {
      return runTransaction(db, async (tx) => {
        const userRef = doc(db, 'users', uid);
        const userSnap = await tx.get(userRef);
        const ud = userSnap.data();
        const serverWallet = Number(ud?.walletBalanceInr ?? 0);
        const serverAccountStatus =
          (ud?.accountStatus as 'active' | 'blocked' | 'banned' | undefined) ?? 'active';
        const serverFrozen = Boolean(ud?.walletFrozen);
        const serverDailyCount =
          ud?.dailyWithdrawalCountLimit !== undefined && Number(ud.dailyWithdrawalCountLimit) > 0
            ? Number(ud.dailyWithdrawalCountLimit)
            : undefined;
        const serverDailyAmount =
          ud?.dailyWithdrawalAmountLimit !== undefined && Number(ud.dailyWithdrawalAmountLimit) > 0
            ? Number(ud.dailyWithdrawalAmountLimit)
            : undefined;

        const check = checkWithdrawalEligibility({
          walletBalance: serverWallet,
          accountStatus: serverAccountStatus,
          walletFrozen: serverFrozen,
          hasPrimaryMethod: Boolean(primaryMethod),
          primaryMethodKind: primaryMethod.kind,
          hasPendingWithdrawal: hasPending,
          dailyCountLimit: serverDailyCount,
          todayCountUsed: todayWithdrawalUsage.count,
          dailyAmountLimit: serverDailyAmount,
          todayAmountUsed: todayWithdrawalUsage.amountInr,
        });

        if (!check.eligible) {
          return {
            rejectedReason: check.reason,
            isBankOnlyIssue: primaryMethod.kind !== 'bank',
          };
        }

        const customCheck = validateCustomWithdrawalAmount({
          requestedAmount:
            Number.isFinite(requestedAmount) && requestedAmount > 0
              ? requestedAmount
              : check.withdrawAmount,
          walletBalance: serverWallet,
          maxEligibleAmount: check.withdrawAmount,
        });

        if (!customCheck.valid) {
          return {
            rejectedReason: customCheck.reason,
            isBankOnlyIssue: false,
          };
        }

        const withdrawAmount = customCheck.amount;
        const nextBalance = customCheck.remainingBalance;

        tx.update(userRef, {
          walletBalanceInr: nextBalance,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: `Settlement Window · ${safeMethodLabel}`.slice(0, 160),
          subtitle: `${safeMethodIdentifier} · Auto-Processing`.slice(0, 200),
          type: 'withdraw',
          amount: -withdrawAmount,
          status: 'pending',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: methodSummary.slice(0, 120),
          categoryTag: 'Settlement Window',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        if (storage === 'withdrawalRequests') {
          tx.set(
            doc(db, 'withdrawalRequests', requestId),
            stripUndefined({
              id: requestId,
              referenceId: ref,
              transactionId: txnId,
              userId: uid,
              userName: safeUserName,
              userEmail: safeUserEmail,
              userPhone: (user.phone ?? '').slice(0, 32),
              userIp: (primaryAdminUser?.ipAddress ?? '').slice(0, 64),
              userLocation: (primaryAdminUser?.locationLabel ?? '').slice(0, 160),
              amount: withdrawAmount,
              paymentMethodId: safeMethodId,
              methodKind: primaryMethod.kind,
              methodLabel: safeMethodLabel,
              methodIdentifier: safeMethodIdentifier,
              methodProvider: safeMethodProvider,
              status: 'pending',
              submittedAt: submittedAt.slice(0, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        } else {
          const numericUtr = String(Date.now())
            .replace(/\D/g, '')
            .slice(-12)
            .padStart(12, '9');
          tx.set(
            doc(db, 'orderRequests', requestId),
            stripUndefined({
              id: requestId,
              referenceId: ref,
              transactionId: txnId,
              userId: uid,
              userName: safeUserName,
              userEmail: safeUserEmail,
              userPhone: (user.phone ?? '').slice(0, 32),
              userIp: (primaryAdminUser?.ipAddress ?? '').slice(0, 64),
              userLocation: (primaryAdminUser?.locationLabel ?? '').slice(0, 160),
              order: {
                id: requestId,
                orderCode: ref.slice(0, 40),
                orderType: 'INR',
                planId: safeMethodId,
                planName: safeMethodLabel,
                shortName: primaryMethod.kind,
                category: 'WITHDRAWAL',
                side: 'SELL',
                amount: withdrawAmount,
                platformFeeInr: 0,
                totalPayableInr: withdrawAmount,
                roiPct: 0,
                traderHandle: safeMethodProvider,
                ageSeconds: 0,
              },
              upiAppName: safeMethodProvider,
              poolUpiVpa: safeMethodIdentifier,
              poolBankName: safeMethodLabel,
              utr: numericUtr,
              receiptFileName: 'PRIMARY_WITHDRAWAL',
              status: 'pending',
              submittedAt: submittedAt.slice(0, 64),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          );
        }

        tx.set(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: `Settlement Window Initiated (${ref})`,
          message: `₹${withdrawAmount.toLocaleString('en-IN')} payout to ${methodSummary} is auto-processing.`.slice(
            0,
            500
          ),
          timeAgo: timestamp,
          category: 'wallet',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return { submittedAmount: withdrawAmount };
      });
    };

    try {
      let outcome: {
        rejectedReason?: string;
        isBankOnlyIssue?: boolean;
        submittedAmount?: number;
      };
      if (withdrawalRulesReadyRef.current) {
        try {
          outcome = await commitWithdrawalTx('withdrawalRequests');
        } catch (primaryErr) {
          if (isPermissionDeniedError(primaryErr)) {
            withdrawalRulesReadyRef.current = false;
            outcome = await commitWithdrawalTx('orderRequests');
          } else {
            throw primaryErr;
          }
        }
      } else {
        outcome = await commitWithdrawalTx('orderRequests');
      }

      if (outcome.rejectedReason) {
        return {
          ok: false,
          reason: outcome.rejectedReason,
        };
      }
      if (outcome.submittedAmount && outcome.submittedAmount > 0) {
        setStatusResult({
          success: true,
          status: 'pending',
          actionType: 'withdraw',
          title: 'Settlement Window Initiated',
          subtitle: 'Processing via automated instant Settlement Window',
          amount: outcome.submittedAmount,
          referenceId: ref,
          timestamp: submittedAt,
          paymentMethod: methodSummary,
        });
        return { ok: true };
      }
      return {
        ok: false,
        reason: 'Unable to start Settlement Window payout right now.',
      };
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        const reason =
          'Deploy the updated firestore.rules on Firebase project named-reactor-clvvl from owner account ima665931@gmail.com (firebase deploy --only firestore:rules).';
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'withdraw',
          title: 'Firestore Rules Update Needed',
          subtitle: 'Settlement Window rules not yet live on project',
          amount: Math.floor(walletBalance / 10) * 10,
          referenceId: ref,
          timestamp,
          paymentMethod: methodSummary,
          errorReason: reason,
        });
        return { ok: false, reason };
      }
      handleFirestoreError(err, OperationType.WRITE, `withdrawalRequests/${requestId}`);
      return {
        ok: false,
        reason: 'Unable to start Settlement Window payout right now. Please try again.',
      };
    } finally {
      releaseActionLock('withdraw');
    }
  };

  const handleTransfer = async (
    amount: number,
    recipient: VerifiedBroPayRecipient,
    note: string
  ) => {
    setWalletModalKind(null);
    if (!firebaseUser || !acquireActionLock('transfer')) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const safeAmount = Math.round(amount * 100) / 100;

    if (!Number.isFinite(safeAmount) || safeAmount <= 0 || safeAmount > 100000) {
      releaseActionLock('transfer');
      return;
    }

    const guard = validateP2PRecipientForTransfer({
      currentUserId: uid,
      verifiedRecipient: recipient,
    });
    if (!guard.ok) {
      releaseActionLock('transfer');
      setStatusResult({
        success: false,
        status: 'failed',
        actionType: 'transfer',
        title: 'Security Check Failed',
        subtitle: 'Invalid BroPay Recipient',
        amount: safeAmount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
        errorReason: guard.error,
      });
      return;
    }

    const transferId = makeDocId('p2p');
    const senderTxnId = makeDocId('txn');

    try {
      const outcome = await runTransaction(db, async (tx) => {
        const senderRef = doc(db, 'users', uid);
        // Only read sender's own doc (Firestore rules disallow non-admin get on recipient's /users doc)
        const senderSnap = await tx.get(senderRef);
        const sd = senderSnap.data();
        if (sd?.accountStatus !== 'active' || sd?.walletFrozen === true) {
          return {
            errorTitle: 'Transfer Blocked',
            errorSubtitle: 'Account Restriction Active',
            errorReason:
              String(sd?.statusReason || '') ||
              'Transfers are temporarily disabled while your wallet is frozen or restricted.',
          };
        }

        const serverBalance = Number(sd?.walletBalanceInr ?? 0);
        if (safeAmount > serverBalance) {
          return {
            errorTitle: 'Insufficient Wallet Balance',
            errorSubtitle: 'Balance changed before transfer completed',
            errorReason: `Available wallet balance is ₹${serverBalance.toLocaleString('en-IN')}.`,
          };
        }

        const nextBalance = Math.max(0, Math.round((serverBalance - safeAmount) * 100) / 100);

        tx.set(
          doc(db, 'p2pTransfers', transferId),
          stripUndefined({
            id: transferId,
            referenceId: ref,
            senderId: uid,
            senderName: user.name.slice(0, 120),
            senderHandle: user.upiId.slice(0, 120),
            recipientId: recipient.userId,
            recipientName: recipient.displayName.slice(0, 120),
            recipientHandle: recipient.handleLabel.slice(0, 120),
            amount: safeAmount,
            note: note ? note.slice(0, 300) : undefined,
            status: 'completed',
            timestamp,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );

        tx.update(senderRef, {
          walletBalanceInr: nextBalance,
          updatedAt: serverTimestamp(),
        });
        tx.set(
          doc(db, 'users', uid, 'transactions', senderTxnId),
          stripUndefined({
            id: senderTxnId,
            userId: uid,
            referenceId: ref,
            title: `Transfer to ${recipient.displayName}`.slice(0, 160),
            subtitle: `BroPay P2P · ${recipient.handleLabel}`.slice(0, 200),
            type: 'transfer',
            amount: -safeAmount,
            status: 'completed',
            timestamp,
            dateLabel: 'Today',
            paymentMethod: 'BroPay Wallet',
            counterparty: recipient.handleLabel.slice(0, 160),
            note: note ? note.slice(0, 300) : undefined,
            categoryTag: 'P2P Transfer',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );

        tx.update(doc(db, 'users', recipient.userId), {
          walletBalanceInr: increment(safeAmount),
          lastP2pRef: transferId,
          updatedAt: serverTimestamp(),
        });
        tx.set(
          doc(db, 'users', recipient.userId, 'transactions', transferId),
          stripUndefined({
            id: transferId,
            userId: recipient.userId,
            referenceId: ref,
            title: `Received from ${user.name}`.slice(0, 160),
            subtitle: `Instant BroPay P2P · ${user.upiId}`.slice(0, 200),
            type: 'deposit',
            amount: safeAmount,
            status: 'completed',
            timestamp,
            dateLabel: 'Today',
            paymentMethod: 'BroPay Wallet',
            counterparty: user.upiId.slice(0, 160),
            note: note ? note.slice(0, 300) : undefined,
            categoryTag: 'P2P Received',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
        tx.set(doc(db, 'users', recipient.userId, 'notifications', transferId), {
          id: transferId,
          userId: recipient.userId,
          title: `Received ₹${safeAmount.toLocaleString('en-IN')} from ${user.name}`.slice(0, 160),
          message: `Instant P2P transfer (${ref}) credited to your BroPay Wallet.`.slice(0, 500),
          timeAgo: timestamp,
          category: 'wallet',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {};
      });

      if (outcome.errorReason) {
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'transfer',
          title: outcome.errorTitle || 'Transfer Failed',
          subtitle: outcome.errorSubtitle || 'Unable to send',
          amount: safeAmount,
          referenceId: ref,
          timestamp,
          paymentMethod: 'BroPay Wallet',
          errorReason: outcome.errorReason,
        });
        return;
      }

      setStatusResult({
        success: true,
        status: 'success',
        actionType: 'transfer',
        title: 'Transfer Complete',
        subtitle: `Sent to ${recipient.displayName} (${recipient.handleLabel})`,
        amount: safeAmount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
      });
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'transfer',
          title: 'Firestore Rules Update Needed',
          subtitle: 'P2P transfer rules not yet live on project',
          amount: safeAmount,
          referenceId: ref,
          timestamp,
          paymentMethod: 'BroPay Wallet',
          errorReason:
            'Deploy the updated firestore.rules on Firebase project named-reactor-clvvl from owner account ima665931@gmail.com (firebase deploy --only firestore:rules).',
        });
        return;
      }
      handleFirestoreError(err, OperationType.WRITE, `p2pTransfers/${transferId}`);
    } finally {
      releaseActionLock('transfer');
    }
  };

  const handleConfirmInvestment = async (
    plan: InvestmentPlan,
    baseAmount: number
  ) => {
    if (!firebaseUser || !acquireActionLock('invest')) return;
    const safeAmount = Math.round(baseAmount * 100) / 100;
    if (!Number.isFinite(safeAmount) || safeAmount <= 0) {
      releaseActionLock('invest');
      return;
    }
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const orderCode = `ALLOC-${ref.slice(-4)}`;
    const existingHolding = holdings.find((h) => h.planId === plan.id);
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    try {
      const committed = await runTransaction(db, async (tx) => {
        const userRef = doc(db, 'users', uid);
        const userSnap = await tx.get(userRef);
        const ud = userSnap.data();
        const holdRef = existingHolding
          ? doc(db, 'users', uid, 'holdings', existingHolding.id)
          : null;
        const holdSnap = holdRef ? await tx.get(holdRef) : null;

        if (ud?.accountStatus !== 'active' || ud?.walletFrozen === true) {
          return false;
        }
        const serverWallet = Number(ud?.walletBalanceInr ?? 0);
        if (safeAmount > serverWallet) {
          return false;
        }

        const nextBalance = Math.max(0, Math.round((serverWallet - safeAmount) * 100) / 100);
        tx.update(userRef, {
          walletBalanceInr: nextBalance,
          updatedAt: serverTimestamp(),
        });

        if (holdSnap && holdSnap.exists() && holdRef) {
          const hd = holdSnap.data();
          tx.update(holdRef, {
            investedAmount: Math.round((Number(hd.investedAmount ?? 0) + safeAmount) * 100) / 100,
            currentValue: Math.round((Number(hd.currentValue ?? 0) + safeAmount) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        } else {
          const holdId = makeDocId('hold');
          tx.set(doc(db, 'users', uid, 'holdings', holdId), {
            id: holdId,
            userId: uid,
            planId: plan.id,
            planName: plan.name,
            category: plan.category,
            investedAmount: safeAmount,
            currentValue: safeAmount,
            roiPct: plan.roiPct,
            startDate: formatTodayDateLabel(),
            maturityDate: `${plan.durationMonths}M Term`,
            dayChangeAmount: 0,
            risk: plan.risk,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: `${plan.name} Allocation`,
          subtitle: 'Internal Wallet Allocation (0% Commission)',
          type: 'invest',
          amount: -safeAmount,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Wallet',
          note: `Allocated ₹${safeAmount.toLocaleString('en-IN')} from wallet balance`,
          orderCode,
          feeInr: 0,
          categoryTag: 'Portfolio Allocation',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: `Allocated to ${plan.shortName}`,
          message: `₹${safeAmount.toLocaleString('en-IN')} moved from INR Wallet to ${plan.shortName}.`,
          timeAgo: timestamp,
          category: 'investment',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      });

      if (!committed) return;

      setStatusResult({
        success: true,
        actionType: 'invest',
        title: 'Allocation Confirmed',
        subtitle: `${plan.name} · Portfolio updated`,
        amount: safeAmount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet (INR)',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    } finally {
      releaseActionLock('invest');
    }
  };

  const handleClaimWelcomeScratchCard = useCallback(async (): Promise<boolean> => {
    if (!firebaseUser) return false;
    const uid = firebaseUser.uid;
    setClaimingScratch(true);
    setScratchError(undefined);
    const timestamp = formatTimeNowLabel();
    const todayLabel = formatTodayDateLabel();
    const txnId = makeDocId('txn-welcome');
    const rewId = makeDocId('rew-welcome');
    const notifId = makeDocId('notif-welcome');
    const ref = generateTxnRef();

    try {
      const outcome = await runTransaction(db, async (tx) => {
        const userRef = doc(db, 'users', uid);
        const userSnap = await tx.get(userRef);
        if (!userSnap.exists()) {
          return { ok: false as const, error: 'Account record not found.' };
        }
        const ud = userSnap.data();
        if (ud.accountStatus !== 'active' || ud.walletFrozen === true) {
          return { ok: false as const, error: 'Account is currently restricted.' };
        }
        if (ud.welcomeScratchCardClaimed === true) {
          return {
            ok: true as const,
            alreadyClaimed: true,
            amount: Number(ud.welcomeScratchCardAmountInr ?? 0),
          };
        }

        const rawAmt = Number(ud.welcomeScratchCardAmountInr ?? 0);
        const amount = isValidWelcomeScratchReward(rawAmt)
          ? rawAmt
          : generateWelcomeScratchReward();
        const currentWallet = Number(ud.walletBalanceInr ?? 0);
        const nextWallet = Math.round((currentWallet + amount) * 100) / 100;

        tx.update(userRef, {
          walletBalanceInr: nextWallet,
          welcomeScratchCardAmountInr: amount,
          welcomeScratchCardClaimed: true,
          welcomeScratchCardClaimedAt: `${todayLabel} · ${timestamp}`,
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: `Welcome Scratch Card Reward`,
          subtitle: `Instant Joining Bonus · Withdrawable to Bank or UPI`,
          type: 'returns',
          amount,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Welcome Gift',
          categoryTag: 'Welcome Scratch',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'users', uid, 'rewards', rewId), {
          id: rewId,
          userId: uid,
          title: 'Welcome Scratch Card Won',
          category: 'Welcome Scratch',
          amountInr: amount,
          timestamp: `Today · ${timestamp}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: `₹${amount} Welcome Reward Credited!`,
          message: `Your ₹${amount} scratch card reward is now in your INR wallet. Withdraw instantly to Bank Account or UPI with no minimum limit.`,
          timeAgo: timestamp,
          category: 'promo',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        return { ok: true as const, alreadyClaimed: false, amount };
      });

      if (!outcome.ok) {
        setScratchError(outcome.error);
        return false;
      }

      if (!outcome.alreadyClaimed) {
        showSaveConfirmation(
          `₹${outcome.amount} Added to Wallet!`,
          'Tap Withdraw Now to send to Bank or UPI.'
        );
      }
      return true;
    } catch (err) {
      setScratchError(
        err instanceof Error ? err.message : 'Unable to credit reward right now. Please try again.'
      );
      return false;
    } finally {
      setClaimingScratch(false);
    }
  }, [firebaseUser, showSaveConfirmation]);

  const handleCompleteCaughtOrder = async (payload: CaughtOrderCompletionPayload) => {
    if (!firebaseUser || !acquireActionLock('caught-order')) return;
    const uid = firebaseUser.uid;
    const {
      order,
      upiAppName,
      poolUpiVpa,
      poolBankName,
      utr,
      receiptFileName,
      receiptDataUrl,
    } = payload;
    const cleanUtr = utr.trim();
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();

    const showDuplicateUtrError = () => {
      setStatusResult({
        success: false,
        status: 'failed',
        actionType: 'invest',
        title: 'Duplicate UTR Detected',
        subtitle: `${order.orderCode} · UTR already submitted or settled`,
        amount: order.totalPayableInr,
        referenceId: ref,
        timestamp,
        paymentMethod: `${upiAppName} UPI`,
        errorReason:
          'This 12-digit UTR has already been used on another BroPay order. Please enter a unique bank UTR.',
      });
    };

    if (isDuplicateUtr(cleanUtr, adminOrders, transactions) || existingUtrs.includes(cleanUtr)) {
      releaseActionLock('caught-order');
      showDuplicateUtrError();
      return;
    }

    // Check cross-user global UTR uniqueness registry (graceful fallback if /utrClaims rules aren't deployed yet)
    let utrClaimSupported = true;
    try {
      const claimSnap = await getDoc(doc(db, 'utrClaims', cleanUtr));
      if (claimSnap.exists()) {
        releaseActionLock('caught-order');
        showDuplicateUtrError();
        return;
      }
    } catch (claimErr) {
      if (isPermissionDeniedError(claimErr)) {
        utrClaimSupported = false;
      }
    }

    const requestId = makeDocId('adm-ord');
    const txnId = makeDocId('txn');
    const notifId = makeDocId('notif');

    const matchedPlan = plans.find((p) => p.id === order.planId) ?? plans[0];

    const safeReceiptUrl =
      receiptDataUrl && receiptDataUrl.length <= MAX_RECEIPT_DATA_URL_CHARS
        ? receiptDataUrl
        : undefined;

    try {
      const outcome = await runTransaction(db, async (tx) => {
        const userSnap = await tx.get(doc(db, 'users', uid));
        const ud = userSnap.data();
        if (ud?.accountStatus !== 'active' || ud?.walletFrozen === true) {
          return { blocked: true };
        }
        if (utrClaimSupported) {
          const claimRef = doc(db, 'utrClaims', cleanUtr);
          const existingClaim = await tx.get(claimRef);
          if (existingClaim.exists()) {
            return { duplicate: true };
          }
          tx.set(claimRef, {
            id: cleanUtr,
            utr: cleanUtr,
            userId: uid,
            orderCode: order.orderCode,
            createdAt: serverTimestamp(),
          });
        }

        // Must create pending transaction + orderRequest together for existsAfter() security rule
        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: matchedPlan.name,
          subtitle: `${upiAppName} UPI · UTR ${cleanUtr} · Auto-Verifying`,
          type: 'invest',
          amount: -order.totalPayableInr,
          status: 'pending',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: `${upiAppName} (${poolBankName})`,
          note: `UTR: ${cleanUtr} · Receipt: ${receiptFileName} · Automated Verification`,
          orderCode: order.orderCode,
          utr: cleanUtr,
          feeInr: 0,
          categoryTag: 'Buy Order',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(
          doc(db, 'orderRequests', requestId),
          stripUndefined({
            id: requestId,
            referenceId: ref,
            transactionId: txnId,
            userId: uid,
            userName: user.name,
            userEmail: user.email,
            userPhone: user.phone ?? '',
            userIp: primaryAdminUser?.ipAddress ?? '',
            userLocation: primaryAdminUser?.locationLabel ?? '',
            order: sanitizeOrderForFirestore(order),
            upiAppName,
            poolUpiVpa,
            poolBankName,
            utr: cleanUtr,
            receiptFileName,
            receiptDataUrl: safeReceiptUrl,
            status: 'pending',
            submittedAt: `${formatTodayDateLabel()} · ${timestamp}`,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );

        tx.set(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: `Order Submitted (${order.orderCode})`,
          message: `UTR ${cleanUtr} queued for automated verification.`,
          timeAgo: timestamp,
          category: 'investment',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      });

      if (outcome.duplicate) {
        showDuplicateUtrError();
        return;
      }
      if (outcome.blocked) return;

      clearHeldOrder(uid);
      setHeldOrder(null);
      setHeldModalOpen(false);

      setStatusResult({
        success: true,
        status: 'pending',
        actionType: 'invest',
        title: 'Order Submitted · Auto-Verifying',
        subtitle: `${order.orderCode} · UTR ${cleanUtr} queued for instant settlement`,
        amount: order.totalPayableInr,
        referenceId: ref,
        timestamp,
        paymentMethod: `${upiAppName} · ${poolBankName}`,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orderRequests/${requestId}`);
    } finally {
      releaseActionLock('caught-order');
    }
  };

  const appendAudit = async (action: string, target: string) => {
    if (!isAdmin) return;
    const logId = makeDocId('aud');
    const cleanActor = (firebaseUser?.email || 'Super Admin').trim().slice(0, 120) || 'Super Admin';
    const cleanAction = action.trim().slice(0, 300) || 'Admin action';
    const cleanTarget = target.trim().slice(0, 160) || 'System';
    try {
      await setDoc(doc(db, 'auditLogs', logId), {
        id: logId,
        actor: cleanActor,
        action: cleanAction,
        target: cleanTarget,
        timestamp: `${formatTodayDateLabel()} · ${formatTimeNowLabel()}`,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      // Never fail a completed admin action because the audit log entry couldn't be written
      console.error('Audit log write failed:', err);
    }
  };

  const handleAdminOrderDecision = async (
    requestId: string,
    decision: 'accepted' | 'rejected',
    rejectionReason?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const lockKey = `order-dec-${requestId}`;
    if (!isAdmin || !acquireActionLock(lockKey)) {
      return { ok: false, error: 'Action already in progress.' };
    }
    const target = adminOrders.find((o) => o.id === requestId);
    if (!target || target.status !== 'pending') {
      releaseActionLock(lockKey);
      return { ok: false, error: 'Order is no longer pending.' };
    }

    const timestamp = formatTimeNowLabel();
    const reviewedAt = `${formatTodayDateLabel()} · ${timestamp}`;

    try {
      let txnIdToUpdate = target.transactionId;
      if (!txnIdToUpdate && target.userId && target.referenceId) {
        try {
          const txnQuery = await getDocs(
            query(
              collection(db, 'users', target.userId, 'transactions'),
              where('referenceId', '==', target.referenceId)
            )
          );
          txnIdToUpdate = txnQuery.docs[0]?.id;
        } catch {
          // Non-blocking lookup fallback
        }
      }

      const poolAccount = upiPool.find((p) => p.vpa === target.poolUpiVpa);

      const runDecisionTransaction = async (clearReceiptFields: boolean): Promise<{ ok: boolean; error?: string }> => {
        return runTransaction(db, async (tx) => {
          const orderReqRef = doc(db, 'orderRequests', requestId);
          const orderReqSnap = await tx.get(orderReqRef);
          if (!orderReqSnap.exists() || orderReqSnap.data()?.status !== 'pending') {
            return { ok: false, error: 'Order was already updated or removed.' };
          }

          const targetUserRef = doc(db, 'users', target.userId);
          const targetUserSnap = target.userId ? await tx.get(targetUserRef) : null;
          if (decision === 'accepted' && (!targetUserSnap || !targetUserSnap.exists())) {
            return {
              ok: false,
              error: 'Buyer account no longer exists. Use Reject or Force Clear to remove this stuck order.',
            };
          }

          const txnRef = txnIdToUpdate
            ? doc(db, 'users', target.userId, 'transactions', txnIdToUpdate)
            : null;
          const txnSnap = txnRef ? await tx.get(txnRef) : null;

          const poolSnap =
            decision === 'accepted' && poolAccount
              ? await tx.get(doc(db, 'upiPool', poolAccount.id))
              : null;

          const targetUserData =
            targetUserSnap && targetUserSnap.exists() ? targetUserSnap.data() : null;
          const referrerId =
            decision === 'accepted' &&
            typeof targetUserData?.referredByUserId === 'string' &&
            targetUserData.referredByUserId !== target.userId
              ? targetUserData.referredByUserId
              : '';
          const refUserSnap = referrerId
            ? await tx.get(doc(db, 'users', referrerId))
            : null;

          tx.update(
            orderReqRef,
            stripUndefined({
              status: decision,
              reviewedAt,
              ...(clearReceiptFields
                ? {
                    receiptFileName: 'Cleared after verification',
                    receiptDataUrl: deleteField(),
                  }
                : {}),
              rejectionReason:
                decision === 'rejected'
                  ? (rejectionReason?.trim() || 'Automated verification failed').slice(0, 300)
                  : undefined,
              updatedAt: serverTimestamp(),
            })
          );

        if (txnRef && txnSnap && txnSnap.exists() && txnSnap.data()?.status === 'pending') {
          tx.update(
            txnRef,
            stripUndefined({
              status: decision === 'accepted' ? 'completed' : 'failed',
              subtitle:
                decision === 'accepted'
                  ? `${target.upiAppName} UPI · UTR ${target.utr} · Approved`
                  : `${target.upiAppName} UPI · UTR ${target.utr} · Rejected`,
              note:
                decision === 'rejected'
                  ? (rejectionReason?.trim() || 'UTR verification declined').slice(0, 300)
                  : undefined,
              updatedAt: serverTimestamp(),
            })
          );
        }

        if (decision === 'accepted') {
          if (poolAccount && poolSnap && poolSnap.exists()) {
            const pd = poolSnap.data();
            tx.update(poolSnap.ref, {
              collectedInr:
                Math.round(
                  (Number(pd?.collectedInr ?? poolAccount.collectedInr) +
                    target.order.totalPayableInr) *
                    100
                ) / 100,
              txnCount: Number(pd?.txnCount ?? poolAccount.txnCount) + 1,
              updatedAt: serverTimestamp(),
            });
          }

          const currentWallet = Number(targetUserData?.walletBalanceInr ?? 0);
          const alreadyClaimedFirstBuy = Boolean(targetUserData?.firstBuyClaimed);

          const boostCalc = computeBoostedOrderCommission({
            amountInr: target.order.amount,
            welcomeOfferExpiresAt:
              typeof targetUserData?.welcomeOfferExpiresAt === 'number'
                ? targetUserData.welcomeOfferExpiresAt
                : undefined,
            orderType: target.order.orderType,
          });
          const tradingReward = boostCalc.totalRewardWithBonusInr;
          const cashBonusLabel =
            boostCalc.cashBonusInr > 0
              ? ` + ₹${boostCalc.cashBonusInr} Bonus`
              : '';
          const rewardTitle = boostCalc.boostApplied
            ? `${boostCalc.commissionPct.toFixed(1)}% Boosted Reward${cashBonusLabel} (${target.order.orderCode})`
            : `${boostCalc.commissionPct.toFixed(1)}% Order Reward${cashBonusLabel} (${target.order.orderCode})`;
          const firstBuyBonus = alreadyClaimedFirstBuy ? 0 : NEWBIE_FIRST_ORDER_BONUS_INR;
          const settlement = calculatePrincipalPlusRewardCredit({
            orderType: target.order.orderType,
            orderAmountInr: target.order.amount,
            tradingRewardInr: tradingReward,
            firstBuyBonusInr: firstBuyBonus,
          });

          const referrerExists = Boolean(refUserSnap && refUserSnap.exists());
          const isFirstReferredOrder =
            targetUserData?.referralFirstOrderRewarded !== true;

          if (settlement.principalCreditInr > 0) {
            const principalTxnId = makeDocId('txn-princ');
            tx.set(doc(db, 'users', target.userId, 'transactions', principalTxnId), {
              id: principalTxnId,
              userId: target.userId,
              referenceId: generateTxnRef(),
              title: `Order Principal Settled (${target.order.orderCode})`,
              subtitle: `${target.order.shortName} · Credited to INR Wallet (UTR ${target.utr})`,
              type: 'deposit',
              amount: settlement.principalCreditInr,
              status: 'completed',
              timestamp,
              dateLabel: 'Today',
              paymentMethod: `${target.upiAppName} UPI`,
              orderCode: target.order.orderCode,
              utr: target.utr,
              categoryTag: 'Order Principal',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (targetUserSnap && targetUserSnap.exists()) {
            const targetUserUpdates: Record<string, unknown> = {
              walletBalanceInr:
                Math.round((currentWallet + settlement.totalWalletCreditInr) * 100) / 100,
              firstBuyClaimed: true,
              updatedAt: serverTimestamp(),
            };
            if (referrerExists && isFirstReferredOrder) {
              targetUserUpdates.referralFirstOrderRewarded = true;
            }
            tx.update(targetUserRef, targetUserUpdates);
          }

          if (firstBuyBonus > 0) {
            const firstRewId = makeDocId('rew-first');
            const firstTxnId = makeDocId('txn-first');
            tx.set(doc(db, 'users', target.userId, 'rewards', firstRewId), {
              id: firstRewId,
              userId: target.userId,
              title: 'First Buy Newbie Bonus',
              category: 'First Buy',
              amountInr: NEWBIE_FIRST_ORDER_BONUS_INR,
              timestamp: `Today · ${timestamp}`,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            tx.set(doc(db, 'users', target.userId, 'transactions', firstTxnId), {
              id: firstTxnId,
              userId: target.userId,
              referenceId: generateTxnRef(),
              title: 'Newbie First Order Bonus',
              subtitle: `Welcome reward on ${target.order.orderCode}`,
              type: 'returns',
              amount: NEWBIE_FIRST_ORDER_BONUS_INR,
              status: 'completed',
              timestamp,
              dateLabel: 'Today',
              paymentMethod: 'BroPay Rewards',
              orderCode: target.order.orderCode,
              categoryTag: 'Newbie Bonus',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (tradingReward > 0) {
            const trdRewId = makeDocId('rew-trd');
            const trdTxnId = makeDocId('txn-trd');
            tx.set(doc(db, 'users', target.userId, 'rewards', trdRewId), {
              id: trdRewId,
              userId: target.userId,
              title: rewardTitle,
              category: 'Trading Reward',
              amountInr: tradingReward,
              timestamp: `Today · ${timestamp}`,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            tx.set(doc(db, 'users', target.userId, 'transactions', trdTxnId), {
              id: trdTxnId,
              userId: target.userId,
              referenceId: generateTxnRef(),
              title: rewardTitle,
              subtitle: `Automated profit credit · UTR ${target.utr}`,
              type: 'returns',
              amount: tradingReward,
              status: 'completed',
              timestamp,
              dateLabel: 'Today',
              paymentMethod: 'BroPay Rewards',
              orderCode: target.order.orderCode,
              utr: target.utr,
              categoryTag: 'Trading Reward',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }

          if (referrerId && referrerExists) {
            const commission = computeReferralOrderCommission({
              orderAmountInr: target.order.amount,
              isFirstCompletedOrder: isFirstReferredOrder,
            });
            if (commission.totalCommissionInr > 0) {
              const payoutId = makeDocId('refpay');
              const payoutRef = generateTxnRef();
              tx.set(doc(db, 'referralPayouts', payoutId), {
                id: payoutId,
                referenceId: payoutRef,
                buyerId: target.userId,
                buyerName: target.userName.slice(0, 120),
                referrerId,
                orderCode: target.order.orderCode,
                orderAmountInr: target.order.amount,
                flatBonusInr: commission.flatBonusInr,
                percentCommissionInr: commission.percentCommissionInr,
                totalCommissionInr: commission.totalCommissionInr,
                isFirstOrder: isFirstReferredOrder,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              tx.update(doc(db, 'users', referrerId), {
                walletBalanceInr: increment(commission.totalCommissionInr),
                lastReferralRef: payoutId,
                updatedAt: serverTimestamp(),
              });
              tx.set(doc(db, 'users', referrerId, 'transactions', payoutId), {
                id: payoutId,
                userId: referrerId,
                referenceId: payoutRef,
                title: isFirstReferredOrder
                  ? `Referral Bonus · ${target.userName} 1st Order`.slice(0, 160)
                  : `Referral Commission · ${target.userName}`.slice(0, 160),
                subtitle: isFirstReferredOrder
                  ? `₹17 flat + 0.7% of ₹${target.order.amount.toLocaleString('en-IN')}`.slice(0, 200)
                  : `0.7% commission on ${target.order.orderCode}`.slice(0, 200),
                type: 'returns',
                amount: commission.totalCommissionInr,
                status: 'completed',
                timestamp,
                dateLabel: 'Today',
                paymentMethod: 'BroPay Rewards',
                counterparty: target.userName.slice(0, 120),
                orderCode: target.order.orderCode,
                categoryTag: 'Referral Bonus',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              tx.set(doc(db, 'users', referrerId, 'rewards', payoutId), {
                id: payoutId,
                userId: referrerId,
                title: isFirstReferredOrder
                  ? `Team 1st Order Bonus (${target.userName})`.slice(0, 160)
                  : `0.7% Team Order Reward (${target.userName})`.slice(0, 160),
                category: 'Referral Bonus',
                amountInr: commission.totalCommissionInr,
                timestamp: `Today · ${timestamp}`,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
              tx.set(doc(db, 'users', referrerId, 'notifications', payoutId), {
                id: payoutId,
                userId: referrerId,
                title: `Earned ₹${commission.totalCommissionInr.toFixed(2)} Referral Cash`,
                message: isFirstReferredOrder
                  ? `${target.userName} completed their 1st order! Credited ₹${commission.flatBonusInr} + ₹${commission.percentCommissionInr.toFixed(2)} (0.7%).`.slice(0, 500)
                  : `Earned 0.7% (₹${commission.percentCommissionInr.toFixed(2)}) on ${target.userName}'s buy order ${target.order.orderCode}.`.slice(0, 500),
                timeAgo: timestamp,
                category: 'promo',
                read: false,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          }

          const notifId = makeDocId('notif');
          tx.set(doc(db, 'users', target.userId, 'notifications', notifId), {
            id: notifId,
            userId: target.userId,
            title: `Order Approved (${target.order.orderCode})`,
            message: `UTR ${target.utr} verified! ₹${settlement.principalCreditInr.toLocaleString('en-IN')} principal + ₹${tradingReward.toFixed(2)} (${boostCalc.commissionPct.toFixed(1)}%${boostCalc.boostApplied ? ' Boosted' : ''}${cashBonusLabel}) credited to INR Wallet.`,
            timeAgo: timestamp,
            category: 'investment',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const logId = makeDocId('aud');
          tx.set(doc(db, 'auditLogs', logId), {
            id: logId,
            actor: firebaseUser?.email || 'Super Admin',
            action: `Accepted ${target.order.orderCode} (UTR ${target.utr}) via ${target.poolUpiVpa}`.slice(0, 300),
            target: target.userName.slice(0, 160),
            timestamp: reviewedAt,
            createdAt: serverTimestamp(),
          });
        } else {
          const notifId = makeDocId('notif');
          tx.set(doc(db, 'users', target.userId, 'notifications', notifId), {
            id: notifId,
            userId: target.userId,
            title: `Order Rejected (${target.order.orderCode})`,
            message: (rejectionReason || 'Automated UTR verification declined.').slice(0, 500),
            timeAgo: timestamp,
            category: 'security',
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const logId = makeDocId('aud');
          tx.set(doc(db, 'auditLogs', logId), {
            id: logId,
            actor: firebaseUser?.email || 'Super Admin',
            action: `Rejected ${target.order.orderCode} (UTR ${target.utr}): ${rejectionReason || 'Declined'}`.slice(0, 300),
            target: target.userName.slice(0, 160),
            timestamp: reviewedAt,
            createdAt: serverTimestamp(),
          });
        }
        return { ok: true };
        });
      };

      try {
        return await runDecisionTransaction(true);
      } catch (txErr) {
        if (isPermissionDeniedError(txErr)) {
          return await runDecisionTransaction(false);
        }
        throw txErr;
      }
    } catch (err) {
      console.error(`orderRequests/${requestId} update failed`, err);
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Could not update order: ${err.message}. You can use Clear Stuck to remove a stuck/corrupted order.`
            : 'Could not update order. Use Clear Stuck if the order record is corrupted.',
      };
    } finally {
      releaseActionLock(lockKey);
    }
  };

  const handleAdminForceDeleteOrder = async (
    requestId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    const target = adminOrders.find((o) => o.id === requestId);
    try {
      await deleteDoc(doc(db, 'orderRequests', requestId));
      await appendAudit(
        `Force-cleared stuck order ${target?.order?.orderCode ?? target?.referenceId ?? requestId}`.slice(0, 300),
        (target?.userName ?? requestId).slice(0, 160)
      );
      showSaveConfirmation('Stuck Order Cleared', 'Removed from pending order queue.');
      return { ok: true };
    } catch (err) {
      console.error(`orderRequests/${requestId} delete failed`, err);
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Failed to force clear order: ${err.message}`
            : 'Failed to force clear stuck order.',
      };
    }
  };

  const handleAdminWithdrawalDecision = async (
    requestId: string,
    decision: 'accepted' | 'rejected',
    rejectionReason?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    const lockKey = `wd-dec-${requestId}`;
    if (!isAdmin || !acquireActionLock(lockKey)) {
      return { ok: false, error: 'Action already in progress.' };
    }
    const target = adminWithdrawals.find((w) => w.id === requestId);
    if (!target || target.status !== 'pending') {
      releaseActionLock(lockKey);
      return { ok: false, error: 'Withdrawal is no longer pending.' };
    }

    const timestamp = formatTimeNowLabel();
    const reviewedAt = `${formatTodayDateLabel()} · ${timestamp}`;
    const safeReason = (
      rejectionReason?.trim() || 'Payout failed: Primary method verification mismatch'
    ).slice(0, 300);

    const targetCollection =
      target.storageCollection === 'orderRequests'
        ? 'orderRequests'
        : 'withdrawalRequests';

    try {
      let txnIdToUpdate = target.transactionId;
      if (!txnIdToUpdate && target.userId && target.referenceId) {
        try {
          const txnQuery = await getDocs(
            query(
              collection(db, 'users', target.userId, 'transactions'),
              where('referenceId', '==', target.referenceId)
            )
          );
          txnIdToUpdate = txnQuery.docs[0]?.id;
        } catch {
          // Non-blocking fallback
        }
      }

      const result = await runTransaction(db, async (tx) => {
        const wdRef = doc(db, targetCollection, requestId);
        const wdSnap = await tx.get(wdRef);
        if (!wdSnap.exists() || wdSnap.data()?.status !== 'pending') {
          return { ok: false, error: 'Withdrawal was already updated or removed.' };
        }

        const targetUserRef = doc(db, 'users', target.userId);
        const targetUserSnap =
          decision === 'rejected' && target.userId ? await tx.get(targetUserRef) : null;

        const txnRef = txnIdToUpdate
          ? doc(db, 'users', target.userId, 'transactions', txnIdToUpdate)
          : null;
        const txnSnap = txnRef ? await tx.get(txnRef) : null;

        tx.update(
          wdRef,
          stripUndefined({
            status: decision,
            reviewedAt,
            rejectionReason: decision === 'rejected' ? safeReason : undefined,
            updatedAt: serverTimestamp(),
          })
        );

        if (txnRef && txnSnap && txnSnap.exists() && txnSnap.data()?.status === 'pending') {
          tx.update(
            txnRef,
            stripUndefined({
              status: decision === 'accepted' ? 'completed' : 'failed',
              subtitle:
                decision === 'accepted'
                  ? `${target.methodIdentifier} · Settled Automatically`.slice(0, 200)
                  : `${target.methodIdentifier} · Failed & Refunded`.slice(0, 200),
              note: decision === 'rejected' ? safeReason : undefined,
              updatedAt: serverTimestamp(),
            })
          );
        }

        if (decision === 'rejected' && targetUserSnap && targetUserSnap.exists()) {
          const currentWallet = Number(targetUserSnap.data()?.walletBalanceInr ?? 0);
          tx.update(targetUserRef, {
            walletBalanceInr: Math.round((currentWallet + target.amount) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        }

        const notifId = makeDocId('notif');
        tx.set(doc(db, 'users', target.userId, 'notifications', notifId), {
          id: notifId,
          userId: target.userId,
          title:
            decision === 'accepted'
              ? `Settlement Window Successful (${target.referenceId})`
              : `Settlement Window Failed (${target.referenceId})`,
          message:
            decision === 'accepted'
              ? `₹${target.amount.toLocaleString('en-IN')} settled to ${target.methodLabel} (${target.methodIdentifier}).`.slice(
                  0,
                  500
                )
              : `${safeReason} · ₹${target.amount.toLocaleString('en-IN')} refunded to wallet.`.slice(
                  0,
                  500
                ),
          timeAgo: timestamp,
          category: decision === 'accepted' ? 'wallet' : 'security',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const logId = makeDocId('aud');
        tx.set(doc(db, 'auditLogs', logId), {
          id: logId,
          actor: firebaseUser?.email || 'Super Admin',
          action:
            decision === 'accepted'
              ? `Approved withdrawal ${target.referenceId} (₹${target.amount}) → ${target.methodIdentifier}`.slice(
                  0,
                  300
                )
              : `Rejected withdrawal ${target.referenceId} (₹${target.amount}): ${safeReason}`.slice(
                  0,
                  300
                ),
          target: target.userName.slice(0, 160),
          timestamp: reviewedAt,
          createdAt: serverTimestamp(),
        });
        return { ok: true };
      });
      return result;
    } catch (err) {
      if (isPermissionDeniedError(err)) {
        setStatusResult({
          success: false,
          status: 'failed',
          actionType: 'withdraw',
          title: 'Firestore Rules Update Needed',
          subtitle: 'Settlement Window rules not yet live on project',
          amount: target.amount,
          referenceId: target.referenceId,
          timestamp,
          paymentMethod: `${target.methodLabel} (${target.methodIdentifier})`,
          errorReason:
            'Deploy the updated firestore.rules from owner account ima665931@gmail.com.',
        });
        return { ok: false, error: 'Permission denied updating withdrawal. Rules update may be needed.' };
      }
      console.error(`withdrawalRequests/${requestId} update failed`, err);
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Could not update withdrawal: ${err.message}`
            : 'Could not update withdrawal request.',
      };
    } finally {
      releaseActionLock(lockKey);
    }
  };

  const handleAdminForceDeleteWithdrawal = async (
    requestId: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    const target = adminWithdrawals.find((w) => w.id === requestId);
    const colName = target?.storageCollection === 'orderRequests' ? 'orderRequests' : 'withdrawalRequests';
    try {
      await deleteDoc(doc(db, colName, requestId));
      await appendAudit(
        `Force-cleared stuck withdrawal ${target?.referenceId ?? requestId}`.slice(0, 300),
        (target?.userName ?? requestId).slice(0, 160)
      );
      showSaveConfirmation('Stuck Withdrawal Cleared', 'Removed from pending settlement queue.');
      return { ok: true };
    } catch (err) {
      console.error(`${colName}/${requestId} delete failed`, err);
      return {
        ok: false,
        error:
          err instanceof Error
            ? `Failed to force clear withdrawal: ${err.message}`
            : 'Failed to force clear stuck withdrawal.',
      };
    }
  };

  const formatAdminErr = (err: unknown, fallback: string): string => {
    if (isPermissionDeniedError(err)) {
      return `${fallback} (Permission denied by Firestore rules — verify admin account & deployed rules.)`;
    }
    if (err instanceof Error && err.message) {
      return `${fallback} (${err.message.slice(0, 140)})`;
    }
    return fallback;
  };

  const handleAdminUpdateUser = async (
    userId: string,
    updates: Partial<AdminUserRecord>,
    auditAction: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) {
      return { ok: false, error: 'Admin access required.' };
    }
    const targetUser = adminUsers.find((u) => u.id === userId);
    const isProtectedTarget =
      userId === firebaseUser?.uid ||
      (targetUser?.email ?? '').trim().toLowerCase() === BOOTSTRAP_ADMIN_EMAIL ||
      Boolean(targetUser?.isPrimarySessionUser);

    if (
      isProtectedTarget &&
      ((updates.accountStatus !== undefined && updates.accountStatus !== 'active') ||
        updates.walletFrozen === true)
    ) {
      const msg = 'Primary admin account cannot be blocked, banned, or frozen.';
      showSaveConfirmation('Action Blocked', msg);
      return { ok: false, error: msg };
    }

    const firestoreUpdates: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    for (const [key, value] of Object.entries(updates)) {
      if (key === 'isPrimarySessionUser') continue;
      if (value === undefined) {
        if (
          key === 'statusReason' ||
          key === 'dailyWithdrawalCountLimit' ||
          key === 'dailyWithdrawalAmountLimit' ||
          key === 'withdrawalRuleNote' ||
          key === 'registeredDeviceId'
        ) {
          firestoreUpdates[key] = deleteField();
        }
        continue;
      }
      if (key === 'name' && typeof value === 'string') {
        const clean = value.trim().slice(0, 120);
        if (clean) firestoreUpdates[key] = clean;
      } else if (key === 'email' && typeof value === 'string') {
        const clean = value.trim().slice(0, 160);
        if (clean) firestoreUpdates[key] = clean;
      } else if (key === 'initials' && typeof value === 'string') {
        const clean = value.trim().slice(0, 4).toUpperCase();
        if (clean) firestoreUpdates[key] = clean;
      } else if (key === 'phone' && typeof value === 'string') {
        firestoreUpdates[key] = value.trim().slice(0, 32);
      } else if (key === 'upiId' && typeof value === 'string') {
        const clean = value.trim().slice(0, 120);
        if (clean) firestoreUpdates[key] = clean;
      } else if (key === 'statusReason' && typeof value === 'string') {
        const clean = value.trim().slice(0, 300);
        firestoreUpdates[key] = clean ? clean : deleteField();
      } else if (key === 'withdrawalRuleNote' && typeof value === 'string') {
        const clean = value.trim().slice(0, 300);
        firestoreUpdates[key] = clean ? clean : deleteField();
      } else if (key === 'dailyWithdrawalCountLimit') {
        const num = Math.round(Number(value));
        firestoreUpdates[key] =
          Number.isFinite(num) && num >= 1 ? Math.min(500, num) : deleteField();
      } else if (key === 'dailyWithdrawalAmountLimit') {
        const num = Math.round(Number(value));
        firestoreUpdates[key] =
          Number.isFinite(num) && num >= 1 ? Math.min(10000000, num) : deleteField();
      } else {
        firestoreUpdates[key] = value;
      }
    }

    try {
      await updateDoc(doc(db, 'users', userId), firestoreUpdates);
      await appendAudit(auditAction, updates.name ?? targetUser?.name ?? userId);
      showSaveConfirmation('User Updated', `${updates.name ?? targetUser?.name ?? 'User'}: ${auditAction}`);
      return { ok: true };
    } catch (err) {
      console.error(`Admin update user failed (${userId}):`, err);
      return { ok: false, error: formatAdminErr(err, 'Failed to update user.') };
    }
  };

  const handleAdminAdjustUserWallet = async (
    userId: string,
    mode: 'credit' | 'debit' | 'set',
    amountInr: number,
    note: string
  ): Promise<{ ok: boolean; error?: string; nextBalance?: number }> => {
    if (!isAdmin) {
      return { ok: false, error: 'Admin access required.' };
    }
    const targetUser = adminUsers.find((u) => u.id === userId);
    if (!targetUser) {
      return { ok: false, error: 'Selected user was not found.' };
    }
    const result = applyWalletAdjustment({
      currentBalance: targetUser.walletBalanceInr,
      mode,
      amount: amountInr,
    });
    if (!result.ok) {
      return { ok: false, error: result.error ?? 'Invalid wallet adjustment amount.' };
    }

    const timestamp = formatTimeNowLabel();
    const notifId = makeDocId('notif');
    const logId = makeDocId('aud');
    const cleanActor = (firebaseUser?.email || 'Super Admin').trim().slice(0, 120) || 'Super Admin';
    const cleanTarget = (targetUser.name || userId).trim().slice(0, 160);
    const cleanNote = note.trim().slice(0, 60);
    const actionText = `Wallet ${mode} ₹${amountInr.toLocaleString('en-IN')} → ₹${result.nextBalance.toLocaleString('en-IN')}${cleanNote ? ` (${cleanNote})` : ''}`.slice(0, 300);

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', userId), {
        walletBalanceInr: result.nextBalance,
        updatedAt: serverTimestamp(),
      });
      // Intentionally do NOT create a user transaction history row for Admin wallet adjustments
      batch.set(doc(db, 'users', userId, 'notifications', notifId), {
        id: notifId,
        userId,
        title: 'Wallet Balance Updated',
        message: `Balance adjusted to ₹${result.nextBalance.toLocaleString('en-IN')}.`.slice(0, 500),
        timeAgo: timestamp,
        category: 'wallet',
        read: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actor: cleanActor,
        action: actionText,
        target: cleanTarget,
        timestamp: `${formatTodayDateLabel()} · ${timestamp}`,
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      showSaveConfirmation(
        'Wallet Balance Updated',
        `${cleanTarget} now has ₹${result.nextBalance.toLocaleString('en-IN')}.`
      );
      return { ok: true, nextBalance: result.nextBalance };
    } catch (err) {
      console.error(`Admin wallet adjust failed (${userId}):`, err);
      return { ok: false, error: formatAdminErr(err, 'Failed to update wallet balance.') };
    }
  };

  const handleAdminResetDeviceLock = async (
    deviceId: string,
    userId: string,
    userName: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    if (!deviceId && !userId) return { ok: false, error: 'Missing device lock identifier.' };
    try {
      if (deviceId) {
        await deleteDoc(doc(db, 'deviceLocks', deviceId));
      }
      if (userId) {
        await updateDoc(doc(db, 'users', userId), {
          registeredDeviceId: deleteField(),
          updatedAt: serverTimestamp(),
        });
      }
      const displayName = userName || userId || 'User';
      await appendAudit(`Unlocked device lock ${deviceId ? `${deviceId.slice(0, 14)}…` : ''}`, displayName);
      showSaveConfirmation('Device Lock Cleared', `${displayName} can re-register on a new device.`);
      return { ok: true };
    } catch (err) {
      console.error(`Reset device lock failed (${deviceId}):`, err);
      return { ok: false, error: formatAdminErr(err, 'Failed to clear device lock.') };
    }
  };

  const handleAdminSendNotification = async (input: {
    targetMode: 'all' | 'user';
    targetUserId?: string;
    category: 'wallet' | 'investment' | 'security' | 'promo';
    title: string;
    message: string;
  }): Promise<{ ok: boolean; error?: string; sentCount?: number }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    const cleanTitle = input.title.trim().slice(0, 160);
    const cleanMessage = input.message.trim().slice(0, 500);
    if (!cleanTitle || !cleanMessage) {
      return { ok: false, error: 'Title and message are required.' };
    }
    const timestamp = formatTimeNowLabel();
    const recipients =
      input.targetMode === 'all'
        ? adminUsers
        : adminUsers.filter((u) => u.id === input.targetUserId);
    if (recipients.length === 0) {
      return { ok: false, error: 'No matching recipient user found.' };
    }

    try {
      const chunkSize = 400;
      for (let i = 0; i < recipients.length; i += chunkSize) {
        const chunk = recipients.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const recipient of chunk) {
          const notifId = makeDocId('notif');
          batch.set(doc(db, 'users', recipient.id, 'notifications', notifId), {
            id: notifId,
            userId: recipient.id,
            title: cleanTitle,
            message: cleanMessage,
            timeAgo: timestamp,
            category: input.category,
            read: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      const targetLabel =
        input.targetMode === 'all'
          ? `All Users (${recipients.length})`
          : recipients[0]?.name || input.targetUserId || 'User';
      await appendAudit(
        `Sent ${input.category} notification: "${cleanTitle.slice(0, 100)}"`,
        targetLabel
      );
      showSaveConfirmation('Notification Sent', `Delivered to ${targetLabel}.`);
      return { ok: true, sentCount: recipients.length };
    } catch (err) {
      console.error('Admin send notification failed:', err);
      return { ok: false, error: formatAdminErr(err, 'Failed to deliver notification.') };
    }
  };

  const handleAdminSaveOrderFeedConfig = async (
    config: OrderFeedConfig
  ): Promise<{ ok: boolean; error?: string; config?: OrderFeedConfig }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    const clean = sanitizeOrderFeedConfig(config);
    try {
      await setDoc(doc(db, 'platformConfig', 'orderFeed'), {
        id: 'orderFeed',
        visibleOrderCount: clean.visibleOrderCount,
        minVisibleOrderCount: clean.minVisibleOrderCount,
        maxVisibleOrderCount: clean.maxVisibleOrderCount,
        minOrderAmountInr: clean.minOrderAmountInr,
        maxOrderAmountInr: clean.maxOrderAmountInr,
        pointDiscountEnabled: clean.pointDiscountEnabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Save order feed config failed:', err);
      return { ok: false, error: formatAdminErr(err, 'Failed to save live order feed settings to Firestore.') };
    }

    try {
      localStorage.setItem('bropay_order_feed_config_v1', JSON.stringify(clean));
      localStorage.setItem(
        'bropay_point_system_enabled',
        clean.pointDiscountEnabled ? 'true' : 'false'
      );
    } catch {
      // ignore storage errors
    }
    setOrderFeedConfig(clean);
    fetch('/api/orders/config', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(clean),
    }).catch(() => {});
    await appendAudit(
      `Updated order feed: ${clean.minVisibleOrderCount}–${clean.maxVisibleOrderCount} orders, ₹${clean.minOrderAmountInr.toLocaleString('en-IN')}–₹${clean.maxOrderAmountInr.toLocaleString('en-IN')}, Point System ${clean.pointDiscountEnabled ? 'ON' : 'OFF'}`,
      'Order Feed Config'
    );
    showSaveConfirmation(
      'Order Feed Saved',
      `${clean.minVisibleOrderCount}–${clean.maxVisibleOrderCount} orders · ₹${clean.minOrderAmountInr.toLocaleString('en-IN')}–₹${clean.maxOrderAmountInr.toLocaleString('en-IN')}`
    );
    return { ok: true, config: clean };
  };

  const handleAddPoolUpi = async (input: {
    vpa: string;
    payeeName: string;
    bankName: string;
    dailyLimitInr: number;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    const cleanVpa = input.vpa.trim().toLowerCase().slice(0, 120);
    const cleanPayee = input.payeeName.trim().slice(0, 120);
    const cleanBank = input.bankName.trim().slice(0, 120);
    const safeLimit = Math.min(100000000, Math.max(1000, Math.round(Number(input.dailyLimitInr) || 500000)));
    if (!cleanVpa || !cleanPayee || !cleanBank) {
      return { ok: false, error: 'VPA, Payee name, and Bank name are required.' };
    }
    const poolId = makeDocId('pool');
    const nextItem: PoolUpiAccount = {
      id: poolId,
      vpa: cleanVpa,
      payeeName: cleanPayee,
      bankName: cleanBank,
      poolCode: `POOL-${String(upiPool.length + 1).padStart(2, '0')}`,
      active: true,
      dailyLimitInr: safeLimit,
      collectedInr: 0,
      txnCount: 0,
    };
    try {
      await setDoc(doc(db, 'upiPool', poolId), {
        ...nextItem,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await appendAudit(`Added pool UPI ${cleanVpa} (${cleanBank})`, 'UPI Treasury Pool');
      showSaveConfirmation('Pool UPI Added', `${cleanVpa} is now active for order rotation.`);
      return { ok: true };
    } catch (err) {
      console.error(`Add pool UPI failed (${poolId}):`, err);
      return { ok: false, error: formatAdminErr(err, 'Failed to add pool UPI.') };
    }
  };

  const handleTogglePoolUpi = async (poolId: string): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    const found = upiPool.find((p) => p.id === poolId);
    if (!found) return { ok: false, error: 'Pool UPI entry not found.' };
    try {
      await updateDoc(doc(db, 'upiPool', poolId), {
        active: !found.active,
        updatedAt: serverTimestamp(),
      });
      await appendAudit(
        `${found.active ? 'Paused' : 'Enabled'} pool UPI ${found.vpa}`,
        'UPI Treasury Pool'
      );
      showSaveConfirmation(
        found.active ? 'Pool UPI Paused' : 'Pool UPI Enabled',
        found.vpa
      );
      return { ok: true };
    } catch (err) {
      console.error(`Toggle pool UPI failed (${poolId}):`, err);
      return { ok: false, error: formatAdminErr(err, 'Failed to update pool UPI status.') };
    }
  };

  const handleDeletePoolUpi = async (poolId: string): Promise<{ ok: boolean; error?: string }> => {
    if (!isAdmin) return { ok: false, error: 'Admin access required.' };
    if (upiPool.length <= 1) {
      return { ok: false, error: 'At least one UPI ID must remain in the pool.' };
    }
    const found = upiPool.find((p) => p.id === poolId);
    try {
      await deleteDoc(doc(db, 'upiPool', poolId));
      if (found) {
        await appendAudit(`Removed pool UPI ${found.vpa}`, 'UPI Treasury Pool');
        showSaveConfirmation('Pool UPI Deleted', found.vpa);
      }
      return { ok: true };
    } catch (err) {
      console.error(`Delete pool UPI failed (${poolId}):`, err);
      return { ok: false, error: formatAdminErr(err, 'Failed to delete pool UPI.') };
    }
  };

  const handleRedeemHolding = async (holding: ActiveInvestment) => {
    const lockKey = `redeem-${holding.id}`;
    if (!firebaseUser || !acquireActionLock(lockKey)) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const txnId = makeDocId('txn');

    try {
      const redeemedAmount = await runTransaction(db, async (tx) => {
        const holdRef = doc(db, 'users', uid, 'holdings', holding.id);
        const userRef = doc(db, 'users', uid);
        const holdSnap = await tx.get(holdRef);
        const userSnap = await tx.get(userRef);
        if (!holdSnap.exists() || !userSnap.exists()) return null;

        const hd = holdSnap.data();
        const ud = userSnap.data();
        if (ud?.accountStatus !== 'active' || ud?.walletFrozen === true) return null;
        if (hd.category === 'USDT') return null;

        const redeemValue = Math.max(0, Number(hd.currentValue ?? 0));
        const serverWallet = Number(ud.walletBalanceInr ?? 0);
        const nextBalance = Math.round((serverWallet + redeemValue) * 100) / 100;

        tx.delete(holdRef);
        tx.update(userRef, {
          walletBalanceInr: nextBalance,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: `Redeemed ${String(hd.planName || holding.planName)}`,
          subtitle: 'Portfolio Redemption',
          type: 'returns',
          amount: redeemValue,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Wallet',
          categoryTag: 'Redemption',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return redeemValue;
      });

      if (redeemedAmount === null) return;

      setStatusResult({
        success: true,
        actionType: 'redeem',
        title: 'Holding Redeemed',
        subtitle: `${holding.planName} credited to wallet`,
        amount: redeemedAmount,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Wallet',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}/holdings/${holding.id}`);
    } finally {
      releaseActionLock(lockKey);
    }
  };

  const handleAddPaymentMethod = async (method: Omit<PaymentMethod, 'id'>) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const pmId = makeDocId('pm');
    try {
      const batch = writeBatch(db);
      if (method.isPrimary) {
        for (const existing of paymentMethods) {
          if (existing.isPrimary) {
            batch.update(doc(db, 'users', uid, 'paymentMethods', existing.id), {
              isPrimary: false,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
      batch.set(doc(db, 'users', uid, 'paymentMethods', pmId), {
        id: pmId,
        userId: uid,
        kind: method.kind,
        label: method.label.slice(0, 80),
        identifier: method.identifier.slice(0, 120),
        isPrimary: paymentMethods.length === 0 ? true : method.isPrimary,
        provider: method.provider.slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      if (method.kind === 'upi') {
        const lookupEntries = buildUserLookupEntries({
          upiId: user.upiId,
          linkedUpis: [method.identifier],
        });
        for (const entry of lookupEntries) {
          if (!entry.lookupId.startsWith('lk_upi_')) continue;
          try {
            const lkRef = doc(db, 'recipientLookups', entry.lookupId);
            const lkSnap = await getDoc(lkRef);
            if (!lkSnap.exists()) {
              await setDoc(lkRef, {
                id: entry.lookupId,
                userId: uid,
                displayName: user.name,
                initials: user.initials,
                handleLabel: entry.handleLabel,
                matchType: 'upi',
                active: true,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            }
          } catch {
            // Non-blocking lookup registration
          }
        }
      }
      showSaveConfirmation(
        method.kind === 'bank' ? 'Bank Account Added' : 'UPI ID Added',
        `${method.provider} saved securely with masked protection`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${uid}/paymentMethods/${pmId}`);
    }
  };

  const handleSetPrimaryMethod = async (id: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    try {
      const batch = writeBatch(db);
      for (const pm of paymentMethods) {
        const shouldBePrimary = pm.id === id;
        if (pm.isPrimary !== shouldBePrimary) {
          batch.update(doc(db, 'users', uid, 'paymentMethods', pm.id), {
            isPrimary: shouldBePrimary,
            updatedAt: serverTimestamp(),
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/paymentMethods`);
    }
  };

  const handleUpdatePaymentMethod = async (
    oldId: string,
    updated: Omit<PaymentMethod, 'id'>
  ) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const existing = paymentMethods.find((pm) => pm.id === oldId);
    const newId = makeDocId('pm');
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'paymentMethods', oldId));
      batch.set(doc(db, 'users', uid, 'paymentMethods', newId), {
        id: newId,
        userId: uid,
        kind: updated.kind,
        label: updated.label.slice(0, 80),
        identifier: updated.identifier.slice(0, 120),
        isPrimary: existing ? existing.isPrimary : updated.isPrimary,
        provider: updated.provider.slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      showSaveConfirmation(
        updated.kind === 'bank' ? 'Bank Details Updated' : 'UPI Details Updated',
        'Changes saved securely'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/paymentMethods/${oldId}`);
    }
  };

  const handleDeletePaymentMethod = async (id: string) => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const target = paymentMethods.find((pm) => pm.id === id);
    const remaining = paymentMethods.filter((pm) => pm.id !== id);
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'users', uid, 'paymentMethods', id));
      if (target?.isPrimary && remaining.length > 0) {
        batch.update(doc(db, 'users', uid, 'paymentMethods', remaining[0].id), {
          isPrimary: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      showSaveConfirmation('Payout Method Removed', 'Saved payout method deleted');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/paymentMethods/${id}`);
    }
  };

  const handleCompleteReferralJoin = async (referralId: string) => {
    if (!isAdmin || !firebaseUser) return;
    const uid = firebaseUser.uid;
    const found = referrals.find((r) => r.id === referralId);
    if (!found || found.status === 'joined') return;
    try {
      await updateDoc(doc(db, 'users', uid, 'referrals', referralId), {
        status: 'joined',
        pointsAwarded: found.pointsAwarded + JOIN_COMPLETION_BONUS_POINTS,
        updatedAt: serverTimestamp(),
      });
      await addNotification(
        `${found.friendName} joined BroPay!`,
        `+${JOIN_COMPLETION_BONUS_POINTS} referral completion bonus points added to your balance.`,
        'promo'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/referrals/${referralId}`);
    }
  };

  const handleClaimDailyCheckIn = async () => {
    if (!firebaseUser || !acquireActionLock('daily-checkin')) return;
    const uid = firebaseUser.uid;
    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const rewId = makeDocId('rew-chk');
    const txnId = makeDocId('txn-chk');
    const notifId = makeDocId('notif');

    try {
      const claimed = await runTransaction(db, async (tx) => {
        const userRef = doc(db, 'users', uid);
        const userSnap = await tx.get(userRef);
        const ud = userSnap.data();
        if (!userSnap.exists() || ud?.accountStatus !== 'active' || ud?.walletFrozen === true) {
          return null;
        }
        const evalRes = evaluateDailyCheckIn({
          lastCheckInDate: typeof ud.dailyCheckInDate === 'string' ? ud.dailyCheckInDate : undefined,
          currentStreak: typeof ud.dailyCheckInStreak === 'number' ? ud.dailyCheckInStreak : undefined,
        });
        if (!evalRes.canClaimToday) return null;

        tx.update(userRef, {
          walletBalanceInr: increment(evalRes.rewardInr),
          dailyCheckInDate: evalRes.todayKey,
          dailyCheckInStreak: evalRes.nextStreak,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'rewards', rewId), {
          id: rewId,
          userId: uid,
          title: `Daily Check-In Bonus (Day ${evalRes.nextStreak})`,
          category: 'Daily Check-In',
          amountInr: evalRes.rewardInr,
          timestamp: `Today · ${timestamp}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: `Daily Check-In · Day ${evalRes.nextStreak}`,
          subtitle: 'BroPay Daily Streak Reward',
          type: 'returns',
          amount: evalRes.rewardInr,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Rewards',
          categoryTag: 'Daily Check-In',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: `Daily Check-In Claimed (+₹${evalRes.rewardInr})`,
          message: `Day ${evalRes.nextStreak} reward credited directly to your wallet balance.`,
          timeAgo: timestamp,
          category: 'promo',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return evalRes;
      });

      if (!claimed) return;

      setStatusResult({
        success: true,
        status: 'success',
        actionType: 'deposit',
        title: 'Daily Check-In Claimed',
        subtitle: `Day ${claimed.nextStreak} streak cash credited`,
        amount: claimed.rewardInr,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Daily Rewards',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    } finally {
      releaseActionLock('daily-checkin');
    }
  };

  const handleClaimOrderMilestone = async (targetCount: number) => {
    const lockKey = `milestone-${targetCount}`;
    if (!firebaseUser || !acquireActionLock(lockKey)) return;
    const uid = firebaseUser.uid;
    const milestone = ORDER_MILESTONES.find((m) => m.count === targetCount);
    if (!milestone) {
      releaseActionLock(lockKey);
      return;
    }

    const ref = generateTxnRef();
    const timestamp = formatTimeNowLabel();
    const rewId = makeDocId('rew-mil');
    const txnId = makeDocId('txn-mil');
    const notifId = makeDocId('notif');

    const lifetimeCompletedOrders = computeLifetimeCompletedBuyOrders(transactions);

    try {
      const claimed = await runTransaction(db, async (tx) => {
        const userRef = doc(db, 'users', uid);
        const userSnap = await tx.get(userRef);
        const ud = userSnap.data();
        if (!userSnap.exists() || ud?.accountStatus !== 'active' || ud?.walletFrozen === true) {
          return false;
        }
        const milestoneEval = evaluateOrderMilestones({
          totalCompletedOrders: lifetimeCompletedOrders,
          claimedCount:
            typeof ud.claimedOrderMilestonesCount === 'number'
              ? ud.claimedOrderMilestonesCount
              : undefined,
        });
        const isClaimable = milestoneEval.claimableMilestones.some(
          (m) => m.count === targetCount
        );
        if (!isClaimable) return false;

        tx.update(userRef, {
          walletBalanceInr: increment(milestone.bonusInr),
          claimedOrderMilestonesDate: milestoneEval.todayKey,
          claimedOrderMilestonesCount: targetCount,
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'rewards', rewId), {
          id: rewId,
          userId: uid,
          title: `${milestone.label} Milestone Bonus`,
          category: 'Order Milestone',
          amountInr: milestone.bonusInr,
          timestamp: `Today · ${timestamp}`,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'transactions', txnId), {
          id: txnId,
          userId: uid,
          referenceId: ref,
          title: `${milestone.label} Bonus`,
          subtitle: `Completed ${targetCount} lifetime buy orders (One-Time Milestone)`,
          type: 'returns',
          amount: milestone.bonusInr,
          status: 'completed',
          timestamp,
          dateLabel: 'Today',
          paymentMethod: 'BroPay Rewards',
          categoryTag: 'Order Milestone',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tx.set(doc(db, 'users', uid, 'notifications', notifId), {
          id: notifId,
          userId: uid,
          title: `Milestone Bonus +₹${milestone.bonusInr} Credited`,
          message: `Completed ${milestone.label} total! One-time +₹${milestone.bonusInr} added to your wallet.`,
          timeAgo: timestamp,
          category: 'promo',
          read: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return true;
      });

      if (!claimed) return;

      setStatusResult({
        success: true,
        status: 'success',
        actionType: 'deposit',
        title: `${milestone.label} Unlocked`,
        subtitle: `${targetCount} Lifetime Orders Completed · One-Time Bonus`,
        amount: milestone.bonusInr,
        referenceId: ref,
        timestamp,
        paymentMethod: 'BroPay Milestone Rewards',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    } finally {
      releaseActionLock(lockKey);
    }
  };

  const handleContactSupport = async (topic: string) => {
    await addNotification(
      'Support Ticket Created',
      `BroPay Support Desk received: "${topic.slice(0, 72)}"`,
      'security'
    );
  };

  const handleMarkAllNotificationsRead = async () => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const unread = notifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const n of unread) {
        batch.update(doc(db, 'users', uid, 'notifications', n.id), {
          read: true,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}/notifications`);
    }
  };

  const handleDeleteAccountPermanently = async () => {
    const authUser = auth.currentUser || firebaseUser;
    if (!authUser) {
      throw new Error('Your session has expired. Please sign in again to delete your account.');
    }
    const uid = authUser.uid;

    // Refresh recent Google login on Web before destructive deletion so deleteUser() succeeds cleanly
    if (!Capacitor.isNativePlatform()) {
      const lastSignInMs = authUser.metadata?.lastSignInTime
        ? new Date(authUser.metadata.lastSignInTime).getTime()
        : 0;
      if (!lastSignInMs || Date.now() - lastSignInMs > 4 * 60 * 1000) {
        await reauthenticateWithPopup(authUser, googleProvider);
      }
    }

    const refsToDelete: ReturnType<typeof doc>[] = [];
    const subcollections = [
      'transactions',
      'holdings',
      'paymentMethods',
      'linkedUpiAccounts',
      'priceAlerts',
      'notifications',
      'referrals',
      'rewards',
    ];

    for (const sub of subcollections) {
      const snap = await getDocs(collection(db, 'users', uid, sub));
      snap.forEach((d) => refsToDelete.push(d.ref));
    }

    const [ordersSnap, withdrawalsSnap] = await Promise.all([
      getDocs(query(collection(db, 'orderRequests'), where('userId', '==', uid))),
      getDocs(query(collection(db, 'withdrawalRequests'), where('userId', '==', uid))),
    ]);
    ordersSnap.forEach((d) => refsToDelete.push(d.ref));
    withdrawalsSnap.forEach((d) => refsToDelete.push(d.ref));

    const lookupEntries = buildUserLookupEntries({
      phone: user.phone,
      upiId: user.upiId,
      linkedUpis: linkedUpiAccounts.map((a) => a.upiId),
    });
    for (const entry of lookupEntries) {
      try {
        const lkSnap = await getDoc(doc(db, 'recipientLookups', entry.lookupId));
        if (lkSnap.exists() && lkSnap.data()?.userId === uid) {
          refsToDelete.push(lkSnap.ref);
        }
      } catch {
        // Skip inaccessible lookup record
      }
    }

    const candidateRefCodes = new Set([
      generateReferralCode(user.name),
      generateReferralCode(authUser.displayName || user.name),
    ]);
    for (const codeId of candidateRefCodes) {
      if (!codeId) continue;
      try {
        const refCodeSnap = await getDoc(doc(db, 'referralCodes', codeId));
        if (refCodeSnap.exists() && refCodeSnap.data()?.userId === uid) {
          refsToDelete.push(refCodeSnap.ref);
        }
      } catch {
        // Skip inaccessible referral code record
      }
    }

    refsToDelete.push(doc(db, 'users', uid));

    // Commit deletions in safe chunks (<= 400 per Firestore WriteBatch)
    for (let i = 0; i < refsToDelete.length; i += 400) {
      const batch = writeBatch(db);
      const chunk = refsToDelete.slice(i, i + 400);
      for (const ref of chunk) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    try {
      await deleteUser(authUser);
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/requires-recent-login') {
        if (!Capacitor.isNativePlatform()) {
          await reauthenticateWithPopup(authUser, googleProvider);
          await deleteUser(authUser);
        } else {
          await signOut(auth).catch(() => {});
          throw new Error(
            'For security, please sign back in with Google and tap Delete Account once more.'
          );
        }
      } else {
        throw err;
      }
    }

    try {
      window.localStorage.removeItem('bropay_has_session');
      window.localStorage.removeItem('bropay_biometric_lock');
    } catch {
      // ignore storage errors
    }
    resetUserScopedState();
    setAuthStage('auth');
    setActiveTab('home');
    setIsVaultUnlocked(true);
  };

  // Request native/browser push permissions & dispatch periodic motivational buy-reward nudge
  useEffect(() => {
    if (authStage !== 'app' || !firebaseUser || !primaryAdminUser) return;
    if (primaryAdminUser.accountStatus !== 'active') return;
    void requestPushNotificationPermission();
    if (!settings.pushAlerts || buyNudgeTriggeredRef.current) return;
    buyNudgeTriggeredRef.current = true;

    const COOLDOWN_MS = 2 * 60 * 60 * 1000;
    try {
      const lastNudge = Number(
        window.localStorage.getItem('bropay_last_buy_nudge_at') || '0'
      );
      if (Number.isFinite(lastNudge) && Date.now() - lastNudge < COOLDOWN_MS) {
        return;
      }
      window.localStorage.setItem('bropay_last_buy_nudge_at', String(Date.now()));
    } catch {
      // ignore storage errors
    }

    const timer = window.setTimeout(() => {
      const welcomeActive =
        typeof user.welcomeOfferExpiresAt === 'number' &&
        user.welcomeOfferExpiresAt > Date.now();
      const nudge = pickMotivationalBuyAlert({
        welcomeActive,
        boostPct: welcomeActive ? 5.0 : 3.7,
        todayCompletedOrders: todayOrderCounts.buySuccess,
        firstBuyClaimed,
      });
      void addNotification(nudge.title, nudge.body, 'promo');
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [
    addNotification,
    authStage,
    firebaseUser,
    firstBuyClaimed,
    primaryAdminUser,
    settings.pushAlerts,
    todayOrderCounts.buySuccess,
    user.welcomeOfferExpiresAt,
  ]);

  if (isNativeAuthBridge) {
    return <NativeAuthBridge initialState={nativeAuthBridgeState} />;
  }

  if (checkingNetwork && !networkDecision) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex flex-col items-center justify-center gap-4 px-6">
        <BroPayLogo size="lg" />
        <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        <p className="text-xs text-neutral-500">Verifying Indian network security...</p>
      </div>
    );
  }

  if (networkDecision && !networkDecision.allowed) {
    return (
      <NetworkAccessGate
        decision={networkDecision}
        checking={checkingNetwork}
        onRetry={() => {
          void verifyNetworkAccess();
        }}
      />
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex flex-col items-center justify-center gap-4 px-6">
        <BroPayLogo size="lg" />
        <div className="w-8 h-8 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
        <p className="text-xs text-neutral-500">Connecting to BroPay...</p>
      </div>
    );
  }

  if (authStage !== 'app' || !firebaseUser) {
    return (
      <>
        {(appUpdateInfo?.apkUpdate.forceUpdate ||
          (Capacitor.isNativePlatform() && appUpdateInfo?.apkUpdate.hasUpdate)) && (
          <AppUpdateBanner
            updateInfo={appUpdateInfo}
            dismissed={false}
            downloadProgress={apkDownloadProgress}
            downloadStatusMessage={apkDownloadStatus}
            readyToInstall={apkReadyToInstall}
            onDismiss={() => {}}
            onRefreshWeb={handleRefreshWeb}
            onDownloadApk={handleDownloadApk}
            onOpenBrowserDownload={handleOpenBrowserApkDownload}
          />
        )}
        <SplashAndOnboarding
          stage={authStage === 'app' ? 'auth' : authStage}
          onStageChange={(next) => {
            if (next === 'app') return;
            setAuthStage(next);
          }}
          onGoogleLogin={handleGoogleLogin}
          authNotice={bannedAuthNotice}
          onDismissNotice={() => setBannedAuthNotice(null)}
        />
      </>
    );
  }

  if (settings.biometricLock && !isVaultUnlocked) {
    return (
      <>
        {(appUpdateInfo?.apkUpdate.forceUpdate ||
          (Capacitor.isNativePlatform() && appUpdateInfo?.apkUpdate.hasUpdate)) && (
          <AppUpdateBanner
            updateInfo={appUpdateInfo}
            dismissed={false}
            downloadProgress={apkDownloadProgress}
            downloadStatusMessage={apkDownloadStatus}
            readyToInstall={apkReadyToInstall}
            onDismiss={() => {}}
            onRefreshWeb={handleRefreshWeb}
            onDownloadApk={handleDownloadApk}
            onOpenBrowserDownload={handleOpenBrowserApkDownload}
          />
        )}
        <BiometricLockGate
          user={user}
          onUnlock={() => setIsVaultUnlocked(true)}
          onLogout={() => {
            void handleLogout();
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-neutral-200 p-5 justify-between">
        <div className="space-y-8">
          <BroPayLogo size="md" />

          <nav aria-label="Main navigation" className="space-y-1.5">
            {TAB_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = !isAdminView && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectMainTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full min-h-[46px] px-4 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#FFD600] text-[#0A0A0A]'
                      : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setWithdrawalViewOpen(false);
                setHistoryViewOpen(false);
                setRewardsViewOpen(false);
                setIsAdminView((prev) => !prev);
              }}
              data-testid="sidebar-admin-panel-btn"
              className={`w-full min-h-[44px] px-3.5 rounded-xl border text-xs font-bold flex items-center justify-between transition-colors ${
                isAdminView
                  ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                  : 'bg-neutral-50 border-neutral-200 hover:border-amber-400 text-neutral-950'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <AdminCrestIcon className="w-5 h-5 shrink-0" />
                <span>Admin Panel</span>
              </span>
              {totalPendingAdminCount > 0 && (
                <span
                  className={`font-mono font-extrabold text-[11px] tabular-nums ${
                    isAdminView ? 'text-[#0A0A0A]' : 'text-amber-700'
                  }`}
                >
                  {totalPendingAdminCount}
                </span>
              )}
            </button>
          )}

          <div className="p-3.5 rounded-xl bg-neutral-50 border border-neutral-200 flex items-center gap-3">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-lg object-cover shrink-0 border border-amber-300"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg bg-[#FFD600] text-[#0A0A0A] font-bold text-xs flex items-center justify-center shrink-0">
                {user.initials}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-neutral-950 truncate">{user.name}</p>
              <p className="text-[11px] text-neutral-500 truncate">
                {user.email}
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        {/* Compact Top Bar (<= 52px on mobile to keep sticky chrome < 15%) */}
        <header className="sticky top-0 z-30 min-h-[52px] lg:min-h-[64px] safe-pt bg-white/95 backdrop-blur-md border-b border-neutral-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <BroPayLogo size="sm" />
          </div>
          <div className="hidden lg:block">
            <p className="text-xs text-neutral-500">
              {isAdmin && isAdminView
                ? 'BroPay Super Admin · Order Approvals, Users, Wallets & UPI Pool'
                : 'BroPay Command Center · All prices & payouts in INR'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setWithdrawalViewOpen(false);
                  setHistoryViewOpen(false);
                  setRewardsViewOpen(false);
                  setIsAdminView((prev) => !prev);
                }}
                aria-label="Toggle Admin Panel"
                data-testid="header-admin-panel-btn"
                className={`lg:hidden min-h-[40px] px-2.5 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-bold transition-colors ${
                  isAdminView
                    ? 'bg-[#FFD600] border-[#FFD600] text-[#0A0A0A]'
                    : 'bg-neutral-50 border-neutral-200 text-amber-700'
                }`}
              >
                <AdminCrestIcon className="w-5 h-5 shrink-0" />
                <span>Admin</span>
                {totalPendingAdminCount > 0 && (
                  <span className="font-mono">{totalPendingAdminCount}</span>
                )}
              </button>
            )}

            {settings.biometricLock && (
              <button
                type="button"
                onClick={handleLockVaultNow}
                aria-label="Lock wallet vault"
                title="Lock wallet vault"
                className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center gap-1.5 text-neutral-700 hover:text-amber-700 transition-colors"
              >
                <VaultLockIcon className="w-5 h-5 shrink-0" />
                <span className="hidden sm:inline text-xs font-semibold">Lock</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={themeMode === 'dark' ? 'Switch to Day theme' : 'Switch to Night theme'}
              title={themeMode === 'dark' ? 'Switch to Day mode' : 'Switch to Night mode'}
              data-testid="theme-toggle-btn"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center gap-1.5 text-neutral-700 hover:text-amber-700 transition-colors"
            >
              {themeMode === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-500 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 shrink-0" />
              )}
              <span className="hidden sm:inline text-xs font-semibold">
                {themeMode === 'dark' ? 'Day' : 'Night'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setNotificationsOpen(true)}
              aria-label={`Open notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
              className="relative min-h-[40px] min-w-[40px] px-2.5 rounded-xl bg-neutral-50 border border-neutral-200 hover:border-amber-400 flex items-center justify-center gap-1.5 text-neutral-700 hover:text-amber-700 transition-colors"
            >
              <NotificationBellIcon className="w-5 h-5 shrink-0" hasUnread={unreadCount > 0} />
              {unreadCount > 0 && (
                <span className="text-[11px] font-mono font-bold text-amber-700 tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-4 pb-28 lg:pb-10">
          <PullToRefresh onRefresh={() => runAppUpdateCheck({ forceRefresh: true })}>
          <AppUpdateBanner
            updateInfo={appUpdateInfo}
            dismissed={updateBannerDismissed}
            downloadProgress={apkDownloadProgress}
            downloadStatusMessage={apkDownloadStatus}
            readyToInstall={apkReadyToInstall}
            onDismiss={() => setUpdateBannerDismissed(true)}
            onRefreshWeb={handleRefreshWeb}
            onDownloadApk={handleDownloadApk}
            onOpenBrowserDownload={handleOpenBrowserApkDownload}
          />

          {heldOrder && !isAdminView && (
            <div
              role="region"
              aria-label="Held order session"
              data-testid="held-order-banner"
              className="mb-4 p-3.5 rounded-2xl bg-neutral-950 text-white border border-amber-400/50 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                  <PendingTimerIcon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white">
                      Order On Hold · {heldOrder.order.orderCode}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-amber-400/20 text-[#FFD600] text-[11px] font-mono font-bold tabular-nums">
                      Valid {formatHoldCountdownMmSs(getHeldOrderRemainingMs(heldOrder, heldTickNowMs))}
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-300 truncate mt-0.5">
                    {formatCurrency(heldOrder.order.totalPayableInr)} · Resume within 5 mins or cancel order
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setHeldModalOpen(true)}
                  data-testid="resume-held-order-btn"
                  className="min-h-[36px] px-3.5 rounded-xl bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  Resume Order
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCancelCaughtOrder({
                      order: heldOrder.order,
                      upiAppName: heldOrder.selectedUpiId,
                      reason: 'Order was cancelled by user while held in session.',
                    })
                  }
                  data-testid="cancel-held-order-btn"
                  className="min-h-[36px] px-3 rounded-xl bg-white/10 hover:bg-red-500/20 border border-white/15 text-red-300 text-xs font-semibold"
                >
                  Cancel Order
                </button>
              </div>
            </div>
          )}

          {activeAlertBanner && (
            <div
              role="status"
              data-testid="triggered-alert-banner"
              className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#FFD600] text-[#0A0A0A] flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-amber-800">
                    Price Alert Triggered · {activeAlertBanner.planName}
                  </p>
                  <p className="text-xs text-neutral-700 truncate mt-0.5">
                    {activeAlertBanner.detail}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setNotificationsOpen(true);
                    setActiveAlertBanner(null);
                  }}
                  className="min-h-[36px] px-3 rounded-lg bg-[#FFD600] hover:bg-[#FFC107] text-[#0A0A0A] text-xs font-bold"
                >
                  View Notification
                </button>
                <button
                  type="button"
                  onClick={() => setActiveAlertBanner(null)}
                  aria-label="Dismiss price alert banner"
                  className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-neutral-200 text-neutral-500 hover:text-neutral-950 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {isAdmin && isAdminView ? (
            <AdminPanelScreen
              users={adminUsers}
              orders={adminOrders}
              withdrawals={adminWithdrawals}
              pool={upiPool}
              auditLog={auditLog}
              orderFeedConfig={orderFeedConfig}
              onOrderDecision={handleAdminOrderDecision}
              onForceDeleteOrder={handleAdminForceDeleteOrder}
              onWithdrawalDecision={handleAdminWithdrawalDecision}
              onForceDeleteWithdrawal={handleAdminForceDeleteWithdrawal}
              onUpdateUser={handleAdminUpdateUser}
              onAdjustUserWallet={handleAdminAdjustUserWallet}
              onResetDeviceLock={handleAdminResetDeviceLock}
              onAddPoolUpi={handleAddPoolUpi}
              onTogglePoolUpi={handleTogglePoolUpi}
              onDeletePoolUpi={handleDeletePoolUpi}
              onSendNotification={handleAdminSendNotification}
              onSaveOrderFeedConfig={handleAdminSaveOrderFeedConfig}
              appUpdateInfo={appUpdateInfo}
              isNativeApp={Capacitor.isNativePlatform()}
              checkingAppUpdate={checkingAppUpdate}
              onRefreshAppUpdate={() =>
                runAppUpdateCheck({ forceRefresh: true, showFeedback: true })
              }
              onDownloadApk={handleDownloadApk}
              onExitAdmin={() => setIsAdminView(false)}
            />
          ) : !isAdmin && primaryAdminUser?.accountStatus === 'banned' ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
              <div className="w-8 h-8 rounded-full border-2 border-red-500 border-t-transparent animate-spin" />
              <p className="text-xs text-neutral-500">Signing out...</p>
            </div>
          ) : withdrawalViewOpen ? (
            <WithdrawalScreen
              walletBalance={walletBalance}
              maskBalances={maskBalances}
              accountStatus={primaryAdminUser?.accountStatus ?? 'active'}
              walletFrozen={primaryAdminUser?.walletFrozen ?? false}
              paymentMethods={paymentMethods}
              withdrawalRequests={adminWithdrawals.filter(
                (w) => w.userId === firebaseUser.uid
              )}
              dailyCountLimit={user.dailyWithdrawalCountLimit}
              todayCountUsed={todayWithdrawalUsage.count}
              dailyAmountLimit={user.dailyWithdrawalAmountLimit}
              todayAmountUsed={todayWithdrawalUsage.amountInr}
              withdrawalRuleNote={user.withdrawalRuleNote}
              onBack={() => setWithdrawalViewOpen(false)}
              onAddPaymentMethod={() => {
                setEditingPaymentMethod(null);
                setWalletModalKind('add-method');
              }}
              onEditPaymentMethod={(method) => {
                setEditingPaymentMethod(method);
                setWalletModalKind('edit-method');
              }}
              onDeletePaymentMethod={(methodId) =>
                handleDeletePaymentMethod(methodId)
              }
              onSetPrimaryMethod={(methodId) => {
                void handleSetPrimaryMethod(methodId);
              }}
              onSubmitWithdrawalRequest={handleSubmitWithdrawalRequest}
            />
          ) : historyViewOpen ? (
            <HistoryScreen
              transactions={transactions}
              maskBalances={maskBalances}
              onBack={() => setHistoryViewOpen(false)}
              onSelectTransaction={(txn) => setSelectedTransaction(txn)}
            />
          ) : rewardsViewOpen ? (
            <RewardsScreen
              user={user}
              firstBuyClaimed={firstBuyClaimed}
              recentTransactions={transactions}
              rewardHistory={rewardHistory}
              onBack={() => setRewardsViewOpen(false)}
              onClaimDailyCheckIn={() => {
                void handleClaimDailyCheckIn();
              }}
              onClaimOrderMilestone={(targetCount) => {
                void handleClaimOrderMilestone(targetCount);
              }}
              onOpenWelcomeScratch={() => {
                setScratchError(undefined);
                setWelcomeScratchOpen(true);
              }}
              onOpenSettlement={() => {
                setRewardsViewOpen(false);
                setHistoryViewOpen(false);
                setIsAdminView(false);
                setWithdrawalViewOpen(true);
              }}
              onOpenDailyGuide={() => setDailyGuideOpen(true)}
              onNavigateTab={handleNavigateTab}
            />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeScreen
                  user={user}
                  walletBalance={walletBalance}
                  maskBalances={maskBalances}
                  onToggleMask={() => setMaskBalances((m) => !m)}
                  portfolioSummary={portfolioSummary}
                  recentTransactions={transactions}
                  firstBuyClaimed={firstBuyClaimed}
                  orderFeedConfig={orderFeedConfig}
                  onOpenRewards={() => {
                    setWithdrawalViewOpen(false);
                    setHistoryViewOpen(false);
                    setRewardsViewOpen(true);
                  }}
                  onOpenDailyGuide={() => setDailyGuideOpen(true)}
                  onNavigateTab={handleNavigateTab}
                  onOpenWalletAction={handleOpenWalletAction}
                />
              )}

              {activeTab === 'order' && (
                <OrderScreen
                  userId={firebaseUser.uid}
                  plans={plans}
                  activeInvestments={holdings}
                  priceAlerts={priceAlerts}
                  walletBalance={walletBalance}
                  firstBuyClaimed={firstBuyClaimed}
                  welcomeOfferExpiresAt={user.welcomeOfferExpiresAt}
                  todayCompletedOrders={todayOrderCounts.buySuccess}
                  upiPool={upiPool}
                  orderFeedConfig={orderFeedConfig}
                  existingUtrs={existingUtrs}
                  accountStatus={primaryAdminUser?.accountStatus ?? 'active'}
                  walletFrozen={primaryAdminUser?.walletFrozen ?? false}
                  initialPlanId={selectedPlanId}
                  onClearInitialPlan={() => setSelectedPlanId(null)}
                  onConfirmInvestment={handleConfirmInvestment}
                  onCompleteCaughtOrder={handleCompleteCaughtOrder}
                  onPersistHeldOrder={handlePersistHeldOrder}
                  onCancelCaughtOrder={handleCancelCaughtOrder}
                  onCreateAlert={handleCreateAlert}
                  onToggleAlertStatus={handleToggleAlertStatus}
                  onDeleteAlert={handleDeleteAlert}
                  onSimulateMarketMove={(bias) => handleSimulateMarketMove(bias)}
                />
              )}

              {activeTab === 'team' && (
                <TeamScreen
                  user={user}
                  isAdmin={isAdmin}
                  referralCode={referralCode}
                  referrals={referrals}
                  referralPayouts={referralPayouts}
                  redeemedPoints={redeemedPoints}
                  onBack={() => setActiveTab('home')}
                  onCompleteReferralJoin={handleCompleteReferralJoin}
                />
              )}

              {activeTab === 'wallet' && (
                <WalletScreen
                  walletBalance={walletBalance}
                  maskBalances={maskBalances}
                  onOpenWalletAction={handleOpenWalletAction}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileScreen
                  user={user}
                  isAdmin={isAdmin}
                  walletBalance={walletBalance}
                  settings={settings}
                  rewardHistory={rewardHistory}
                  transactions={transactions}
                  appVersionLabel={appVersionLabel}
                  isNativeApp={Capacitor.isNativePlatform()}
                  appUpdateInfo={appUpdateInfo}
                  checkingAppUpdate={checkingAppUpdate}
                  updateCheckFeedback={updateCheckFeedback}
                  apkDownloadProgress={apkDownloadProgress}
                  apkDownloadStatus={apkDownloadStatus}
                  onCheckForUpdates={() => {
                    void runAppUpdateCheck({ forceRefresh: true, showFeedback: true });
                  }}
                  onDownloadApk={handleDownloadApk}
                  onLockVaultNow={handleLockVaultNow}
                  onUpdateSetting={handleToggleSetting}
                  onSetBiometricLock={handleSetBiometricLock}
                  onSaveSecurityPin={handleSaveSecurityPin}
                  onOpenServiceModal={() => setServiceModalOpen(true)}
                  onOpenOrderCheck={() => setOrderCheckOpen(true)}
                  onOpenAdminPanel={() => {
                    if (isAdmin) setIsAdminView(true);
                  }}
                  onOpenHistory={() => setHistoryViewOpen(true)}
                  onSelectTransaction={(txn) => setSelectedTransaction(txn)}
                  onDeleteAccountPermanently={handleDeleteAccountPermanently}
                  onLogout={() => {
                    void handleLogout();
                  }}
                />
              )}
            </>
          )}
          </PullToRefresh>
        </main>
      </div>

      {/* Mobile Floating Glass Island Bottom Tab Bar */}
      <nav
        aria-label="Bottom tab navigation"
        data-testid="mobile-floating-nav"
        className="lg:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom,0px))] left-3 right-3 z-40 mx-auto max-w-md h-16 px-1.5 rounded-3xl bg-white/95 dark:bg-[#151922]/95 backdrop-blur-xl border border-neutral-200/90 dark:border-[#2B3242] shadow-[0_12px_32px_-8px_rgba(10,10,10,0.22)] dark:shadow-[0_14px_34px_-8px_rgba(0,0,0,0.72)] grid grid-cols-5 items-center gap-1"
      >
        {TAB_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = !isAdminView && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectMainTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 transition-all duration-200 active:scale-95 ${
                isActive
                  ? 'bg-[#FFD600] text-[#0A0A0A] shadow-sm'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-950 dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] ${
                  isActive ? 'text-[#0A0A0A]' : 'text-current'
                }`}
              />
              <span
                className={`text-[10px] tracking-tight leading-none ${
                  isActive ? 'font-extrabold text-[#0A0A0A]' : 'font-semibold text-current'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Overlays */}
      {walletModalKind && (
        <WalletActionModal
          kind={walletModalKind}
          currentUserId={firebaseUser.uid}
          walletBalance={walletBalance}
          paymentMethods={paymentMethods}
          editingMethod={editingPaymentMethod}
          onClose={() => {
            setWalletModalKind(null);
            setEditingPaymentMethod(null);
          }}
          onVerifyRecipient={handleVerifyBroPayRecipient}
          onSubmitDeposit={() => {
            void handleDeposit();
          }}
          onSubmitWithdraw={() => {
            void handleWithdraw();
          }}
          onSubmitTransfer={(amt, recipient, note) => {
            void handleTransfer(amt, recipient, note);
          }}
          onAddPaymentMethod={(method) => {
            void handleAddPaymentMethod(method);
          }}
          onUpdatePaymentMethod={(methodId, method) => {
            void handleUpdatePaymentMethod(methodId, method);
          }}
        />
      )}

      {notificationsOpen && (
        <NotificationsDrawer
          notifications={notifications}
          onMarkAllRead={() => {
            void handleMarkAllNotificationsRead();
          }}
          onClose={() => setNotificationsOpen(false)}
        />
      )}

      {selectedTransaction && (
        <TransactionDetailModal
          transaction={selectedTransaction}
          onClose={() => setSelectedTransaction(null)}
        />
      )}

      {statusResult && (
        <StatusResultModal
          result={statusResult}
          onDone={() => {
            setStatusResult(null);
            setLastRetryAction(null);
          }}
          onRetry={
            lastRetryAction
              ? () => {
                  const fn = lastRetryAction;
                  setStatusResult(null);
                  setLastRetryAction(null);
                  fn();
                }
              : undefined
          }
        />
      )}

      {dailyGuideOpen && (
        <HowBroPayPaysModal
          onOpenOrders={() => {
            setDailyGuideOpen(false);
            handleNavigateTab('order');
          }}
          onOpenRewards={() => {
            setDailyGuideOpen(false);
            setIsAdminView(false);
            setWithdrawalViewOpen(false);
            setHistoryViewOpen(false);
            setRewardsViewOpen(true);
          }}
          onOpenTeam={() => {
            setDailyGuideOpen(false);
            handleNavigateTab('team');
          }}
          onOpenWithdrawals={() => {
            setDailyGuideOpen(false);
            setIsAdminView(false);
            setHistoryViewOpen(false);
            setRewardsViewOpen(false);
            setWithdrawalViewOpen(true);
          }}
          onClose={() => setDailyGuideOpen(false)}
        />
      )}

      <SaveConfirmationToast
        confirmation={saveConfirmation}
        onDismiss={() => setSaveConfirmation(null)}
      />

      {serviceModalOpen && (
        <ServiceBotModal
          onContactSupport={(topic) => {
            void handleContactSupport(topic);
          }}
          onClose={() => setServiceModalOpen(false)}
        />
      )}

      {orderCheckOpen && (
        <OrderCheckModal
          orders={adminOrders}
          onClose={() => setOrderCheckOpen(false)}
        />
      )}

      {heldModalOpen && heldOrder && (
        <OrderBuyCheckoutModal
          order={heldOrder.order}
          userId={firebaseUser.uid}
          upiPool={upiPool}
          pointDiscountEnabled={orderFeedConfig.pointDiscountEnabled}
          welcomeOfferExpiresAt={user.welcomeOfferExpiresAt}
          existingUtrs={existingUtrs}
          heldRecord={heldOrder}
          onPersistHold={handlePersistHeldOrder}
          onCancelOrder={handleCancelCaughtOrder}
          onClose={() => setHeldModalOpen(false)}
          onCompleteOrder={(payload) => {
            setHeldModalOpen(false);
            handleCompleteCaughtOrder(payload);
          }}
        />
      )}

      {welcomeScratchOpen &&
        primaryAdminUser &&
        primaryAdminUser.accountStatus === 'active' &&
        !primaryAdminUser.walletFrozen && (
          <WelcomeScratchCardModal
            amountInr={
              isValidWelcomeScratchReward(user.welcomeScratchCardAmountInr)
                ? user.welcomeScratchCardAmountInr
                : 16
            }
            alreadyClaimed={Boolean(user.welcomeScratchCardClaimed)}
            claiming={claimingScratch}
            claimError={scratchError}
            onClaim={handleClaimWelcomeScratchCard}
            onWithdrawNow={async () => {
              if (!user.welcomeScratchCardClaimed) {
                const ok = await handleClaimWelcomeScratchCard();
                if (!ok) return;
              }
              setWelcomeScratchOpen(false);
              setIsAdminView(false);
              setHistoryViewOpen(false);
              setRewardsViewOpen(false);
              setWithdrawalViewOpen(true);
              if (typeof window !== 'undefined') {
                window.scrollTo({ top: 0, behavior: 'auto' });
              }
            }}
            onClose={() => setWelcomeScratchOpen(false)}
          />
        )}

      {primaryAdminUser &&
        !welcomeScratchOpen &&
        primaryAdminUser.accountStatus !== 'banned' &&
        primaryAdminUser.accountStatus !== 'blocked' &&
        !extractIndianMobile10(user.phone) && (
          <CompleteProfileModal
            userName={user.name}
            userEmail={user.email}
            initialReferralCode={pendingReferralCode || undefined}
            onVerifyReferralCode={handleVerifyReferralCode}
            onSubmit={handleCompleteProfile}
            onLogout={() => {
              void handleLogout();
            }}
          />
        )}

      {!isAdminView && <FloatingTelegramSupport />}

      {exitPromptVisible && (
        <div
          role="status"
          aria-live="polite"
          data-testid="android-exit-toast"
          className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-neutral-950/95 text-white text-xs font-semibold shadow-xl border border-white/15 whitespace-nowrap pointer-events-none"
        >
          Press back again to exit BroPay
        </div>
      )}
    </div>
  );
}
