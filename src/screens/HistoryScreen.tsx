import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  FileText,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  BonusAmountIcon,
  IncomingCreditIcon,
  OutgoingDebitIcon,
} from '../components/BroPayStatusIcons';
import { TransactionRow } from '../components/TransactionRow';
import type { Transaction, TransactionFilter } from '../types/bropay';
import { filterTransactions } from '../utils/finance';
import { useAndroidBackHandler } from '../utils/androidBack';

interface HistoryScreenProps {
  transactions: Transaction[];
  maskBalances: boolean;
  initialFilter?: TransactionFilter | null;
  onBack: () => void;
  onSelectTransaction: (txn: Transaction) => void;
}

const SECTION_ROWS: {
  id: TransactionFilter;
  label: string;
  description: string;
  renderIcon: () => React.ReactNode;
}[] = [
  {
    id: 'invest',
    label: 'Buy Orders',
    description: 'INR & USDT order purchases and UTR filings',
    renderIcon: () => <OutgoingDebitIcon className="w-8 h-8 shrink-0" />,
  },
  {
    id: 'withdraw',
    label: 'Settlement Window',
    description: 'Bank & sell Settlement Window payouts',
    renderIcon: () => <OutgoingDebitIcon className="w-8 h-8 shrink-0" />,
  },
  {
    id: 'returns',
    label: 'Rewards',
    description: 'Commissions, check-ins, milestones & referral credits',
    renderIcon: () => <BonusAmountIcon className="w-8 h-8 shrink-0" />,
  },
  {
    id: 'deposit',
    label: 'Deposits',
    description: 'Wallet top-ups & treasury credits',
    renderIcon: () => <IncomingCreditIcon className="w-8 h-8 shrink-0" />,
  },
  {
    id: 'transfer',
    label: 'Transfers',
    description: 'Instant BroPay P2P transfers',
    renderIcon: () => <IncomingCreditIcon className="w-8 h-8 shrink-0" />,
  },
  {
    id: 'all',
    label: 'All Activity',
    description: 'Complete chronological BroPay ledger',
    renderIcon: () => (
      <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
        <FileText className="w-4 h-4 text-amber-600" />
      </div>
    ),
  },
];

