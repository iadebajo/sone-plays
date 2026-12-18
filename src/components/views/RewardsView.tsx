import React, { useState } from 'react';
import {
  Banknote,
  Coins,
  ArrowUpRight,
  Sparkles,
  Flame,
  CheckCircle2,
  Clock,
  ExternalLink,
  Gift,
  CreditCard,
  Building2,
  RefreshCw,
  Award,
  ChevronRight,
  ShieldCheck,
  Zap,
  Info,
  X,
  Copy,
  Check,
  Gamepad2,
  Package,
  Smartphone,
  Star,
  Trophy,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { PayoutMethod } from '../../types';
import { TransactionHistoryLog } from '../rewards/TransactionHistoryLog';

export const RewardsView: React.FC = () => {
  const {
    wallet,
    transactions,
    withdrawals,
    convertCoinsToCash,
    requestCashout,
    claimDailyStreakReward,
    spinDailyWheel,
    setActiveTab,
    launchGame,
  } = useGame();

  const [isCashoutModalOpen, setIsCashoutModalOpen] = useState(false);
  const [isConvertModalOpen, setIsConvertModalOpen] = useState(false);
  const [selectedPayoutMethod, setSelectedPayoutMethod] = useState<PayoutMethod>('paypal');
  const [cashoutAmount, setCashoutAmount] = useState<number>(5.00);
  const [recipientAccount, setRecipientAccount] = useState('');
  const [cashoutSuccessData, setCashoutSuccessData] = useState<{ referenceCode: string; amount: number; method: string } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Wheel state
  const [isSpinning, setIsSpinning] = useState(false);
  const [wheelPrizeWon, setWheelPrizeWon] = useState<{ cash: number; coins: number; label: string } | null>(null);

  // Quick Coin Conversion state
  const [coinsToConvert, setCoinsToConvert] = useState<number>(1000);

  const payoutOptions: { id: PayoutMethod; name: string; min: number; fee: string; badge?: string }[] = [
    { id: 'google_play', name: 'Google Play Balance', min: 5.00, fee: 'Free (Instant)', badge: 'Recommended' },
    { id: 'paypal', name: 'PayPal Cash', min: 5.00, fee: 'Free (Instant)', badge: 'Most Popular' },
    { id: 'amazon', name: 'Amazon Gift Card', min: 5.00, fee: 'Free' },
    { id: 'visa_card', name: 'Virtual Visa Card', min: 10.00, fee: 'Free' },
    { id: 'apple_gift', name: 'Apple Gift Card', min: 10.00, fee: 'Free' },
    { id: 'bank_transfer', name: 'Direct Bank Transfer', min: 25.00, fee: 'Free' },
  ];

  const renderPayoutIcon = (method: PayoutMethod, className = 'w-5 h-5') => {
    switch (method) {
      case 'google_play':
        return <Gamepad2 className={`${className} text-emerald-400`} />;
      case 'paypal':
        return <Banknote className={`${className} text-blue-400`} />;
      case 'amazon':
        return <Package className={`${className} text-amber-400`} />;
      case 'visa_card':
        return <CreditCard className={`${className} text-indigo-400`} />;
      case 'apple_gift':
        return <Smartphone className={`${className} text-neutral-200`} />;
      case 'bank_transfer':
        return <Building2 className={`${className} text-purple-400`} />;
    }
  };

  const handleSpinWheel = () => {
    if (isSpinning) return;
    setIsSpinning(true);
    setWheelPrizeWon(null);

    setTimeout(() => {
      const prize = spinDailyWheel();
      setWheelPrizeWon(prize);
      setIsSpinning(false);
    }, 1500);
  };

  const handleConvertCoins = () => {
    if (coinsToConvert > wallet.coinsBalance) return;
    convertCoinsToCash(coinsToConvert);
    setIsConvertModalOpen(false);
  };

  const handleExecuteCashout = (e: React.FormEvent) => {
    e.preventDefault();
    if (cashoutAmount > wallet.cashBalance || !recipientAccount.trim()) return;

    const result = requestCashout(cashoutAmount, selectedPayoutMethod, recipientAccount);
    if (result.success && result.referenceCode) {
      setCashoutSuccessData({
        referenceCode: result.referenceCode,
        amount: cashoutAmount,
        method: selectedPayoutMethod,
      });
    }
  };

  const copyRefCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const today = new Date().toISOString().split('T')[0];
  const isStreakClaimedToday = wallet.lastStreakClaimDate === today;

  return (
    <div className="w-full max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-8 animate-in fade-in duration-300">
      {/* Play-to-Earn Hero Wallet Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c2e22] via-[#103a2c] to-[#0a1e17] border border-emerald-500/30 p-6 sm:p-8 shadow-2xl">
        {/* Background glow & decorative accents */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              Sone Plays Real Money Hub
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white font-display tracking-tight">
              Get Paid to Play Games
            </h1>
            <p className="text-neutral-300 text-sm max-w-xl leading-relaxed">
              Every point scored, record beaten, and achievement unlocked deposits real cash and play coins straight into your wallet. Cash out anytime with no fees.
            </p>
          </div>

          {/* Balance Spotlight Box */}
          <div className="bg-[#14231b]/90 border border-emerald-500/40 rounded-2xl p-5 sm:p-6 backdrop-blur-md shadow-xl flex flex-col gap-4 min-w-[280px] sm:min-w-[320px]">
            <div className="flex items-center justify-between border-b border-emerald-900/50 pb-3">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Available Cash Balance</span>
              <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800/60">
                100% Cashable
              </span>
            </div>

            <div>
              <div className="text-3xl sm:text-4xl font-black text-white font-mono tracking-tight flex items-baseline gap-1.5">
                <span>${wallet.cashBalance.toFixed(2)}</span>
                <span className="text-xs font-bold text-emerald-400">USD</span>
              </div>
              <div className="flex items-center gap-3 mt-2 text-xs text-neutral-300">
                <div className="flex items-center gap-1.5 text-amber-300 font-mono">
                  <Coins className="w-3.5 h-3.5 text-amber-400" />
                  <span>{wallet.coinsBalance.toLocaleString()} Coins</span>
                </div>
                <span className="text-neutral-500">•</span>
                <button
                  onClick={() => setIsConvertModalOpen(true)}
                  className="text-emerald-400 hover:text-emerald-300 font-bold hover:underline flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Convert
                </button>
              </div>
            </div>

            {/* Wallet Actions */}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                id="wallet-cashout-btn"
                onClick={() => {
                  setCashoutSuccessData(null);
                  setIsCashoutModalOpen(true);
                }}
                disabled={wallet.cashBalance < 1.00}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#00875a] to-[#34a853] hover:from-[#00734c] hover:to-[#2e9348] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs tracking-wide shadow-lg shadow-emerald-900/40 flex items-center justify-center gap-1.5 transition-all"
              >
                <Banknote className="w-4 h-4" />
                Cash Out
              </button>
              <button
                id="wallet-play-more-btn"
                onClick={() => setActiveTab('arcade')}
                className="w-full py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs tracking-wide border border-neutral-700 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Zap className="w-4 h-4 text-amber-400" />
                Earn More
              </button>
            </div>
          </div>
        </div>

        {/* Mini stats bar */}
        <div className="mt-6 pt-6 border-t border-emerald-900/40 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center sm:text-left">
          <div>
            <div className="text-[11px] text-neutral-400 font-medium uppercase tracking-wider">Lifetime Earned</div>
            <div className="text-lg font-black text-white font-mono mt-0.5">${wallet.totalEarnedCash.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400 font-medium uppercase tracking-wider">Total Cashed Out</div>
            <div className="text-lg font-black text-emerald-400 font-mono mt-0.5">${wallet.totalWithdrawnCash.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400 font-medium uppercase tracking-wider">Daily Streak</div>
            <div className="text-lg font-black text-amber-400 font-mono mt-0.5 flex items-center justify-center sm:justify-start gap-1">
              <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
              {wallet.dailyStreak} Days
            </div>
          </div>
          <div>
            <div className="text-[11px] text-neutral-400 font-medium uppercase tracking-wider">Coin Exchange Rate</div>
            <div className="text-lg font-bold text-neutral-200 font-mono mt-0.5 flex items-center justify-center sm:justify-start gap-1">
              <span>1,000</span>
              <Coins className="w-4 h-4 text-amber-400" />
              <span>= $1.00</span>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: Daily Rewards & Play-to-Earn Boosters */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Daily Gaming Streak Bonus Card */}
        <div className="bg-[#181818] border border-neutral-800 rounded-2xl p-6 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                  <Flame className="w-5 h-5 fill-amber-400" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white font-display">Daily Streak Money Bonus</h2>
                  <p className="text-xs text-neutral-400">Log in & play every day for escalating cash prizes</p>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-amber-400 bg-amber-950/60 border border-amber-800/40 px-2.5 py-1 rounded-full">
                Day {wallet.dailyStreak}
              </span>
            </div>

            {/* Streak Days Progress */}
            <div className="grid grid-cols-7 gap-1.5 sm:gap-2 my-4">
              {[
                { day: 1, reward: '$0.25' },
                { day: 2, reward: '$0.35' },
                { day: 3, reward: '$0.50' },
                { day: 4, reward: '$0.65' },
                { day: 5, reward: '$0.85' },
                { day: 6, reward: '$1.10' },
                { day: 7, reward: '$2.50' },
              ].map(item => {
                const isPassed = (wallet.dailyStreak % 7) >= item.day || (wallet.dailyStreak > 0 && item.day === 7 && wallet.dailyStreak % 7 === 0);
                const isCurrent = (wallet.dailyStreak % 7) + 1 === item.day;
                return (
                  <div
                    key={item.day}
                    className={`flex flex-col items-center justify-center p-2 rounded-xl border text-center transition-all ${
                      isCurrent
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300 ring-2 ring-amber-500/20'
                        : isPassed
                        ? 'bg-emerald-950/40 border-emerald-800 text-emerald-400'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-500'
                    }`}
                  >
                    <span className="text-[10px] font-semibold uppercase">D{item.day}</span>
                    <span className="text-xs font-black font-mono mt-1">{item.reward}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2">
            <button
              id="claim-streak-cash-btn"
              onClick={claimDailyStreakReward}
              disabled={isStreakClaimedToday}
              className={`w-full py-3 px-4 rounded-xl font-bold text-xs tracking-wide flex items-center justify-center gap-2 transition-all ${
                isStreakClaimedToday
                  ? 'bg-neutral-800 text-neutral-500 cursor-not-allowed border border-neutral-700/50'
                  : 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-neutral-950 shadow-lg shadow-amber-900/30'
              }`}
            >
              {isStreakClaimedToday ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  Streak Claimed Today • Next in 14h
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Claim Today's Streak Cash
                </>
              )}
            </button>
          </div>
        </div>

        {/* Daily Lucky Cash Wheel */}
        <div className="bg-[#181818] border border-neutral-800 rounded-2xl p-6 flex flex-col justify-between shadow-lg">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
                  <Gift className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white font-display">Lucky Cash Wheel</h2>
                  <p className="text-xs text-neutral-400">Spin daily to win up to $5.00 cash jackpot</p>
                </div>
              </div>
              <span className="text-xs font-bold font-mono text-purple-400 bg-purple-950/60 border border-purple-800/40 px-2.5 py-1 rounded-full">
                Jackpot: $5.00
              </span>
            </div>

            {/* Wheel graphic & prizes */}
            <div className="my-4 p-4 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-between gap-4">
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-neutral-300">Potential Wheel Prizes:</div>
                <div className="flex flex-wrap gap-1.5">
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 text-[11px] font-mono border border-emerald-800/50">$0.25</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 text-[11px] font-mono border border-emerald-800/50">$0.50</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-950 text-emerald-400 text-[11px] font-mono border border-emerald-800/50">$1.00</span>
                  <span className="px-2 py-0.5 rounded bg-purple-950 text-purple-400 text-[11px] font-mono border border-purple-800/50">$2.00</span>
                  <span className="px-2 py-0.5 rounded bg-amber-950 text-amber-300 text-[11px] font-black font-mono border border-amber-700/50 inline-flex items-center gap-1">
                    <Star className="w-3 h-3 text-amber-400 fill-amber-400" /> $5.00 JACKPOT
                  </span>
                </div>
              </div>

              {wheelPrizeWon && (
                <div className="text-right shrink-0 bg-emerald-950/60 border border-emerald-500/40 p-2.5 rounded-xl">
                  <div className="text-[10px] text-emerald-400 font-bold uppercase">You Won!</div>
                  <div className="text-lg font-black text-white font-mono">+${wheelPrizeWon.cash.toFixed(2)}</div>
                  <div className="text-[10px] text-amber-300 font-mono inline-flex items-center gap-1 justify-end">
                    +{wheelPrizeWon.coins} <Coins className="w-3 h-3 text-amber-400" />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2">
            <button
              id="spin-cash-wheel-btn"
              onClick={handleSpinWheel}
              disabled={isSpinning}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs tracking-wide flex items-center justify-center gap-2 shadow-lg shadow-purple-900/30 transition-all disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSpinning ? 'animate-spin' : ''}`} />
              {isSpinning ? 'Spinning Lucky Wheel...' : 'Spin Daily Wheel for Cash'}
            </button>
          </div>
        </div>
      </div>

      {/* 5 Ways to Earn Cash by Playing Section */}
      <div className="bg-[#181818] border border-neutral-800 rounded-2xl p-6 sm:p-7 shadow-lg space-y-5">
        <div>
          <div className="flex items-center gap-2">
            <Banknote className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white font-display">How to Get Money by Playing Games</h2>
          </div>
          <p className="text-xs text-neutral-400 mt-1">Real cash drops directly into your balance in five transparent ways</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Gamepad2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Instant Match Pay</h3>
                <span className="text-[11px] font-mono text-emerald-400 font-bold">$0.05 – $0.45 per match</span>
              </div>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Every round you play in Sone Snake, Orbit Pulse, 2048, or Minesweeper rewards cash scaling with your score.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">High Score Bounties</h3>
                <span className="text-[11px] font-mono text-amber-400 font-bold">+$0.50 Instant Bounty</span>
              </div>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Break your personal high score record in any mini-game to unlock an immediate cash bounty bonus.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Achievement Cash</h3>
                <span className="text-[11px] font-mono text-blue-400 font-bold">Up to $2.00 per trophy</span>
              </div>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              All 15 game achievements carry cash & coin bounties from $0.15 bronze up to $2.00 diamond achievements.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                <Flame className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Daily Streak Bonuses</h3>
                <span className="text-[11px] font-mono text-purple-400 font-bold">$0.25 – $2.50 daily</span>
              </div>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Keep your daily streak alive by playing at least one game every 24 hours to claim your escalating cash reward.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-neutral-900/70 border border-neutral-800 hover:border-emerald-500/30 transition-colors">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                <Coins className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Play Coin Conversion</h3>
                <span className="text-[11px] font-mono text-emerald-400 font-bold">1,000 Coins = $1.00 USD</span>
              </div>
            </div>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Coins earned from mini-games can be converted to real cash balance at any moment with 1-click.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-950/40 to-neutral-900 border border-emerald-500/30 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1 text-emerald-400 font-bold text-sm">
                <Zap className="w-4 h-4" /> Ready to earn right now?
              </div>
              <p className="text-xs text-neutral-300">Jump into the Arcade and play an instant mini-game now.</p>
            </div>
            <button
              onClick={() => setActiveTab('arcade')}
              className="mt-3 py-2 px-3 rounded-lg bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs flex items-center justify-center gap-1 transition-colors"
            >
              Open Games Arcade <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Cashout / Payout Methods Grid */}
      <div className="bg-[#181818] border border-neutral-800 rounded-2xl p-6 sm:p-7 shadow-lg space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-white font-display">Supported Cashout Payout Methods</h2>
            <p className="text-xs text-neutral-400">Withdraw your earnings directly to your preferred account</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            0% Withdrawal Fees • Verified Payouts
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {payoutOptions.map(option => (
            <div
              key={option.id}
              onClick={() => {
                setSelectedPayoutMethod(option.id);
                setCashoutSuccessData(null);
                setIsCashoutModalOpen(true);
              }}
              className="p-4 rounded-xl bg-neutral-900/80 hover:bg-neutral-850 border border-neutral-800 hover:border-emerald-500/50 cursor-pointer transition-all group flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-neutral-800 flex items-center justify-center group-hover:scale-105 transition-transform">
                  {renderPayoutIcon(option.id)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors">
                      {option.name}
                    </span>
                  </div>
                  <div className="text-[11px] text-neutral-400">
                    Min: <span className="font-mono text-neutral-300 font-semibold">${option.min.toFixed(2)}</span> • {option.fee}
                  </div>
                </div>
              </div>
              <div className="text-neutral-500 group-hover:text-emerald-400 transition-colors">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Transaction History Log Section */}
      <TransactionHistoryLog
        onOpenCashoutModal={() => {
          setCashoutSuccessData(null);
          setIsCashoutModalOpen(true);
        }}
        onOpenConvertModal={() => setIsConvertModalOpen(true)}
      />

      {/* CASHOUT MODAL DIALOG */}
      {isCashoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg bg-[#161616] border border-neutral-800 rounded-3xl p-6 sm:p-7 shadow-2xl overflow-hidden">
            {/* Close button */}
            <button
              onClick={() => setIsCashoutModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            {!cashoutSuccessData ? (
              <form onSubmit={handleExecuteCashout} className="space-y-5">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[11px] font-bold uppercase mb-2">
                    <Banknote className="w-3.5 h-3.5" />
                    Instant Cash Withdrawal
                  </div>
                  <h3 className="text-xl font-bold text-white font-display">Cash Out Earnings</h3>
                  <p className="text-xs text-neutral-400 mt-0.5">
                    Available cash balance: <strong className="text-emerald-400 font-mono">${wallet.cashBalance.toFixed(2)} USD</strong>
                  </p>
                </div>

                {/* Payout Method Selection */}
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2">
                    Select Payout Method
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {payoutOptions.map(m => (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => setSelectedPayoutMethod(m.id)}
                        className={`p-3 rounded-xl border text-left flex items-center gap-2.5 transition-all ${
                          selectedPayoutMethod === m.id
                            ? 'bg-emerald-950/60 border-emerald-500 text-white ring-1 ring-emerald-500/30'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {renderPayoutIcon(m.id, 'w-4 h-4 shrink-0')}
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{m.name}</div>
                          <div className="text-[10px] text-neutral-500 font-mono">Min ${m.min.toFixed(0)}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Denomination / Amount presets */}
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-2">
                    Withdrawal Amount (USD)
                  </label>
                  <div className="grid grid-cols-4 gap-2 mb-2">
                    {[1.00, 5.00, 10.00, 20.00].map(amt => (
                      <button
                        type="button"
                        key={amt}
                        onClick={() => setCashoutAmount(amt)}
                        disabled={amt > wallet.cashBalance}
                        className={`py-2 px-3 rounded-xl border font-mono font-bold text-xs transition-all ${
                          cashoutAmount === amt
                            ? 'bg-[#00875a] border-emerald-400 text-white shadow-md'
                            : amt > wallet.cashBalance
                            ? 'bg-neutral-900 border-neutral-800 text-neutral-600 cursor-not-allowed'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:text-white'
                        }`}
                      >
                        ${amt.toFixed(2)}
                      </button>
                    ))}
                  </div>

                  {/* Custom amount input */}
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400 font-mono font-bold text-sm">$</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1.00"
                      max={wallet.cashBalance}
                      value={cashoutAmount}
                      onChange={e => setCashoutAmount(parseFloat(e.target.value) || 0)}
                      className="w-full bg-neutral-900 border border-neutral-800 focus:border-emerald-500 rounded-xl pl-8 pr-4 py-2.5 text-white font-mono text-sm outline-none"
                    />
                  </div>
                </div>

                {/* Account details input */}
                <div>
                  <label className="block text-xs font-bold text-neutral-300 uppercase tracking-wider mb-1.5">
                    {selectedPayoutMethod === 'paypal' && 'PayPal Email Address'}
                    {selectedPayoutMethod === 'google_play' && 'Google Play Account Email'}
                    {selectedPayoutMethod === 'amazon' && 'Amazon Delivery Email'}
                    {selectedPayoutMethod === 'visa_card' && 'Recipient Email for Virtual Card'}
                    {selectedPayoutMethod === 'apple_gift' && 'Apple ID Email'}
                    {selectedPayoutMethod === 'bank_transfer' && 'Bank Account / IBAN / Routing'}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={
                      selectedPayoutMethod === 'bank_transfer'
                        ? 'e.g. US89370400440532013000'
                        : 'e.g. player@gmail.com'
                    }
                    value={recipientAccount}
                    onChange={e => setRecipientAccount(e.target.value)}
                    className="w-full bg-neutral-900 border border-neutral-800 focus:border-emerald-500 rounded-xl px-4 py-2.5 text-white text-xs outline-none"
                  />
                  <span className="text-[11px] text-neutral-500 mt-1 block">
                    Zero fees apply. Instant processing directly to your selected destination.
                  </span>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  disabled={cashoutAmount <= 0 || cashoutAmount > wallet.cashBalance || !recipientAccount.trim()}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-[#00875a] to-[#34a853] hover:from-[#00734c] hover:to-[#2e9348] text-white font-bold text-sm tracking-wide shadow-xl shadow-emerald-950/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
                >
                  <Banknote className="w-4 h-4" />
                  Confirm & Withdraw ${cashoutAmount.toFixed(2)}
                </button>
              </form>
            ) : (
              /* Receipt & Confirmation view */
              <div className="space-y-5 text-center py-2 animate-in zoom-in-95 duration-200">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center mx-auto text-2xl">
                  <Check className="w-8 h-8 text-emerald-400" />
                </div>

                <div>
                  <h3 className="text-xl font-bold text-white font-display">Withdrawal Confirmed!</h3>
                  <p className="text-xs text-neutral-400 mt-1">
                    Your payout has been processed successfully.
                  </p>
                </div>

                <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 text-left space-y-2.5 text-xs font-mono">
                  <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                    <span className="text-neutral-400 font-sans">Payout Amount:</span>
                    <strong className="text-emerald-400 text-sm font-black">${cashoutSuccessData.amount.toFixed(2)} USD</strong>
                  </div>
                  <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                    <span className="text-neutral-400 font-sans">Payout Method:</span>
                    <span className="text-white uppercase font-sans font-bold">{cashoutSuccessData.method.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
                    <span className="text-neutral-400 font-sans">Reference Code:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-amber-400 font-bold">{cashoutSuccessData.referenceCode}</span>
                      <button
                        onClick={() => copyRefCode(cashoutSuccessData.referenceCode)}
                        className="text-neutral-400 hover:text-white"
                        title="Copy Code"
                      >
                        {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-neutral-400 font-sans">Status:</span>
                    <span className="text-emerald-400 font-bold">COMPLETED • INSTANT</span>
                  </div>
                </div>

                <div className="flex gap-2.5">
                  <button
                    onClick={() => {
                      setIsCashoutModalOpen(false);
                      setCashoutSuccessData(null);
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs transition-colors"
                  >
                    Done
                  </button>
                  <button
                    onClick={() => {
                      setIsCashoutModalOpen(false);
                      setActiveTab('arcade');
                    }}
                    className="w-full py-3 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs transition-colors flex items-center justify-center gap-1"
                  >
                    Play & Earn More <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CONVERT COINS MODAL */}
      {isConvertModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-md bg-[#161616] border border-neutral-800 rounded-3xl p-6 shadow-2xl overflow-hidden space-y-4">
            <button
              onClick={() => setIsConvertModalOpen(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-[11px] font-bold uppercase mb-2">
                <Coins className="w-3.5 h-3.5" />
                Coin Exchange
              </div>
              <h3 className="text-xl font-bold text-white font-display">Convert Play Coins to Cash</h3>
              <p className="text-xs text-neutral-400 mt-1">
                Your Coins: <strong className="text-amber-400 font-mono">{wallet.coinsBalance.toLocaleString()} Coins</strong> (1,000 Coins = $1.00 USD)
              </p>
            </div>

            <div className="bg-neutral-900 p-4 rounded-2xl border border-neutral-800 space-y-3">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-neutral-400 font-sans">Coins to Convert:</span>
                <span className="text-amber-300 font-bold">{coinsToConvert.toLocaleString()} Coins</span>
              </div>
              <input
                type="range"
                min="100"
                max={Math.max(100, wallet.coinsBalance)}
                step="100"
                value={coinsToConvert}
                onChange={e => setCoinsToConvert(parseInt(e.target.value) || 0)}
                className="w-full accent-emerald-500"
              />
              <div className="flex items-center justify-between text-xs pt-2 border-t border-neutral-800">
                <span className="text-neutral-400">Cash You Will Receive:</span>
                <span className="text-emerald-400 font-mono font-black text-base">
                  +${((coinsToConvert / 1000)).toFixed(2)} USD
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setCoinsToConvert(500)}
                className="py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-neutral-300 hover:text-white"
              >
                500 Coins ($0.50)
              </button>
              <button
                onClick={() => setCoinsToConvert(1000)}
                className="py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-neutral-300 hover:text-white"
              >
                1,000 Coins ($1.00)
              </button>
              <button
                onClick={() => setCoinsToConvert(wallet.coinsBalance)}
                className="py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs font-mono text-emerald-400 hover:text-emerald-300 font-bold"
              >
                Max All
              </button>
            </div>

            <button
              onClick={handleConvertCoins}
              disabled={coinsToConvert > wallet.coinsBalance || coinsToConvert <= 0}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-[#00875a] to-[#34a853] hover:from-[#00734c] hover:to-[#2e9348] text-white font-bold text-xs tracking-wide shadow-lg disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Confirm & Credit +${((coinsToConvert / 1000)).toFixed(2)} Cash
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
