import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { Transaction } from '../types/bropay';
import { formatCurrency } from '../utils/finance';
import {
  BonusAmountIcon,
  IncomingCreditIcon,
  OutgoingDebitIcon,
  PendingTimerIcon,
} from './BroPayStatusIcons';

interface TransactionRowProps {
  transaction: Transaction;
  masked?: boolean;
  onSelect: (txn: Transaction) => void;
}

export const TransactionRow: React.FC<TransactionRowProps> = ({
  transaction,
  masked = false,
  onSelect,
}) => {
  const isPositive = transaction.amount > 0;

  const renderIcon = () => {
    if (transaction.type === 'returns') {
      return <BonusAmountIcon className="w-9 h-9 shrink-0" />;
    }
    if (transaction.type === 'deposit' || (transaction.type === 'transfer' && isPositive)) {
      return <IncomingCreditIcon className="w-9 h-9 shrink-0" />;
    }
    if (transaction.type === 'invest') {
      return isPositive ? (
        <IncomingCreditIcon className="w-9 h-9 shrink-0" />
      ) : (
        <OutgoingDebitIcon className="w-9 h-9 shrink-0" />
      );
    }
    return <OutgoingDebitIcon className="w-9 h-9 shrink-0" />;
  };

  const statusColorClass =
    transaction.status === 'completed'
      ? 'text-emerald-600'
      : transaction.status === 'pending'
      ? 'text-amber-700'
      : 'text-red-600';

  return (
    <button
      type="button"
      onClick={() => onSelect(transaction)}
      aria-label={`View transaction ${transaction.title} ${formatCurrency(transaction.amount, masked)}`}
      className="w-full min-h-[56px] px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-neutral-50 transition-colors border-b border-neutral-200 last:border-b-0 overflow-hidden"
    >
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        {renderIcon()}
        <div className="min-w-0 flex-1">
          <p className="text-xs sm:text-sm font-bold text-neutral-950 truncate leading-snug">
            {transaction.title}
          </p>
          <div className="flex items-center gap-1.5 min-w-0 mt-0.5 text-[11px] text-neutral-500 leading-tight">
            <span className="truncate min-w-0">{transaction.subtitle}</span>
            <span aria-hidden="true" className="text-neutral-300 shrink-0">
              ·
            </span>
            <span className="tabular-nums whitespace-nowrap shrink-0">
              {transaction.timestamp}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <div className="text-right">
          <p
            className={`text-xs sm:text-sm font-extrabold font-mono tabular-nums whitespace-nowrap leading-snug ${
              isPositive ? 'text-emerald-600' : 'text-neutral-950'
            }`}
          >
            {isPositive ? '+' : ''}
            {formatCurrency(transaction.amount, masked)}
          </p>
          <p
            className={`text-[10px] sm:text-[11px] font-semibold capitalize whitespace-nowrap leading-tight mt-0.5 inline-flex items-center justify-end gap-1 ${statusColorClass}`}
          >
            {transaction.status === 'pending' && (
              <PendingTimerIcon className="w-3 h-3 shrink-0" />
            )}
            <span>{transaction.status}</span>
          </p>
        </div>
        <ChevronRight className="w-4 h-4 text-neutral-400 shrink-0" />
      </div>
    </button>
  );
};
