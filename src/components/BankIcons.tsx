import React from 'react';
import { Building2, CreditCard, Smartphone } from 'lucide-react';
import type { PaymentMethod } from '../types/bropay';
import type { UpiAppId } from '../utils/upiCheckout';
import { UpiAppIcon } from './UpiAppIcons';

export interface BankOrUpiBrand {
  id: string;
  shortCode: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  accentHex: string;
  upiIconId?: UpiAppId;
}

function matchUpiBrand(hay: string): BankOrUpiBrand | null {
  if (
    hay.includes('phonepe') ||
    hay.includes('@ybl') ||
    hay.includes('@ibl') ||
    hay.includes('@axl')
  ) {
    return {
      id: 'phonepe',
      shortCode: 'Pe',
      bgClass: 'bg-[#5F259F]',
      textClass: 'text-white',
      borderClass: 'border-[#4B1B80]',
      accentHex: '#D8B4FE',
      upiIconId: 'phonepe',
    };
  }
  if (
    hay.includes('gpay') ||
    hay.includes('google pay') ||
    hay.includes('@okicici') ||
    hay.includes('@okhdfc') ||
    hay.includes('@okaxis') ||
    hay.includes('@oksbi')
  ) {
    return {
      id: 'gpay',
      shortCode: 'GPay',
      bgClass: 'bg-white',
      textClass: 'text-neutral-900',
      borderClass: 'border-neutral-300',
      accentHex: '#4285F4',
      upiIconId: 'gpay',
    };
  }
  if (
    hay.includes('paytm') ||
    hay.includes('@ptyes') ||
    hay.includes('@ptaxis') ||
    hay.includes('@ptsbi') ||
    hay.includes('@paytm')
  ) {
    return {
      id: 'paytm',
      shortCode: 'Paytm',
      bgClass: 'bg-[#00BAF2]',
      textClass: 'text-[#002E6E]',
      borderClass: 'border-[#0095C8]',
      accentHex: '#002E6E',
      upiIconId: 'paytm',
    };
  }
  if (hay.includes('mobikwik') || hay.includes('@ikwik')) {
    return {
      id: 'mobikwik',
      shortCode: 'MK',
      bgClass: 'bg-[#0067FF]',
      textClass: 'text-white',
      borderClass: 'border-[#0052CC]',
      accentHex: '#FFFFFF',
      upiIconId: 'mobikwik',
    };
  }
  if (hay.includes('freecharge')) {
    return {
      id: 'freecharge',
      shortCode: 'FC',
      bgClass: 'bg-[#E3714D]',
      textClass: 'text-white',
      borderClass: 'border-[#C95835]',
      accentHex: '#FFFFFF',
      upiIconId: 'freecharge',
    };
  }
  if (hay.includes('navi') || hay.includes('@naviaxis')) {
    return {
      id: 'navi',
      shortCode: 'NAVI',
      bgClass: 'bg-[#1F0A3D]',
      textClass: 'text-[#2ED16C]',
      borderClass: 'border-[#2ED16C]',
      accentHex: '#2ED16C',
      upiIconId: 'navi',
    };
  }
  if (hay.includes('airtel')) {
    return {
      id: 'airtel',
      shortCode: 'AIR',
      bgClass: 'bg-[#E40000]',
      textClass: 'text-white',
      borderClass: 'border-[#B90000]',
      accentHex: '#FFFFFF',
      upiIconId: 'airtel',
    };
  }
  if (hay.includes('slice')) {
    return {
      id: 'slice',
      shortCode: 'SLICE',
      bgClass: 'bg-[#9333EA]',
      textClass: 'text-white',
      borderClass: 'border-[#7E22CE]',
      accentHex: '#FFFFFF',
      upiIconId: 'slice',
    };
  }
  if (hay.includes('bhim') || hay.includes('@upi')) {
    return {
      id: 'bhim',
      shortCode: 'BHIM',
      bgClass: 'bg-[#FF6F00]',
      textClass: 'text-white',
      borderClass: 'border-[#138808]',
      accentHex: '#138808',
      upiIconId: 'bhim',
    };
  }
  return null;
}

