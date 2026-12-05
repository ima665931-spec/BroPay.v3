import React from 'react';

interface IconProps {
  className?: string;
}

/**
 * Multi-tone glossy amber hourglass icon for "In Transaction" / Pending cards
 */
export const PendingHourglassIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-hg-bg" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF4CC" />
        <stop offset="100%" stopColor="#FDE073" />
      </linearGradient>
      <linearGradient id="bp-hg-frame" x1="9" y1="7" x2="27" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#B45309" />
        <stop offset="100%" stopColor="#78350F" />
      </linearGradient>
      <linearGradient id="bp-hg-sand" x1="12" y1="12" x2="24" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-hg-bg)" stroke="#F59E0B" strokeOpacity="0.45" />
    {/* Top & Bottom caps */}
    <rect x="10" y="7" width="16" height="2.6" rx="1.3" fill="url(#bp-hg-frame)" />
    <rect x="10" y="26.4" width="16" height="2.6" rx="1.3" fill="url(#bp-hg-frame)" />
    {/* Glass chamber */}
    <path
      d="M12 9.6H24V12.2C24 14.9 21.1 16.9 19.2 18C21.1 19.1 24 21.1 24 23.8V26.4H12V23.8C12 21.1 14.9 19.1 16.8 18C14.9 16.9 12 14.9 12 12.2V9.6Z"
      fill="#FFFBEB"
      stroke="#B45309"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    {/* Top sand wedge */}
    <path d="M13.6 12.3H22.4C22.2 14.1 20 15.6 18 16.6C16 15.6 13.8 14.1 13.6 12.3Z" fill="url(#bp-hg-sand)" />
    {/* Falling stream + bottom sand mound */}
    <line x1="18" y1="17.2" x2="18" y2="22.8" stroke="#D97706" strokeWidth="1.3" strokeLinecap="round" strokeDasharray="1.5 1.5" />
    <path d="M13.4 25.4C14.3 23.1 16.2 22.1 18 22.1C19.8 22.1 21.7 23.1 22.6 25.4H13.4Z" fill="url(#bp-hg-sand)" />
  </svg>
);

/**
 * Multi-tone glossy verified emerald green checkmark badge for Success states & Popups
 */
export const SuccessTickIcon: React.FC<IconProps & { animated?: boolean }> = ({
  className = 'w-6 h-6',
  animated = false,
}) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`${className} ${animated ? 'animate-tick-pop' : ''}`}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-tick-grad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#22C55E" />
        <stop offset="55%" stopColor="#16A34A" />
        <stop offset="100%" stopColor="#15803D" />
      </linearGradient>
      <linearGradient id="bp-tick-shine" x1="10" y1="6" x2="24" y2="20" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-tick-grad)" />
    <circle cx="20" cy="20" r="17.2" stroke="#86EFAC" strokeOpacity="0.55" strokeWidth="1.2" />
    <path
      d="M7.5 14.5C10.5 8.8 16.5 6.2 23 6.8C27.5 7.2 30.8 9.8 32 13C27 10.6 15.5 10.8 7.5 14.5Z"
      fill="url(#bp-tick-shine)"
    />
    <path
      d="M12.5 20.5L17.4 25.4L27.8 14.8"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={animated ? 'animate-tick-draw' : undefined}
    />
  </svg>
);

export const AnimatedSuccessTickIcon: React.FC<IconProps> = ({ className = 'w-10 h-10' }) => (
  <SuccessTickIcon className={className} animated />
);

/**
 * Glossy crimson red cross badge for Failed popups (Buy/Add & Sell/Withdraw)
 */
export const FailedCrossIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-fail-grad" x1="6" y1="4" x2="34" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F87171" />
        <stop offset="55%" stopColor="#EF4444" />
        <stop offset="100%" stopColor="#B91C1C" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-fail-grad)" />
    <circle cx="20" cy="20" r="17.2" stroke="#FCA5A5" strokeOpacity="0.6" strokeWidth="1.2" />
    <path
      d="M14 14L26 26M26 14L14 26"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
  </svg>
);

/**
 * Glossy 3D Gold Coin + Rupee badge for First Buy Reward
 */