const STATUS_FILTERS: {
  id: 'all' | 'completed' | 'pending' | 'failed';
  label: string;
}[] = [
  { id: 'all', label: 'All' },
  { id: 'completed', label: 'Completed' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
];

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  transactions,
  maskBalances,
  initialFilter = null,
  onBack,
  onSelectTransaction,
}) => {
  const [selectedCategory, setSelectedCategory] =
    useState<TransactionFilter | null>(initialFilter);
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'completed' | 'pending' | 'failed'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');

  useAndroidBackHandler(true, () => {
    if (selectedCategory) {
      setSelectedCategory(null);
      return;
    }
    onBack();
  });

  const sectionCounts = useMemo(() => {
    const counts: Record<TransactionFilter, number> = {
      all: transactions.length,
      invest: 0,
      withdraw: 0,
      returns: 0,
      deposit: 0,
      transfer: 0,
    };
    for (const txn of transactions) {
      if (txn.type in counts) {
        counts[txn.type] += 1;
      }
    }
    return counts;
  }, [transactions]);

  const activeSectionMeta = useMemo(
    () =>
      selectedCategory
        ? SECTION_ROWS.find((s) => s.id === selectedCategory) ?? SECTION_ROWS[0]
        : null,
    [selectedCategory]
  );

  const categoryTransactions = useMemo(
    () =>
      selectedCategory
        ? filterTransactions(transactions, selectedCategory, '', 'all')
        : [],
    [transactions, selectedCategory]
  );

  const statusCounts = useMemo(() => {
    const counts = {
      all: categoryTransactions.length,
      completed: 0,
      pending: 0,
      failed: 0,
    };
    for (const txn of categoryTransactions) {
      if (txn.status === 'completed') counts.completed += 1;
      else if (txn.status === 'pending') counts.pending += 1;
      else if (txn.status === 'failed') counts.failed += 1;
    }
    return counts;
  }, [categoryTransactions]);

  const filtered = useMemo(
    () =>
      selectedCategory
        ? filterTransactions(
            transactions,
            selectedCategory,
            searchQuery,
            statusFilter
          )
        : [],
    [transactions, selectedCategory, searchQuery, statusFilter]
  );

  const handleOpenCategory = (catId: TransactionFilter) => {
    setSelectedCategory(catId);
    setStatusFilter('all');
    setSearchQuery('');
  };

  if (!selectedCategory || !activeSectionMeta) {
    return (
      <div className="space-y-4 sm:space-y-5" data-testid="history-screen">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-700 shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
                Transaction History
              </h1>
              <p className="text-xs text-neutral-500 mt-0.5 truncate">
                Select a category to view records &amp; status filters
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-xs font-mono font-bold text-neutral-800 shrink-0">
            <FileText className="w-3.5 h-3.5 text-amber-600" />
            <span>{transactions.length}</span>
          </span>
        </div>

        {/* Clean Rows Card */}
        <section
          aria-label="History Categories"
          className="rounded-2xl bg-white border border-neutral-200 shadow-xs divide-y divide-neutral-200 overflow-hidden"
        >
          {SECTION_ROWS.map((row) => (
              <button
                key={row.id}
                type="button"
                onClick={() => handleOpenCategory(row.id)}
                data-testid={`history-cat-${row.id}`}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50 transition-colors text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {row.renderIcon()}
                  <span className="text-sm font-semibold text-neutral-950 truncate">
                    {row.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono font-semibold text-neutral-500 tabular-nums">
                    {sectionCounts[row.id]}
                  </span>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </div>
              </button>
            ))}
        </section>

        <div className="px-4 py-3 rounded-2xl bg-white border border-neutral-200 flex items-center justify-center gap-1.5 text-xs text-neutral-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Every settled record generates an instant verified BroPay receipt</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-5" data-testid="history-screen">
      {/* Header inside selected category */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setSelectedCategory(null)}
            aria-label="Back to history categories"
            data-testid="history-category-back"
            className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-neutral-200 hover:border-amber-400 flex items-center justify-center text-neutral-700 shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-neutral-950 tracking-tight truncate">
              {activeSectionMeta.label}
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5 truncate">
              {activeSectionMeta.description}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-neutral-200 text-xs font-mono font-bold text-neutral-800 shrink-0">
          <FileText className="w-3.5 h-3.5 text-amber-600" />
          <span>{filtered.length}</span>
        </span>
      </div>

      {/* Search & Status Filters (All, Completed, Pending, Failed) */}
      <section className="p-4 rounded-2xl bg-white border border-neutral-200 shadow-xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Ref ID, Order Code, UTR, or title..."
            data-testid="history-search-input"
            className="w-full min-h-[44px] pl-10 pr-9 rounded-xl bg-neutral-50 border border-neutral-200 focus:border-[#FFD600] focus:bg-white text-xs text-neutral-950 outline-none placeholder:text-neutral-400"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-neutral-400 hover:text-neutral-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {STATUS_FILTERS.map((st) => {
            const active = statusFilter === st.id;
            const count = statusCounts[st.id];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                data-testid={`history-status-${st.id}`}
                className={`min-h-[38px] px-2 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
                  active
                    ? 'bg-[#FFD600] text-[#0A0A0A] font-bold shadow-xs'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                <span>{st.label}</span>
                <span
                  className={`text-[10px] font-mono tabular-nums ${
                    active ? 'text-[#0A0A0A]/80' : 'text-neutral-500'
                  }`}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Category Ledger */}
      <section className="rounded-2xl bg-white border border-neutral-200 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2.5">
            <div className="w-11 h-11 rounded-xl bg-neutral-100 text-neutral-400 mx-auto flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold text-neutral-800">
              No {activeSectionMeta.label.toLowerCase()} records found
            </p>
            <p className="text-xs text-neutral-500 max-w-xs mx-auto">
              Try switching status filter or clearing your search query.
            </p>
            {(statusFilter !== 'all' || searchQuery !== '') && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className="mt-1 px-4 py-2 rounded-xl bg-neutral-100 hover:bg-neutral-200 text-xs font-bold text-neutral-800 transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-neutral-100 px-3 sm:px-4">
            {filtered.map((txn) => (
              <TransactionRow
                key={txn.id}
                transaction={txn}
                masked={maskBalances}
                onSelect={onSelectTransaction}
              />
            ))}
          </div>
        )}

        <div className="px-4 py-3 bg-neutral-50 border-t border-neutral-100 flex items-center justify-center gap-1.5 text-xs text-neutral-500">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Tap any item to view its verified digital receipt</span>
        </div>
      </section>
    </div>
  );
};