export function resolveMethodBadge(
  pm: Partial<Pick<PaymentMethod, 'kind' | 'label' | 'provider' | 'identifier'>>
): BankOrUpiBrand {
  const hay = `${pm.provider ?? ''} ${pm.label ?? ''} ${pm.identifier ?? ''}`.toLowerCase();
  const isUpiMethod =
    pm.kind === 'upi' || (!pm.kind && (pm.identifier ?? '').includes('@'));

  // Always check UPI apps FIRST for UPI handles/methods even if underlying sponsor bank is e.g. ICICI Bank
  if (isUpiMethod) {
    const upiMatch = matchUpiBrand(hay);
    if (upiMatch) return upiMatch;
  }

  // Indian Banks
  if (hay.includes('sbi') || hay.includes('state bank')) {
    return {
      id: 'sbi',
      shortCode: 'SBI',
      bgClass: 'bg-[#0B5FA5]',
      textClass: 'text-white',
      borderClass: 'border-[#08477D]',
      accentHex: '#00B5EF',
    };
  }
  if (hay.includes('hdfc')) {
    return {
      id: 'hdfc',
      shortCode: 'HDFC',
      bgClass: 'bg-white',
      textClass: 'text-[#004C8F]',
      borderClass: 'border-[#ED232A]',
      accentHex: '#ED232A',
    };
  }
  if (hay.includes('icici')) {
    return {
      id: 'icici',
      shortCode: 'ICICI',
      bgClass: 'bg-[#9C1C26]',
      textClass: 'text-white',
      borderClass: 'border-[#F37E20]',
      accentHex: '#F37E20',
    };
  }
  if (hay.includes('axis')) {
    return {
      id: 'axis',
      shortCode: 'AXIS',
      bgClass: 'bg-[#97144D]',
      textClass: 'text-white',
      borderClass: 'border-[#7A0F3E]',
      accentHex: '#F9D6E2',
    };
  }
  if (hay.includes('kotak')) {
    return {
      id: 'kotak',
      shortCode: 'KOTAK',
      bgClass: 'bg-[#ED1C24]',
      textClass: 'text-white',
      borderClass: 'border-[#003874]',
      accentHex: '#003874',
    };
  }
  if (hay.includes('pnb') || hay.includes('punjab national')) {
    return {
      id: 'pnb',
      shortCode: 'PNB',
      bgClass: 'bg-[#A20A3A]',
      textClass: 'text-white',
      borderClass: 'border-[#FBBC05]',
      accentHex: '#FBBC05',
    };
  }
  if (hay.includes('bob') || hay.includes('baroda')) {
    return {
      id: 'bob',
      shortCode: 'BOB',
      bgClass: 'bg-[#F26522]',
      textClass: 'text-white',
      borderClass: 'border-[#D9531E]',
      accentHex: '#FFFFFF',
    };
  }
  if (hay.includes('canara')) {
    return {
      id: 'canara',
      shortCode: 'CNB',
      bgClass: 'bg-[#0095D9]',
      textClass: 'text-white',
      borderClass: 'border-[#FFD200]',
      accentHex: '#FFD200',
    };
  }
  if (hay.includes('yes bank') || hay.includes('yesbank')) {
    return {
      id: 'yes',
      shortCode: 'YES',
      bgClass: 'bg-[#005197]',
      textClass: 'text-white',
      borderClass: 'border-[#DF1E26]',
      accentHex: '#DF1E26',
    };
  }
  if (hay.includes('indus')) {
    return {
      id: 'indus',
      shortCode: 'IBL',
      bgClass: 'bg-[#98272A]',
      textClass: 'text-white',
      borderClass: 'border-[#7E1D20]',
      accentHex: '#FDE8E8',
    };
  }
  if (hay.includes('idfc')) {
    return {
      id: 'idfc',
      shortCode: 'IDFC',
      bgClass: 'bg-[#9D1D27]',
      textClass: 'text-white',
      borderClass: 'border-[#7D141C]',
      accentHex: '#FFD6D9',
    };
  }
  if (hay.includes('union')) {
    return {
      id: 'union',
      shortCode: 'UBI',
      bgClass: 'bg-[#DA251C]',
      textClass: 'text-white',
      borderClass: 'border-[#0054A6]',
      accentHex: '#0054A6',
    };
  }
  if (hay.includes('federal')) {
    return {
      id: 'federal',
      shortCode: 'FED',
      bgClass: 'bg-[#004B87]',
      textClass: 'text-white',
      borderClass: 'border-[#FFC72C]',
      accentHex: '#FFC72C',
    };
  }

  // Fallback check for UPI apps when kind wasn't explicitly 'upi'
  const upiFallback = matchUpiBrand(hay);
  if (upiFallback) return upiFallback;

  if (pm.kind === 'bank') {
    return {
      id: 'bank-generic',
      shortCode: 'BANK',
      bgClass: 'bg-neutral-900',
      textClass: 'text-[#FFD600]',
      borderClass: 'border-neutral-800',
      accentHex: '#FFD600',
    };
  }
  if (pm.kind === 'card') {
    return {
      id: 'card-generic',
      shortCode: 'CARD',
      bgClass: 'bg-amber-50',
      textClass: 'text-amber-700',
      borderClass: 'border-amber-300',
      accentHex: '#D97706',
    };
  }
  return {
    id: 'upi-generic',
    shortCode: 'UPI',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-300',
    accentHex: '#059669',
  };
}