export const FirstBuyRewardIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-coin-outer" x1="4" y1="2" x2="32" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDBA74" />
        <stop offset="50%" stopColor="#F97316" />
        <stop offset="100%" stopColor="#C2410C" />
      </linearGradient>
      <linearGradient id="bp-coin-inner" x1="8" y1="7" x2="28" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="50%" stopColor="#FACC15" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-coin-outer)" />
    <circle cx="18" cy="18" r="10.5" fill="url(#bp-coin-inner)" stroke="#FFFBEB" strokeWidth="1.2" />
    <path
      d="M14.5 13H21.8M14.5 16.3H21.8M18.6 13C19.9 13 20.8 13.8 20.8 14.9C20.8 16.3 19.6 17.3 17.6 17.3H15L20.5 23.2"
      stroke="#7C2D12"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Sparkle star */}
    <path d="M27.5 6.5L28.3 8.4L30.2 9.2L28.3 10L27.5 11.9L26.7 10L24.8 9.2L26.7 8.4L27.5 6.5Z" fill="#FEF9C3" />
  </svg>
);

/**
 * BroPay Robot badge for Bind Bot Reward
 */
export const BindBotRewardIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-bot-bg" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E0F2FE" />
        <stop offset="100%" stopColor="#BAE6FD" />
      </linearGradient>
      <linearGradient id="bp-bot-head" x1="9" y1="11" x2="27" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0284C7" />
        <stop offset="100%" stopColor="#0369A1" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-bot-bg)" stroke="#38BDF8" strokeOpacity="0.6" />
    {/* Antenna */}
    <line x1="18" y1="7.2" x2="18" y2="11" stroke="#0284C7" strokeWidth="1.8" strokeLinecap="round" />
    <circle cx="18" cy="6.5" r="2" fill="#FACC15" stroke="#B45309" strokeWidth="0.9" />
    {/* Robot ears */}
    <rect x="7" y="16" width="2.4" height="6" rx="1.2" fill="#0284C7" />
    <rect x="26.6" y="16" width="2.4" height="6" rx="1.2" fill="#0284C7" />
    {/* Head */}
    <rect x="9.5" y="11" width="17" height="15" rx="5" fill="url(#bp-bot-head)" />
    {/* Visor */}
    <rect x="12" y="14.2" width="12" height="6.2" rx="2.6" fill="#0F172A" />
    {/* Eyes */}
    <circle cx="15.3" cy="17.3" r="1.4" fill="#38BDF8" />
    <circle cx="20.7" cy="17.3" r="1.4" fill="#38BDF8" />
    {/* Mouth */}
    <path d="M15.2 22.8C16.2 23.6 19.8 23.6 20.8 22.8" stroke="#BAE6FD" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

/**
 * Authentic Tether USDT emerald coin badge used across USDT Wallet, orders & rates
 */
export const UsdtCoinIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-usdt-bg" x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="45%" stopColor="#26A17B" />
        <stop offset="100%" stopColor="#0F766E" />
      </linearGradient>
      <linearGradient id="bp-usdt-shine" x1="8" y1="5" x2="26" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-usdt-bg)" />
    <circle cx="20" cy="20" r="16.9" stroke="#A7F3D0" strokeOpacity="0.65" strokeWidth="1.2" />
    <path
      d="M7 15C10.5 8.5 16.5 6 23.5 6.8C27.5 7.2 31 9.5 32.5 13C27 10.2 15 10.6 7 15Z"
      fill="url(#bp-usdt-shine)"
    />
    {/* Top Tether bar */}
    <rect x="11.5" y="10.8" width="17" height="3.2" rx="1.6" fill="#FFFFFF" />
    {/* Vertical stem */}
    <rect x="18.2" y="13.2" width="3.6" height="16" rx="1.8" fill="#FFFFFF" />
    {/* Horizontal elliptical ring around stem */}
    <path
      d="M11 19.2C11 17.5 15 16.4 20 16.4C25 16.4 29 17.5 29 19.2C29 20.9 25 22 20 22C15 22 11 20.9 11 19.2Z"
      stroke="#FFFFFF"
      strokeWidth="2.1"
    />
  </svg>
);

/**
 * Rich gold BroPay INR coin emblem
 */
export const InrCoinIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-inr-bg" x1="5" y1="3" x2="35" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE666" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="20" cy="20" r="18" fill="url(#bp-inr-bg)" />
    <circle cx="20" cy="20" r="16.8" stroke="#FEF9C3" strokeWidth="1.2" />
    <path
      d="M14.5 13H25.5M14.5 17.5H25.5M20.2 13C22.3 13 23.8 14.3 23.8 16.2C23.8 18.4 22.1 20 19.3 20H15.2L24.2 28.5"
      stroke="#0A0A0A"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Scalloped emerald verified seal icon for Claimed rewards (replaces generic outline checkmarks)
 */
