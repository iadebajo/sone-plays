import React from 'react';
import { Home, Gamepad2, Trophy, BarChart3, User, Banknote, Wand2, Sparkles, Cloud, Mail, Youtube, Database } from 'lucide-react';
import { useGame } from '../context/GameContext';

export const Navigation: React.FC = () => {
  const { activeTab, setActiveTab, achievements, wallet, customGames, theme } = useGame();

  const unlockedAchievementsCount = achievements.filter(a => a.unlocked).length;

  const navItems = [
    { id: 'home' as const, label: 'For You', icon: Home },
    {
      id: 'playstore' as const,
      label: 'Play Store',
      icon: Sparkles,
      badge: '1B+',
      badgeStyle: 'playstore',
    },
    { id: 'arcade' as const, label: 'Arcade', icon: Gamepad2 },
    {
      id: 'creator' as const,
      label: 'Studio',
      icon: Wand2,
      badge: customGames.length > 0 ? `${customGames.length}` : 'New',
      badgeStyle: 'studio',
    },
    {
      id: 'rewards' as const,
      label: 'Rewards & Cash',
      icon: Banknote,
      badge: `$${wallet.cashBalance.toFixed(2)}`,
      badgeStyle: 'cash',
    },
    {
      id: 'achievements' as const,
      label: 'Achievements',
      icon: Trophy,
      badge: unlockedAchievementsCount.toString(),
    },
    { id: 'leaderboards' as const, label: 'Leaderboards', icon: BarChart3 },
    {
      id: 'drive' as const,
      label: 'Google Drive',
      icon: Cloud,
      badge: 'Cloud',
      badgeStyle: 'drive',
    },
    {
      id: 'gmail' as const,
      label: 'Gmail',
      icon: Mail,
      badge: 'Mail',
      badgeStyle: 'gmail',
    },
    {
      id: 'youtube' as const,
      label: 'YouTube',
      icon: Youtube,
      badge: 'YT',
      badgeStyle: 'youtube',
    },
    {
      id: 'database' as const,
      label: 'SQL Metrics',
      icon: Database,
      badge: 'DB',
      badgeStyle: 'database',
    },
    { id: 'profile' as const, label: 'Profile', icon: User },
  ];

  return (
    <>
      {/* Desktop Horizontal Navigation Pills */}
      <div className={`hidden md:flex items-center justify-center py-4 px-4 ${theme === 'light' ? 'bg-[#f8fafc]' : 'bg-[#121212]'}`}>
        <nav className={`flex items-center gap-1.5 overflow-x-auto max-w-full ${theme === 'light' ? 'bg-white border-slate-300' : 'bg-[#1a1a1a] border-neutral-800'} p-1.5 rounded-2xl border shadow-md`}>
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`desktop-nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center gap-2 px-4 lg:px-5 py-2.5 rounded-xl font-semibold text-xs transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#00875a] text-white shadow-md'
                    : theme === 'light'
                    ? 'text-slate-700 hover:text-slate-950 hover:bg-slate-100'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-white' : item.id === 'rewards' ? 'text-emerald-500' : theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`} />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold font-mono ${
                      item.badgeStyle === 'cash'
                        ? isActive
                          ? 'bg-black/40 text-emerald-200 border border-emerald-300/30'
                          : theme === 'light'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                        : item.badgeStyle === 'playstore'
                        ? isActive
                          ? 'bg-black/40 text-amber-200 border border-amber-300/30'
                          : theme === 'light'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-emerald-950/90 text-emerald-300 border border-emerald-500/40'
                        : item.badgeStyle === 'studio'
                        ? isActive
                          ? 'bg-black/40 text-cyan-200 border border-cyan-300/30'
                          : theme === 'light'
                          ? 'bg-purple-100 text-purple-800 border border-purple-300'
                          : 'bg-purple-950/80 text-purple-300 border border-purple-500/40'
                        : item.badgeStyle === 'drive'
                        ? isActive
                          ? 'bg-black/40 text-sky-200 border border-sky-300/30'
                          : theme === 'light'
                          ? 'bg-sky-100 text-sky-800 border border-sky-300'
                          : 'bg-sky-950/80 text-sky-300 border border-sky-500/40'
                        : item.badgeStyle === 'gmail'
                        ? isActive
                          ? 'bg-black/40 text-rose-200 border border-rose-300/30'
                          : theme === 'light'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-rose-950/80 text-rose-300 border border-rose-500/40'
                        : item.badgeStyle === 'youtube'
                        ? isActive
                          ? 'bg-black/40 text-red-200 border border-red-300/30'
                          : theme === 'light'
                          ? 'bg-red-100 text-red-800 border border-red-300'
                          : 'bg-red-950/80 text-red-300 border border-red-500/40'
                        : item.badgeStyle === 'database'
                        ? isActive
                          ? 'bg-black/40 text-emerald-200 border border-emerald-300/30'
                          : theme === 'light'
                          ? 'bg-slate-200 text-slate-800 border border-slate-300'
                          : 'bg-neutral-800 text-emerald-300 border border-emerald-500/30'
                        : isActive
                        ? 'bg-black/30 text-emerald-200'
                        : theme === 'light'
                        ? 'bg-slate-200 text-slate-800'
                        : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Bottom Navigation Bar (Google Play Games Mobile Style) */}
      <div className={`md:hidden fixed bottom-0 inset-x-0 z-30 overflow-x-auto ${theme === 'light' ? 'bg-white/95 border-slate-300' : 'bg-[#161616]/95 border-neutral-800'} backdrop-blur-lg border-t py-1.5 px-2`}>
        <div className="flex items-center justify-around min-w-max gap-1 mx-auto">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                id={`mobile-nav-${item.id}`}
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all relative ${
                  isActive
                    ? theme === 'light' ? 'text-emerald-700 font-bold' : 'text-[#34a853]'
                    : theme === 'light' ? 'text-slate-600 hover:text-slate-900' : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <div
                  className={`w-9 h-7 rounded-full flex items-center justify-center transition-all relative ${
                    isActive
                      ? theme === 'light' ? 'bg-emerald-100 text-emerald-700' : 'bg-[#00875a]/25 text-[#34a853]'
                      : item.id === 'rewards' ? 'text-emerald-500' : theme === 'light' ? 'text-slate-500' : 'text-neutral-400'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.id === 'rewards' && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                  )}
                </div>
                <span className="text-[9px] font-semibold mt-0.5 max-w-[56px] truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