interface BankOrUpiIconProps {
  kind?: PaymentMethod['kind'];
  label?: string;
  provider?: string;
  identifier?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BankOrUpiIcon: React.FC<BankOrUpiIconProps> = ({
  kind = 'upi',
  label,
  provider,
  identifier,
  size = 'md',
  className = '',
}) => {
  const brand = resolveMethodBadge({ kind, label, provider, identifier });
  const dim =
    size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : 'w-10 h-10 rounded-xl';

  if (brand.upiIconId) {
    return (
      <UpiAppIcon
        id={brand.upiIconId}
        className={`${dim} shadow-xs shrink-0 ${className}`}
      />
    );
  }

  const renderGlyph = () => {
    if (brand.id === 'sbi') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#00B5EF" />
          <circle cx="12" cy="9.8" r="2.5" fill="#0B5FA5" />
          <rect x="10.9" y="12" width="2.2" height="8.5" fill="#0B5FA5" />
        </svg>
      );
    }
    if (brand.id === 'hdfc') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="2.5" fill="#ED232A" />
          <rect x="10.8" y="3" width="2.4" height="18" fill="#FFFFFF" />
          <rect x="3" y="10.8" width="18" height="2.4" fill="#FFFFFF" />
          <rect x="6.5" y="6.5" width="11" height="11" fill="#FFFFFF" />
          <rect x="9.2" y="9.2" width="5.6" height="5.6" fill="#004C8F" />
        </svg>
      );
    }
    if (brand.id === 'icici') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <circle cx="12" cy="12" r="9.5" fill="#F37E20" />
          <path
            d="M4.5 15.5C7 9.5 12 6.5 18.5 7.5C14.5 11.5 13 15 14 19C10 20 6.5 18.5 4.5 15.5Z"
            fill="#9C1C26"
          />
          <circle cx="13.2" cy="7.2" r="1.4" fill="#FFFFFF" />
          <path
            d="M12.4 10L10.8 16.8"
            stroke="#FFFFFF"
            strokeWidth="2.3"
            strokeLinecap="round"
          />
        </svg>
      );
    }
    if (brand.id === 'axis') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M12 3.5L3.8 19.5H8.8L12 13L15.2 19.5H20.2L12 3.5Z" fill="#FFFFFF" />
          <path d="M9.5 15.8H14.5L12 10.8L9.5 15.8Z" fill="#97144D" />
        </svg>
      );
    }
    if (brand.id === 'kotak') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#FFFFFF" />
          <path
            d="M7 13.8C8.8 13.8 9.8 9.2 12 9.2C14.2 9.2 15.2 13.8 17 13.8C15.2 13.8 14.2 15.8 12 15.8C9.8 15.8 8.8 13.8 7 13.8Z"
            stroke="#003874"
            strokeWidth="2.1"
            fill="none"
          />
          <circle cx="12" cy="12.5" r="1.4" fill="#ED1C24" />
        </svg>
      );
    }
    if (brand.id === 'bob') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <path d="M5 7H11C13.2 7 14 8.2 14 9.5C14 10.6 13.1 11.5 12 11.8C13.4 12.1 14.4 13.1 14.4 14.5C14.4 16.2 13 17.5 10.8 17.5H5V7Z" fill="#FFFFFF" />
          <path d="M15 9H18.5C19.6 9 20.5 9.9 20.5 11V14.5C20.5 16 19.2 17.2 17.6 17.2H15V9Z" fill="#FFE0CC" />
        </svg>
      );
    }
    if (brand.id === 'pnb') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="none" stroke="#FBBC05" strokeWidth="2.2" />
          <text x="12" y="15" textAnchor="middle" fill="#FFFFFF" fontSize="8" fontWeight="900">
            PNB
          </text>
        </svg>
      );
    }
    if (brand.id === 'yes') {
      return (
        <svg viewBox="0 0 24 24" className="w-6 h-6" aria-hidden="true">
          <circle cx="12" cy="12" r="8.5" fill="#FFFFFF" />
          <path
            d="M7.5 11.5L11 15L16.8 8.5"
            stroke="#DF1E26"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </svg>
      );
    }
    if (brand.id === 'upi-generic') {
      return <Smartphone className="w-4 h-4" />;
    }
    if (brand.id === 'card-generic') {
      return <CreditCard className="w-4 h-4" />;
    }
    if (brand.id === 'bank-generic') {
      return <Building2 className="w-4 h-4" />;
    }
    return (
      <span className="text-[9px] font-extrabold tracking-tight leading-none">
        {brand.shortCode}
      </span>
    );
  };

  return (
    <div
      title={provider || label || brand.shortCode}
      className={`${dim} ${brand.bgClass} ${brand.textClass} border ${brand.borderClass} flex items-center justify-center shrink-0 shadow-xs ${className}`}
    >
      {renderGlyph()}
    </div>
  );
};