export const RealClaimedBadgeIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-claimed-seal" x1="3" y1="2" x2="25" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>
    <path
      d="M14 2L16.9 4.1L20.5 3.6L21.9 7L25 8.8L24.4 12.4L26 15.6L23.4 18.1L23.5 21.7L20 22.8L17.9 25.8L14.3 24.9L10.7 25.8L8.6 22.8L5.1 21.7L5.2 18.1L2.6 15.6L4.2 12.4L3.6 8.8L6.7 7L8.1 3.6L11.7 4.1L14 2Z"
      fill="url(#bp-claimed-seal)"
    />
    <path
      d="M9.6 14.3L12.6 17.3L18.7 11.1"
      stroke="#FFFFFF"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Gold trophy crown emblem for Rewards Hub & Milestone achievements
 */
export const RewardCrownIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-crown-bg" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF7CC" />
        <stop offset="100%" stopColor="#FDE047" />
      </linearGradient>
      <linearGradient id="bp-crown-gold" x1="8" y1="10" x2="28" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-crown-bg)" stroke="#F59E0B" strokeOpacity="0.5" />
    <path
      d="M8.5 23.5L7 12.5L13 17L18 10L23 17L29 12.5L27.5 23.5H8.5Z"
      fill="url(#bp-crown-gold)"
      stroke="#78350F"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
    <rect x="8.5" y="25" width="19" height="2.6" rx="1.3" fill="#78350F" />
    <circle cx="18" cy="10" r="1.6" fill="#FEF08A" />
    <circle cx="7" cy="12.5" r="1.4" fill="#FEF08A" />
    <circle cx="29" cy="12.5" r="1.4" fill="#FEF08A" />
  </svg>
);

/**
 * Obsidian & gold top-bar Admin / Governance crest icon matching BroPayLogo
 */
export const AdminCrestIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-admin-crest" x1="5" y1="3" x2="23" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1A1A1D" />
        <stop offset="100%" stopColor="#0A0A0A" />
      </linearGradient>
      <linearGradient id="bp-admin-gold" x1="8" y1="6" x2="20" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE666" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <path
      d="M14 2.5L23.5 6.4V13.4C23.5 19.2 19.4 23.6 14 25.5C8.6 23.6 4.5 19.2 4.5 13.4V6.4L14 2.5Z"
      fill="url(#bp-admin-crest)"
      stroke="url(#bp-admin-gold)"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 15.8L8.8 10.6L11.8 12.8L14 9.2L16.2 12.8L19.2 10.6L18.4 15.8H9.6Z"
      fill="url(#bp-admin-gold)"
    />
    <rect x="9.6" y="17.2" width="8.8" height="1.8" rx="0.9" fill="#FFD600" />
  </svg>
);

/**
 * Obsidian & gold top-bar Vault Lock icon matching BroPayLogo
 */
export const VaultLockIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-vault-body" x1="5" y1="11" x2="23" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1A1A1D" />
        <stop offset="100%" stopColor="#0A0A0A" />
      </linearGradient>
      <linearGradient id="bp-vault-gold" x1="8" y1="4" x2="20" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE666" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <path
      d="M9.5 11.5V8.7C9.5 6.1 11.5 4.2 14 4.2C16.5 4.2 18.5 6.1 18.5 8.7V11.5"
      stroke="#0A0A0A"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path
      d="M9.5 11.5V8.7C9.5 6.1 11.5 4.2 14 4.2C16.5 4.2 18.5 6.1 18.5 8.7V11.5"
      stroke="url(#bp-vault-gold)"
      strokeWidth="1.2"
      strokeLinecap="round"
    />
    <rect
      x="5.5"
      y="11"
      width="17"
      height="13.5"
      rx="4.2"
      fill="url(#bp-vault-body)"
      stroke="url(#bp-vault-gold)"
      strokeWidth="1.4"
    />
    <circle cx="14" cy="16.8" r="2.1" fill="url(#bp-vault-gold)" />
    <path d="M14 18.6V21.2" stroke="#FFD600" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

/**
 * Obsidian & gold top-bar Notification Bell icon with crisp active-alert accent
 */
export const NotificationBellIcon: React.FC<IconProps & { hasUnread?: boolean }> = ({
  className = 'w-5 h-5',
  hasUnread = false,
}) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-bell-body" x1="6" y1="5" x2="22" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#1F1F23" />
        <stop offset="100%" stopColor="#0A0A0A" />
      </linearGradient>
      <linearGradient id="bp-bell-gold" x1="7" y1="6" x2="21" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE666" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <circle cx="14" cy="4.4" r="1.4" fill="url(#bp-bell-gold)" />
    <path
      d="M8 12.2C8 8.7 10.6 6 14 6C17.4 6 20 8.7 20 12.2V16.6L22.1 19.2C22.4 19.6 22.1 20.2 21.6 20.2H6.4C5.9 20.2 5.6 19.6 5.9 19.2L8 16.6V12.2Z"
      fill="url(#bp-bell-body)"
      stroke="url(#bp-bell-gold)"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path
      d="M11.6 21.2C12 22.6 12.9 23.4 14 23.4C15.1 23.4 16 22.6 16.4 21.2"
      stroke="#D97706"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    {hasUnread && (
      <circle cx="20.8" cy="7.2" r="3.1" fill="#EF4444" stroke="#FFFFFF" strokeWidth="1.2" />
    )}
  </svg>
);

