import React, { useState, useMemo } from 'react';
import {
  Clock,
  Coins,
  Banknote,
  Search,
  Filter,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Calendar,
  ExternalLink,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Flame,
  Gift,
  Trophy,
  Sparkles,
  RefreshCw,
  Receipt,
  Download,
  AlertCircle,
  X,
  Gamepad2,
  Package,
  Smartphone,
  Building2,
} from 'lucide-react';
import { CashRewardTransaction, PayoutMethod } from '../../types';
import { useGame } from '../../context/GameContext';

type FilterCategory = 'all' | 'earnings' | 'cashouts' | 'conversions';
type SortOrder = 'newest' | 'oldest' | 'coins_high' | 'cash_high';

interface TransactionHistoryLogProps {
  onOpenCashoutModal?: () => void;
  onOpenConvertModal?: () => void;
}

export const TransactionHistoryLog: React.FC<TransactionHistoryLogProps> = ({
  onOpenCashoutModal,
  onOpenConvertModal,
}) => {
  const { transactions, wallet, setActiveTab } = useGame();

  const [activeFilter, setActiveFilter] = useState<FilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [selectedReceipt, setSelectedReceipt] = useState<CashRewardTransaction | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [displayLimit, setDisplayLimit] = useState(10);

  // Compute key metrics
  const totalCoinsEarnedInLog = useMemo(() => {
    return transactions.reduce((sum, tx) => (tx.coins > 0 ? sum + tx.coins : sum), 0);
  }, [transactions]);

  const totalCashWithdrawnInLog = useMemo(() => {
    return transactions.reduce((sum, tx) => (tx.type === 'withdrawal' ? sum + Math.abs(tx.amount) : sum), 0);
  }, [transactions]);

  const totalCashEarnedInLog = useMemo(() => {
    return transactions.reduce((sum, tx) => (tx.amount > 0 ? sum + tx.amount : sum), 0);
  }, [transactions]);

  // Filtered & searched transactions
  const filteredTransactions = useMemo(() => {
    return transactions
      .filter(tx => {
        // Category filter
        if (activeFilter === 'earnings') {
          // Coin earnings from gameplay, streak, wheel, highscore, achievement, signup
          return tx.coins > 0 || (tx.amount > 0 && tx.type !== 'withdrawal');
        }
        if (activeFilter === 'cashouts') {
          return tx.type === 'withdrawal';
        }
        if (activeFilter === 'conversions') {
          return tx.description.toLowerCase().includes('converted') || (tx.coins < 0 && tx.amount > 0);
        }
        return true;
      })
      .filter(tx => {
        // Search query filter
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          tx.description.toLowerCase().includes(q) ||
          tx.type.toLowerCase().includes(q) ||
          tx.timestamp.toLowerCase().includes(q) ||
          (tx.referenceCode && tx.referenceCode.toLowerCase().includes(q)) ||
          (tx.recipientAccount && tx.recipientAccount.toLowerCase().includes(q)) ||
          (tx.payoutMethod && tx.payoutMethod.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortOrder === 'oldest') {
          return (a.createdAt || a.timestamp).localeCompare(b.createdAt || b.timestamp);
        }
        if (sortOrder === 'coins_high') {
          return Math.abs(b.coins) - Math.abs(a.coins);
        }
        if (sortOrder === 'cash_high') {
          return Math.abs(b.amount) - Math.abs(a.amount);
        }
        // default: newest first (current array order or createdAt)
        return 0;
      });
  }, [transactions, activeFilter, searchQuery, sortOrder]);

  const displayedList = useMemo(() => {
    return filteredTransactions.slice(0, displayLimit);
  }, [filteredTransactions, displayLimit]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getMethodBadge = (method?: PayoutMethod) => {
    switch (method) {
      case 'paypal':
        return { label: 'PayPal', icon: <Banknote className="w-3 h-3" />, color: 'bg-blue-500/10 text-blue-400 border-blue-500/20' };
      case 'google_play':
        return { label: 'Google Play', icon: <Gamepad2 className="w-3 h-3" />, color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' };
      case 'amazon':
        return { label: 'Amazon', icon: <Package className="w-3 h-3" />, color: 'bg-amber-500/10 text-amber-400 border-amber-500/20' };
      case 'visa_card':
        return { label: 'Virtual Visa', icon: <CreditCard className="w-3 h-3" />, color: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' };
      case 'apple_gift':
        return { label: 'Apple Gift', icon: <Smartphone className="w-3 h-3" />, color: 'bg-neutral-500/10 text-neutral-300 border-neutral-500/20' };
      case 'bank_transfer':
        return { label: 'Bank Transfer', icon: <Building2 className="w-3 h-3" />, color: 'bg-purple-500/10 text-purple-400 border-purple-500/20' };
      default:
        return null;
    }
  };

  const getTypeMeta = (type: CashRewardTransaction['type'], amount: number) => {
    if (type === 'withdrawal') {
      return {
        label: 'Cash-Out Withdrawal',
        icon: <Banknote className="w-4 h-4 text-blue-400" />,
        bg: 'bg-blue-950/60 border-blue-800/40 text-blue-400',
        badge: 'Payout',
      };
    }
    if (type === 'highscore') {
      return {
        label: 'High Score Bounty',
        icon: <Sparkles className="w-4 h-4 text-amber-400" />,
        bg: 'bg-amber-950/60 border-amber-800/40 text-amber-400',
        badge: 'Bounty',
      };
    }
    if (type === 'achievement') {
      return {
        label: 'Trophy Achievement',
        icon: <Trophy className="w-4 h-4 text-purple-400" />,
        bg: 'bg-purple-950/60 border-purple-800/40 text-purple-400',
        badge: 'Achievement',
      };
    }
    if (type === 'daily_quest') {
      return {
        label: 'Daily Streak Reward',
        icon: <Flame className="w-4 h-4 text-orange-400 fill-orange-400" />,
        bg: 'bg-orange-950/60 border-orange-800/40 text-orange-400',
        badge: 'Daily Streak',
      };
    }
    if (type === 'spin_wheel') {
      return {
        label: 'Lucky Cash Wheel',
        icon: <Gift className="w-4 h-4 text-pink-400" />,
        bg: 'bg-pink-950/60 border-pink-800/40 text-pink-400',
        badge: 'Lucky Wheel',
      };
    }
    if (type === 'signup_bonus') {
      return {
        label: 'Welcome Starter Bonus',
        icon: <Gift className="w-4 h-4 text-indigo-400" />,
        bg: 'bg-indigo-950/60 border-indigo-800/40 text-indigo-400',
        badge: 'Bonus',
      };
    }
    return {
      label: 'Match Play Reward',
      icon: <Coins className="w-4 h-4 text-emerald-400" />,
      bg: 'bg-emerald-950/60 border-emerald-800/40 text-emerald-400',
      badge: 'Match Reward',
    };
  };

  return (
    <div className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
      {/* Header & Activity Overview */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-neutral-800 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white font-display flex items-center gap-2">
                Transaction History
                <span className="text-xs font-mono font-medium px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                  {transactions.length} total
                </span>
              </h2>
              <p className="text-xs text-neutral-400">
                Live audit log of all coin earnings, bonus bounties, and verified cash-outs with exact timestamps
              </p>
            </div>
          </div>
        </div>

        {/* Quick Balance Status Pill */}
        <div className="flex items-center gap-2 sm:gap-3 bg-neutral-900/90 border border-neutral-800 p-2.5 rounded-2xl shrink-0">
          <div className="px-2.5 py-1 rounded-xl bg-emerald-950/50 border border-emerald-800/40">
            <div className="text-[10px] text-neutral-400 font-semibold uppercase">Cash Balance</div>
            <div className="text-xs sm:text-sm font-black text-emerald-400 font-mono">
              ${wallet.cashBalance.toFixed(2)}
            </div>
          </div>
          <div className="px-2.5 py-1 rounded-xl bg-amber-950/50 border border-amber-800/40">
            <div className="text-[10px] text-neutral-400 font-semibold uppercase">Play Coins</div>
            <div className="text-xs sm:text-sm font-black text-amber-400 font-mono flex items-center gap-1">
              <span>{wallet.coinsBalance.toLocaleString()}</span>
              <Coins className="w-3.5 h-3.5 text-amber-400" />
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-2xl bg-neutral-900/70 border border-neutral-800/80">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            <Coins className="w-3.5 h-3.5 text-amber-400" />
            Total Coins Earned
          </div>
          <div className="text-lg font-black text-amber-300 font-mono mt-1 flex items-center gap-1.5">
            <span>+{totalCoinsEarnedInLog.toLocaleString()}</span>
            <Coins className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-[10px] text-neutral-500 mt-0.5">Across all gameplay & quests</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-neutral-900/70 border border-neutral-800/80">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            <Banknote className="w-3.5 h-3.5 text-emerald-400" />
            Total Cash Won
          </div>
          <div className="text-lg font-black text-emerald-400 font-mono mt-1">
            +${totalCashEarnedInLog.toFixed(2)}
          </div>
          <div className="text-[10px] text-neutral-500 mt-0.5">Instant match pay & bounties</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-neutral-900/70 border border-neutral-800/80">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">
            <ArrowUpRight className="w-3.5 h-3.5 text-blue-400" />
            Total Cashed Out
          </div>
          <div className="text-lg font-black text-blue-400 font-mono mt-1">
            ${totalCashWithdrawnInLog.toFixed(2)}
          </div>
          <div className="text-[10px] text-neutral-500 mt-0.5">Sent with 0% withdrawal fees</div>
        </div>

        <div className="p-3.5 rounded-2xl bg-neutral-900/70 border border-neutral-800/80 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider">Ledger Health</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-950 px-1.5 py-0.5 rounded border border-emerald-800">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Synced
            </span>
          </div>
          <div className="text-xs text-neutral-300 font-mono mt-1">
            {transactions.filter(t => t.status === 'completed').length} / {transactions.length} Settled
          </div>
          <div className="text-[10px] text-neutral-500 mt-0.5">Instant cryptographic verification</div>
        </div>
      </div>

      {/* Filter Tabs & Search Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-neutral-900/90 rounded-2xl border border-neutral-800">
          {[
            { id: 'all' as FilterCategory, label: 'All Activity', count: transactions.length, icon: null },
            {
              id: 'earnings' as FilterCategory,
              label: 'Coin Earnings',
              count: transactions.filter(t => t.coins > 0 || (t.amount > 0 && t.type !== 'withdrawal')).length,
              icon: <Coins className="w-3.5 h-3.5" />,
            },
            {
              id: 'cashouts' as FilterCategory,
              label: 'Cash-Outs',
              count: transactions.filter(t => t.type === 'withdrawal').length,
              icon: <CreditCard className="w-3.5 h-3.5" />,
            },
            {
              id: 'conversions' as FilterCategory,
              label: 'Conversions',
              count: transactions.filter(t => t.description.toLowerCase().includes('converted') || (t.coins < 0 && t.amount > 0)).length,
              icon: <RefreshCw className="w-3.5 h-3.5" />,
            },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveFilter(tab.id);
                setDisplayLimit(10);
              }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                activeFilter === tab.id
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-900/30'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              <span
                className={`text-[10px] font-mono px-1.5 py-0.2 rounded-full ${
                  activeFilter === tab.id ? 'bg-emerald-800 text-emerald-100' : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search and Sort controls */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-60">
            <Search className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search game, method, ref..."
              value={searchQuery}
              onChange={e => {
                setSearchQuery(e.target.value);
                setDisplayLimit(10);
              }}
              className="w-full bg-neutral-900 border border-neutral-800 focus:border-emerald-500 rounded-xl pl-8 pr-7 py-1.5 text-xs text-neutral-200 placeholder-neutral-500 outline-none transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-neutral-500 hover:text-neutral-300"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <select
            value={sortOrder}
            onChange={e => setSortOrder(e.target.value as SortOrder)}
            className="bg-neutral-900 border border-neutral-800 text-neutral-300 text-xs rounded-xl px-2.5 py-1.5 outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="coins_high">Highest Coins</option>
            <option value="cash_high">Highest Cash</option>
          </select>
        </div>
      </div>

      {/* Transaction Feed List */}
      <div className="space-y-2.5">
        {displayedList.length > 0 ? (
          displayedList.map(tx => {
            const meta = getTypeMeta(tx.type, tx.amount);
            const methodBadge = getMethodBadge(tx.payoutMethod);
            const isPositiveCash = tx.amount > 0;
            const isNegativeCash = tx.amount < 0;
            const isPositiveCoins = tx.coins > 0;
            const isNegativeCoins = tx.coins < 0;

            return (
              <div
                key={tx.id}
                onClick={() => setSelectedReceipt(tx)}
                className="group p-3.5 sm:p-4 rounded-2xl bg-neutral-900/70 hover:bg-neutral-850/90 border border-neutral-800/80 hover:border-emerald-500/40 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm"
              >
                {/* Left side: Icon, Details, and Timestamps */}
                <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 border ${meta.bg} shadow-inner`}
                  >
                    {meta.icon}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-white group-hover:text-emerald-300 transition-colors truncate">
                        {tx.description}
                      </span>

                      {/* Tag badges */}
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-neutral-800 text-neutral-400 border border-neutral-700/60">
                        {meta.badge}
                      </span>

                      {methodBadge && (
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-md border flex items-center gap-1 ${methodBadge.color}`}
                        >
                          <span>{methodBadge.icon}</span>
                          <span>{methodBadge.label}</span>
                        </span>
                      )}
                    </div>

                    {/* Timestamp & Metadata Row */}
                    <div className="flex items-center gap-3 mt-1 text-xs text-neutral-400 flex-wrap">
                      <div className="flex items-center gap-1.5 font-mono text-[11px] text-neutral-400">
                        <Clock className="w-3.5 h-3.5 text-neutral-500" />
                        <span>{tx.timestamp}</span>
                      </div>

                      {tx.referenceCode && (
                        <>
                          <span className="text-neutral-600">•</span>
                          <span className="font-mono text-[11px] text-amber-400/90 bg-amber-950/40 px-1.5 py-0.2 rounded border border-amber-900/50">
                            Ref: {tx.referenceCode}
                          </span>
                        </>
                      )}

                      {tx.recipientAccount && (
                        <>
                          <span className="text-neutral-600">•</span>
                          <span className="text-[11px] text-neutral-400 truncate max-w-[180px]">
                            To: {tx.recipientAccount}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right side: Amounts and Status */}
                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center border-t sm:border-t-0 pt-2 sm:pt-0 border-neutral-800/80 shrink-0 gap-1">
                  {/* Cash Amount */}
                  <div className="flex items-center gap-2">
                    {tx.amount !== 0 && (
                      <div
                        className={`text-sm sm:text-base font-mono font-black tracking-tight ${
                          isPositiveCash
                            ? 'text-emerald-400'
                            : isNegativeCash
                            ? 'text-blue-400'
                            : 'text-neutral-400'
                        }`}
                      >
                        {isPositiveCash
                          ? `+$${tx.amount.toFixed(2)}`
                          : `-$${Math.abs(tx.amount).toFixed(2)}`}
                      </div>
                    )}

                    {/* Status Pill */}
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full flex items-center gap-1 ${
                        tx.status === 'completed'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                          : 'bg-amber-950 text-amber-400 border border-amber-800/60'
                      }`}
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      {tx.status}
                    </span>
                  </div>

                  {/* Coin Amount Delta */}
                  {tx.coins !== 0 && (
                    <div className="flex items-center gap-1 text-xs font-mono font-bold">
                      <Coins className="w-3 h-3 text-amber-400" />
                      <span
                        className={
                          isPositiveCoins
                            ? 'text-amber-400'
                            : isNegativeCoins
                            ? 'text-neutral-400 line-through'
                            : 'text-neutral-500'
                        }
                      >
                        {isPositiveCoins ? `+${tx.coins.toLocaleString()}` : `${tx.coins.toLocaleString()}`} Coins
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          /* Empty Filter State */
          <div className="p-8 text-center rounded-2xl bg-neutral-900/40 border border-neutral-800 space-y-3">
            <div className="w-12 h-12 rounded-full bg-neutral-800 text-neutral-400 flex items-center justify-center mx-auto">
              {activeFilter === 'cashouts' ? (
                <Banknote className="w-6 h-6 text-neutral-400" />
              ) : activeFilter === 'earnings' ? (
                <Coins className="w-6 h-6 text-amber-400" />
              ) : (
                <Receipt className="w-6 h-6 text-neutral-400" />
              )}
            </div>
            <h3 className="text-base font-bold text-white">No Matching Transactions Found</h3>
            <p className="text-xs text-neutral-400 max-w-md mx-auto">
              {activeFilter === 'cashouts'
                ? "You haven't requested any cashouts yet. Once you withdraw your balance via PayPal, Google Play, or Amazon, they'll appear here."
                : activeFilter === 'conversions'
                ? 'No coin conversions logged yet. You can exchange 1,000 Play Coins for $1.00 USD cash anytime.'
                : 'No transactions match your current search or filter criteria.'}
            </p>

            <div className="flex items-center justify-center gap-3 pt-2">
              {activeFilter === 'cashouts' && onOpenCashoutModal && (
                <button
                  onClick={onOpenCashoutModal}
                  disabled={wallet.cashBalance < 1.0}
                  className="py-2 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Banknote className="w-4 h-4" />
                  Request Cashout Now
                </button>
              )}
              {activeFilter === 'conversions' && onOpenConvertModal && (
                <button
                  onClick={onOpenConvertModal}
                  className="py-2 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-4 h-4" />
                  Convert Coins to Cash
                </button>
              )}
              {activeFilter !== 'cashouts' && activeFilter !== 'conversions' && (
                <button
                  onClick={() => {
                    setActiveFilter('all');
                    setSearchQuery('');
                  }}
                  className="py-2 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs transition-colors"
                >
                  Reset All Filters
                </button>
              )}
            </div>
          </div>
        )}

        {/* Show More Pagination Button */}
        {filteredTransactions.length > displayLimit && (
          <div className="text-center pt-2">
            <button
              onClick={() => setDisplayLimit(prev => prev + 10)}
              className="py-2.5 px-6 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-neutral-700 text-xs font-bold text-neutral-300 hover:text-white transition-all inline-flex items-center gap-1.5 shadow-sm"
            >
              <span>Show More Transactions</span>
              <span className="text-[10px] font-mono text-neutral-500">
                ({displayedList.length} of {filteredTransactions.length})
              </span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* DETAILED TRANSACTION RECEIPT MODAL */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-[#161616] border border-neutral-800 rounded-3xl p-6 sm:p-7 shadow-2xl overflow-hidden space-y-5">
            {/* Close button */}
            <button
              onClick={() => setSelectedReceipt(null)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Receipt Header */}
            <div className="text-center pt-1">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <Receipt className="w-6 h-6" />
              </div>
              <div className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/40 mb-1">
                Official Transaction Voucher
              </div>
              <h3 className="text-xl font-black text-white font-display">
                {selectedReceipt.description}
              </h3>
            </div>

            {/* Value Highlight Banner */}
            <div className="p-4 rounded-2xl bg-neutral-900 border border-neutral-800 text-center space-y-1">
              <div className="text-xs text-neutral-400 font-semibold uppercase">Net Impact</div>
              <div
                className={`text-2xl font-black font-mono tracking-tight ${
                  selectedReceipt.amount > 0
                    ? 'text-emerald-400'
                    : selectedReceipt.amount < 0
                    ? 'text-blue-400'
                    : 'text-white'
                }`}
              >
                {selectedReceipt.amount > 0
                  ? `+$${selectedReceipt.amount.toFixed(2)} USD`
                  : selectedReceipt.amount < 0
                  ? `-$${Math.abs(selectedReceipt.amount).toFixed(2)} USD`
                  : '$0.00 USD'}
              </div>
              {selectedReceipt.coins !== 0 && (
                <div className="text-xs font-mono font-bold text-amber-400">
                  {selectedReceipt.coins > 0 ? `+${selectedReceipt.coins} Coins` : `${selectedReceipt.coins} Coins`}
                </div>
              )}
            </div>

            {/* Breakdown details */}
            <div className="bg-neutral-900/60 border border-neutral-800 rounded-2xl p-4 text-xs font-mono space-y-2.5">
              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
                <span className="text-neutral-400 font-sans">Timestamp:</span>
                <span className="text-neutral-200 font-semibold">{selectedReceipt.timestamp}</span>
              </div>

              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
                <span className="text-neutral-400 font-sans">Transaction Type:</span>
                <span className="text-white uppercase font-sans font-bold">
                  {selectedReceipt.type.replace('_', ' ')}
                </span>
              </div>

              <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
                <span className="text-neutral-400 font-sans">Status:</span>
                <span className="text-emerald-400 font-bold uppercase flex items-center gap-1 font-sans">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {selectedReceipt.status}
                </span>
              </div>

              {selectedReceipt.referenceCode && (
                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
                  <span className="text-neutral-400 font-sans">Reference Code:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-amber-400 font-bold">{selectedReceipt.referenceCode}</span>
                    <button
                      onClick={() => copyToClipboard(selectedReceipt.referenceCode!, 'ref')}
                      className="text-neutral-400 hover:text-white"
                      title="Copy Reference Code"
                    >
                      {copiedId === 'ref' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              )}

              {selectedReceipt.recipientAccount && (
                <div className="flex items-center justify-between border-b border-neutral-800/80 pb-2">
                  <span className="text-neutral-400 font-sans">Recipient / Target:</span>
                  <span className="text-neutral-200 font-sans truncate max-w-[180px]">
                    {selectedReceipt.recipientAccount}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-0.5">
                <span className="text-neutral-400 font-sans">Transaction ID:</span>
                <div className="flex items-center gap-1.5 text-neutral-500">
                  <span className="text-[11px] truncate max-w-[160px]">{selectedReceipt.id}</span>
                  <button
                    onClick={() => copyToClipboard(selectedReceipt.id, 'id')}
                    className="hover:text-neutral-300"
                    title="Copy Transaction ID"
                  >
                    {copiedId === 'id' ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => setSelectedReceipt(null)}
                className="w-full py-3 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs transition-colors"
              >
                Dismiss
              </button>
              {selectedReceipt.type === 'gameplay' && (
                <button
                  onClick={() => {
                    setSelectedReceipt(null);
                    setActiveTab('arcade');
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Coins className="w-4 h-4" />
                  Play More Games
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
