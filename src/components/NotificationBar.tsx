import React, { useState, useEffect } from 'react';
import {
  Bell,
  Banknote,
  Trophy,
  Target,
  MessageSquare,
  Info,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { AppNotification, NotificationCategory } from '../types';

export const OPEN_NOTIFICATIONS_EVENT = 'sone-open-notifications';

export function openNotificationsCenter(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_NOTIFICATIONS_EVENT));
}

function getCategoryMeta(category: NotificationCategory): {
  label: string;
  accentClass: string;
  Icon: React.ComponentType<{ className?: string }>;
} {
  switch (category) {
    case 'reward':
      return { label: 'Reward', accentClass: 'text-emerald-400', Icon: Banknote };
    case 'achievement':
      return { label: 'Trophy', accentClass: 'text-amber-400', Icon: Trophy };
    case 'mission':
      return { label: 'Mission', accentClass: 'text-sky-400', Icon: Target };
    case 'social':
      return { label: 'Social', accentClass: 'text-violet-400', Icon: MessageSquare };
    default:
      return { label: 'Update', accentClass: 'text-[#34a853]', Icon: Info };
  }
}

export const NotificationBar: React.FC = () => {
  const {
    notifications,
    unreadNotificationsCount,
    isNotificationBarVisible,
    setNotificationBarVisible,
    markNotificationRead,
    setActiveTab,
    allGames,
    viewGameDetails,
    theme,
  } = useGame();

  const [activeIndex, setActiveIndex] = useState(0);

  // Reset to newest notification when new notifications arrive
  useEffect(() => {
    setActiveIndex(0);
  }, [notifications.length]);

  if (!isNotificationBarVisible || notifications.length === 0) {
    return null;
  }

  const safeIndex = activeIndex >= notifications.length ? 0 : activeIndex;
  const current: AppNotification = notifications[safeIndex];
  const { label, accentClass, Icon } = getCategoryMeta(current.category);
  const isLight = theme === 'light';

  const handlePrev = () => {
    setActiveIndex(prev => (prev - 1 + notifications.length) % notifications.length);
  };

  const handleNext = () => {
    setActiveIndex(prev => (prev + 1) % notifications.length);
  };

  const handleNotificationAction = () => {
    markNotificationRead(current.id);
    if (current.gameId) {
      const targetGame = allGames.find(g => g.id === current.gameId);
      if (targetGame) {
        viewGameDetails(targetGame, current.focusSection || 'overview');
        return;
      }
    }
    if (current.targetTab) {
      setActiveTab(current.targetTab);
    }
  };

  const hasAction = Boolean(current.targetTab || current.gameId);

  return (
    <div
      id="top-notification-bar"
      role="region"
      aria-label="Notification Bar"
      className={`w-full border-b px-4 lg:px-8 py-2 text-xs transition-colors ${
        isLight
          ? 'bg-emerald-50 border-slate-300 text-slate-800'
          : 'bg-[#161a18] border-neutral-800/90 text-neutral-200'
      }`}
    >
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Active Notification Content */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
              isLight
                ? 'bg-white border border-slate-300'
                : 'bg-neutral-900 border border-neutral-800'
            }`}
          >
            <Icon className={`w-3.5 h-3.5 ${accentClass}`} />
          </div>

          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span className={`font-bold whitespace-nowrap shrink-0 ${accentClass}`}>
              {label}
            </span>
            {!current.read && (
              <span
                className={`text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${
                  isLight ? 'text-emerald-800' : 'text-emerald-300'
                }`}
              >
                New
              </span>
            )}
            <span className="text-neutral-500 shrink-0" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-semibold truncate ${
                isLight ? 'text-slate-900' : 'text-white'
              }`}
            >
              {current.title}
            </span>
            <span className="text-neutral-500 hidden sm:inline shrink-0" aria-hidden="true">
              ·
            </span>
            <span
              className={`truncate hidden sm:inline ${
                isLight ? 'text-slate-600' : 'text-neutral-400'
              }`}
            >
              {current.message}
            </span>
            <span
              className={`text-[11px] font-mono tabular-nums whitespace-nowrap shrink-0 hidden md:inline ${
                isLight ? 'text-slate-500' : 'text-neutral-500'
              }`}
            >
              {current.createdAt}
            </span>
          </div>
        </div>

        {/* Right: Bar Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hasAction && (
            <button
              id="notification-bar-action-btn"
              type="button"
              onClick={handleNotificationAction}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-[11px] whitespace-nowrap shrink-0 transition-colors ${
                isLight
                  ? 'bg-[#00754a] hover:bg-[#006039] text-white'
                  : 'bg-[#00875a] hover:bg-[#00754a] text-white'
              }`}
            >
              <span>{current.actionLabel || 'Open'}</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          )}

          {!current.read && (
            <button
              id="notification-bar-mark-read-btn"
              type="button"
              onClick={() => markNotificationRead(current.id)}
              title="Mark this notification as read"
              className={`p-1.5 rounded-lg border transition-colors ${
                isLight
                  ? 'border-slate-300 text-slate-700 hover:bg-white'
                  : 'border-neutral-800 text-neutral-300 hover:bg-neutral-800 hover:text-white'
              }`}
              aria-label="Mark notification as read"
            >
              <Check className="w-3.5 h-3.5 text-[#34a853]" />
            </button>
          )}

          {notifications.length > 1 && (
            <div
              className={`flex items-center rounded-lg border ${
                isLight ? 'border-slate-300 bg-white' : 'border-neutral-800 bg-neutral-900'
              }`}
            >
              <button
                id="notification-bar-prev-btn"
                type="button"
                onClick={handlePrev}
                className={`p-1 rounded-l-lg transition-colors ${
                  isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
                aria-label="Previous notification"
                title="Previous notification"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span
                className={`px-1.5 text-[11px] font-mono tabular-nums ${
                  isLight ? 'text-slate-700' : 'text-neutral-300'
                }`}
              >
                {safeIndex + 1}/{notifications.length}
              </span>
              <button
                id="notification-bar-next-btn"
                type="button"
                onClick={handleNext}
                className={`p-1 rounded-r-lg transition-colors ${
                  isLight
                    ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
                }`}
                aria-label="Next notification"
                title="Next notification"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <button
            id="notification-bar-inbox-btn"
            type="button"
            onClick={openNotificationsCenter}
            className={`hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
              isLight
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                : 'border-neutral-800 bg-neutral-900 text-neutral-300 hover:bg-neutral-800 hover:text-white'
            }`}
            title="Open all notifications"
          >
            <Bell className="w-3 h-3 text-[#34a853]" />
            <span className="font-mono tabular-nums">
              Inbox{unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}
            </span>
          </button>

          <button
            id="notification-bar-close-btn"
            type="button"
            onClick={() => setNotificationBarVisible(false)}
            className={`p-1.5 rounded-lg transition-colors ${
              isLight
                ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
            }`}
            aria-label="Hide notification bar"
            title="Hide notification bar (reopen via Notification Bell)"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