/**
 * Multi-tone glossy metallic emerald & gold live-automation seal for Active Payout banners
 */
export const AutoActiveSealIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-auto-rim" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#A7F3D0" />
        <stop offset="50%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
      <radialGradient id="bp-auto-core" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(14 11) rotate(52) scale(22)">
        <stop offset="0%" stopColor="#34D399" />
        <stop offset="55%" stopColor="#059669" />
        <stop offset="100%" stopColor="#064E3B" />
      </radialGradient>
      <linearGradient id="bp-auto-gloss" x1="9" y1="6" x2="24" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
      </linearGradient>
      <linearGradient id="bp-auto-bolt" x1="13" y1="10" x2="23" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    {/* Scalloped outer metallic badge */}
    <path
      d="M18 2L21.7 4.7L26.3 4.1L28.1 8.4L32.1 10.7L31.3 15.3L33.5 19.4L30.2 22.6L30.3 27.2L25.8 28.6L23.1 32.4L18.5 31.3L13.9 32.4L11.2 28.6L6.7 27.2L6.8 22.6L3.5 19.4L5.7 15.3L4.9 10.7L8.9 8.4L10.7 4.1L15.3 4.7L18 2Z"
      fill="url(#bp-auto-rim)"
    />
    {/* Deep glossy inner medallion */}
    <circle cx="18" cy="18" r="11.6" fill="url(#bp-auto-core)" stroke="#ECFDF5" strokeOpacity="0.5" strokeWidth="1" />
    {/* Top glass specular highlight */}
    <path
      d="M8.8 14.2C10.8 9.2 15.6 6.8 21.2 7.5C24.1 7.9 26.4 9.5 27.4 11.8C22.6 9.8 14.4 10.4 8.8 14.2Z"
      fill="url(#bp-auto-gloss)"
    />
    {/* Crisp verified check + instant bolt accent */}
    <path
      d="M19.3 10.8L13.5 18.6H17.6L16.5 25.2L22.6 17.2H18.4L19.3 10.8Z"
      fill="url(#bp-auto-bolt)"
      stroke="#FFFFFF"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Multi-tone realistic glossy Team Rewards emblem (networked partner trio + gold reward coin)
 */
export const TeamRewardsEmblemIcon: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-team-bg" x1="3" y1="2" x2="37" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="55%" stopColor="#059669" />
        <stop offset="100%" stopColor="#065F46" />
      </linearGradient>
      <linearGradient id="bp-team-gold" x1="14" y1="10" x2="26" y2="28" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="36" height="36" rx="12" fill="url(#bp-team-bg)" />
    <rect x="2.7" y="2.7" width="34.6" height="34.6" rx="11.3" stroke="#A7F3D0" strokeOpacity="0.5" strokeWidth="1.2" />
    {/* Left & right partner silhouettes */}
    <circle cx="11.5" cy="15.5" r="2.7" fill="#A7F3D0" />
    <path d="M6.8 25.5C6.8 22.6 8.9 20.6 11.5 20.6C13.2 20.6 14.5 21.3 15.3 22.4" stroke="#A7F3D0" strokeWidth="2.1" strokeLinecap="round" />
    <circle cx="28.5" cy="15.5" r="2.7" fill="#A7F3D0" />
    <path d="M33.2 25.5C33.2 22.6 31.1 20.6 28.5 20.6C26.8 20.6 25.5 21.3 24.7 22.4" stroke="#A7F3D0" strokeWidth="2.1" strokeLinecap="round" />
    {/* Center leader in crisp gold */}
    <circle cx="20" cy="13.8" r="3.6" fill="url(#bp-team-gold)" stroke="#FFFFFF" strokeWidth="1.1" />
    <path
      d="M12.8 27.6C12.8 23.3 16 20.4 20 20.4C24 20.4 27.2 23.3 27.2 27.6H12.8Z"
      fill="url(#bp-team-gold)"
      stroke="#FFFFFF"
      strokeWidth="1.1"
      strokeLinejoin="round"
    />
    {/* Subtle sparkle star */}
    <path d="M31.5 6.8L32.2 8.4L33.8 9.1L32.2 9.8L31.5 11.4L30.8 9.8L29.2 9.1L30.8 8.4L31.5 6.8Z" fill="#FEF08A" />
  </svg>
);

/**
 * Multi-tone glossy Daily Roadmap guide icon (gold & emerald compass-coin flow badge)
 */
export const DailyRoadmapIcon: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 40 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-map-bg" x1="3" y1="2" x2="37" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFE666" />
        <stop offset="55%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="36" height="36" rx="12" fill="url(#bp-map-bg)" />
    <rect x="2.7" y="2.7" width="34.6" height="34.6" rx="11.3" stroke="#FEF9C3" strokeOpacity="0.8" strokeWidth="1.2" />
    {/* Connected roadmap nodes */}
    <path
      d="M10.5 27.5C12 22 17 22 20 19.5C23 17 26.5 17 29.5 11.5"
      stroke="#0A0A0A"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeDasharray="3 2.5"
    />
    <circle cx="10.5" cy="27.5" r="3.4" fill="#FFFFFF" stroke="#0A0A0A" strokeWidth="1.8" />
    <circle cx="20" cy="19.5" r="3.2" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.4" />
    <circle cx="29.5" cy="11.5" r="3.8" fill="#0A0A0A" stroke="#FEF9C3" strokeWidth="1.3" />
    <path d="M28.1 11.5L29.1 12.6L31.2 10.4" stroke="#FFD600" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * Professional Incoming Credit badge (glossy emerald vault inflow icon)
 */
export const IncomingCreditIcon: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-in-bg" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#ECFDF5" />
        <stop offset="100%" stopColor="#A7F3D0" />
      </linearGradient>
      <linearGradient id="bp-in-arrow" x1="11" y1="9" x2="25" y2="25" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#10B981" />
        <stop offset="100%" stopColor="#047857" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-in-bg)" stroke="#10B981" strokeOpacity="0.45" />
    <path
      d="M23.5 11.5L13.5 21.5M13.5 21.5H20.8M13.5 21.5V14.2"
      stroke="url(#bp-in-arrow)"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M11 25.5H25"
      stroke="#065F46"
      strokeWidth="2"
      strokeLinecap="round"
      strokeOpacity="0.65"
    />
  </svg>
);

/**
 * Professional Outgoing Debit badge (glossy slate-amber bank settlement outflow icon)
 */
export const OutgoingDebitIcon: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-out-bg" x1="3" y1="2" x2="33" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#F8FAFC" />
        <stop offset="100%" stopColor="#E2E8F0" />
      </linearGradient>
      <linearGradient id="bp-out-arrow" x1="11" y1="10" x2="25" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-out-bg)" stroke="#94A3B8" strokeOpacity="0.5" />
    <path
      d="M12.5 23.5L22.5 13.5M22.5 13.5H15.2M22.5 13.5V20.8"
      stroke="url(#bp-out-arrow)"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="25.5" cy="25.5" r="2.5" fill="#F59E0B" />
  </svg>
);

/**
 * Professional Bonus Amount badge (glossy gold rupee emblem with emerald sparkle crest)
 */
export const BonusAmountIcon: React.FC<IconProps> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bp-bonus-bg" x1="2" y1="2" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFBEB" />
        <stop offset="100%" stopColor="#FDE68A" />
      </linearGradient>
      <linearGradient id="bp-bonus-coin" x1="9" y1="9" x2="27" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFD600" />
        <stop offset="100%" stopColor="#D97706" />
      </linearGradient>
    </defs>
    <rect x="1.5" y="1.5" width="33" height="33" rx="10" fill="url(#bp-bonus-bg)" stroke="#F59E0B" strokeOpacity="0.5" />
    <circle cx="17.5" cy="18.5" r="9.2" fill="url(#bp-bonus-coin)" stroke="#FFFFFF" strokeWidth="1.2" />
    <path
      d="M14.3 14.3H20.8M14.3 17.2H20.8M17.8 14.3C19 14.3 19.8 15 19.8 16C19.8 17.3 18.8 18.2 17 18.2H14.8L19.6 23.2"
      stroke="#451A03"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="27" cy="9.5" r="3.6" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.1" />
    <path d="M27 7.8V11.2M25.3 9.5H28.7" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/**
 * Sleek crisp amber pending seal icon for inline countdowns & held-order/status strips
 */
export const PendingTimerIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9.5" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.8" />
    <path d="M12 7.2V12.2L15.4 14.1" stroke="#92400E" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="12" cy="12" r="1.4" fill="#D97706" />
  </svg>
);

