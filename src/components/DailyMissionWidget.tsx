import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  CheckCircle2,
  Clock,
  Sparkles,
  Trophy,
  Zap,
  RefreshCw,
  Plus,
  Trash2,
  AlertCircle,
  ListTodo,
  Flame,
  Coins,
  DollarSign,
  Check,
  ChevronDown,
  Play,
  ShieldCheck,
  Target,
  TrendingUp,
  X,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { useGame } from '../context/GameContext';
import {
  initAuth,
  googleSignIn,
  logout,
  getAccessToken,
  listTaskLists,
  getOrCreateGamingTaskList,
  insertTask,
  patchTask,
  deleteTask,
  syncMissionsToGoogleTasks,
  DailyMission,
  GoogleTaskList,
} from '../services/googleTasksService';
import { User } from 'firebase/auth';

const STORAGE_KEY = 'soneplays_daily_missions_v1';

export const DailyMissionWidget: React.FC = () => {
  const {
    stats,
    wallet,
    profile,
    allGames,
    launchGame,
    addXP,
    addCashReward,
    addToast,
  } = useGame();

  // Auth & Google Tasks state
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [taskLists, setTaskLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Active filter tab
  const [filterCategory, setFilterCategory] = useState<'all' | 'gameplay' | 'play_to_earn' | 'level' | 'custom'>('all');

  // Confirmation modal state (MANDATORY for Workspace data mutations)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    description: string;
    confirmButtonText: string;
    isDestructive?: boolean;
    onConfirm: () => Promise<void>;
  }>({
    isOpen: false,
    title: '',
    description: '',
    confirmButtonText: 'Confirm',
    onConfirm: async () => {},
  });

  // New Mission Modal state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newMissionTitle, setNewMissionTitle] = useState('');
  const [newMissionDesc, setNewMissionDesc] = useState('');
  const [newMissionCategory, setNewMissionCategory] = useState<'gameplay' | 'play_to_earn' | 'custom'>('gameplay');
  const [newMissionTarget, setNewMissionTarget] = useState('10');
  const [newMissionUnit, setNewMissionUnit] = useState('Points');
  const [newMissionCash, setNewMissionCash] = useState('0.25');
  const [newMissionCoins, setNewMissionCoins] = useState('150');
  const [newMissionXP, setNewMissionXP] = useState('400');
  const [selectedGameId, setSelectedGameId] = useState<string>('sone-snake');

  // Load baseline missions or restore from localStorage
  const [missions, setMissions] = useState<DailyMission[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Fallback
    }

    return [
      {
        id: 'mission-snake-15',
        title: 'Score 15 in Sone Snake',
        description: 'Navigate the snake and devour glowing apples without crashing.',
        gameId: 'sone-snake',
        category: 'gameplay',
        currentValue: 0,
        targetValue: 15,
        unit: 'Points',
        cashReward: 0.35,
        coinsReward: 200,
        xpReward: 600,
        completed: false,
        claimed: false,
        dueString: 'Today',
        isCustom: false,
      },
      {
        id: 'mission-play-3-games',
        title: 'Instant Play Marathon (3 Games)',
        description: 'Try 3 different instant games from the arcade catalog today.',
        category: 'gameplay',
        currentValue: 0,
        targetValue: 3,
        unit: 'Games Played',
        cashReward: 0.30,
        coinsReward: 250,
        xpReward: 500,
        completed: false,
        claimed: false,
        dueString: 'Today',
        isCustom: false,
      },
      {
        id: 'mission-p2e-earnings',
        title: 'Play-to-Earn $1.00 Cash Milestone',
        description: 'Accumulate at least $1.00 USD in total gaming cash rewards.',
        category: 'play_to_earn',
        currentValue: 0,
        targetValue: 1.0,
        unit: 'USD ($)',
        cashReward: 0.50,
        coinsReward: 350,
        xpReward: 750,
        completed: false,
        claimed: false,
        dueString: 'Today',
        isCustom: false,
      },
      {
        id: 'mission-coins-1000',
        title: 'Token Stacker: 1,000 Gamer Coins',
        description: 'Earn 1,000 coins across high scores and minigames to redeem gift cards.',
        category: 'play_to_earn',
        currentValue: 0,
        targetValue: 1000,
        unit: 'Coins',
        cashReward: 0.20,
        coinsReward: 150,
        xpReward: 400,
        completed: false,
        claimed: false,
        dueString: 'Today',
        isCustom: false,
      },
      {
        id: 'mission-level-advance',
        title: 'Gamer Tag Ascension: Level 2+',
        description: 'Level up your official Google Gamer profile with action XP.',
        category: 'level',
        currentValue: 1,
        targetValue: 2,
        unit: 'Level',
        cashReward: 0.25,
        coinsReward: 200,
        xpReward: 500,
        completed: false,
        claimed: false,
        dueString: 'Today',
        isCustom: false,
      },
    ];
  });

  // Listen to Auth State
  useEffect(() => {
    const unsubscribe = initAuth(
      (user, token) => {
        setCurrentUser(user);
        setAccessToken(token);
      },
      () => {
        setCurrentUser(null);
        setAccessToken(null);
      }
    );
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, []);

  // Update missions with latest live gaming stats & wallet data
  useEffect(() => {
    setMissions(prevMissions => {
      const distinctGamesPlayed = Object.values(stats).filter(s => s && s.timesPlayed > 0).length;
      const snakeHighScore = stats['sone-snake']?.highScore || 0;
      const totalCashEarned = wallet.totalEarnedCash || wallet.cashBalance || 0;
      const coinsBal = wallet.coinsBalance || 0;
      const currentLevel = profile.level || 1;

      return prevMissions.map(m => {
        let current = m.currentValue;

        if (m.id === 'mission-snake-15') {
          current = snakeHighScore;
        } else if (m.id === 'mission-play-3-games') {
          current = distinctGamesPlayed;
        } else if (m.id === 'mission-p2e-earnings') {
          current = Number(totalCashEarned.toFixed(2));
        } else if (m.id === 'mission-coins-1000') {
          current = coinsBal;
        } else if (m.id === 'mission-level-advance') {
          current = currentLevel;
        }

        const isComplete = current >= m.targetValue || m.completed;

        return {
          ...m,
          currentValue: current,
          completed: isComplete,
        };
      });
    });
  }, [stats, wallet, profile]);

  // Save to localStorage whenever missions update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(missions));
    } catch {
      // Storage error safeguard
    }
  }, [missions]);

  // Load Task Lists when access token is present
  const refreshTaskLists = useCallback(async () => {
    if (!accessToken) return;
    try {
      const lists = await listTaskLists();
      setTaskLists(lists);
      const gamingList = await getOrCreateGamingTaskList();
      setSelectedListId(gamingList.id);
    } catch (err: any) {
      console.warn('Could not load Google Tasks lists:', err);
    }
  }, [accessToken]);

  useEffect(() => {
    if (accessToken) {
      refreshTaskLists();
    }
  }, [accessToken, refreshTaskLists]);

  // Google Sign-In Handler
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    try {
      const res = await googleSignIn();
      if (res) {
        setCurrentUser(res.user);
        setAccessToken(res.accessToken);
        addToast({
          title: 'Google Tasks Connected!',
          subtitle: `Signed in as ${res.user.displayName || res.user.email}. Daily Missions are ready to sync.`,
          type: 'quest',
        });
        refreshTaskLists();
      }
    } catch (err: any) {
      console.error('Sign in failed:', err);
      addToast({
        title: 'Sign In Failed',
        subtitle: err.message || 'Could not complete Google Sign-In.',
        type: 'quest',
      });
    } finally {
      setIsSigningIn(false);
    }
  };

  // Google Sign-Out
  const handleLogout = async () => {
    await logout();
    setCurrentUser(null);
    setAccessToken(null);
    setTaskLists([]);
    setSelectedListId('');
    addToast({
      title: 'Google Tasks Disconnected',
      subtitle: 'You have disconnected your Google Tasks integration.',
      type: 'quest',
    });
  };

  // Trigger Google Tasks Synchronization with User Confirmation
  const promptSyncGoogleTasks = () => {
    if (!accessToken || !selectedListId) {
      handleGoogleSignIn();
      return;
    }

    const currentListName = taskLists.find(l => l.id === selectedListId)?.title || 'SonePlays Gaming Missions';

    setConfirmModal({
      isOpen: true,
      title: 'Sync Missions to Google Tasks?',
      description: `This will synchronize all ${missions.length} daily missions, your current progress bars, and completion milestones directly with your Google Tasks list "${currentListName}".`,
      confirmButtonText: 'Sync Now',
      isDestructive: false,
      onConfirm: async () => {
        setIsSyncing(true);
        try {
          const { syncedMissions, count } = await syncMissionsToGoogleTasks(selectedListId, missions);
          setMissions(syncedMissions);
          setLastSyncTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
          addToast({
            title: 'Google Tasks Synced!',
            subtitle: `Successfully synchronized ${count} missions with your Google Tasks account.`,
            type: 'quest',
          });
        } catch (err: any) {
          console.error('Sync failed:', err);
          addToast({
            title: 'Sync Failed',
            subtitle: err.message || 'Error communicating with Google Tasks API.',
            type: 'quest',
          });
        } finally {
          setIsSyncing(false);
        }
      },
    });
  };

  // Claim Mission Reward & Mark Task Complete with User Confirmation
  const promptClaimMission = (mission: DailyMission) => {
    if (mission.claimed) return;

    if (!mission.completed) {
      addToast({
        title: 'Mission In Progress',
        subtitle: `Keep playing to reach ${mission.targetValue} ${mission.unit}! Currently at ${mission.currentValue}.`,
        type: 'quest',
      });
      return;
    }

    const hasGoogleTask = Boolean(mission.taskId && selectedListId && accessToken);

    setConfirmModal({
      isOpen: true,
      title: `Claim Bounty: ${mission.title}`,
      description: hasGoogleTask
        ? `This will mark this mission as COMPLETED in your Google Tasks account and credit +$${mission.cashReward.toFixed(2)} USD and +${mission.coinsReward} Coins to your SonePlays wallet.`
        : `Claim your Play-to-Earn reward: +$${mission.cashReward.toFixed(2)} USD, +${mission.coinsReward} Coins, and +${mission.xpReward} XP?`,
      confirmButtonText: 'Claim & Complete',
      isDestructive: false,
      onConfirm: async () => {
        // Credit game context
        addCashReward(mission.cashReward, mission.coinsReward, `Mission Bounty: ${mission.title}`, 'daily_quest');
        addXP(mission.xpReward, `Mission Completed: ${mission.title}`);

        // Confetti celebration
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#00875a', '#34a853', '#fbbc05', '#ffffff'],
          });
        } catch {
          // ignore
        }

        // Update in Google Tasks if synced
        if (hasGoogleTask && mission.taskId) {
          try {
            await patchTask(selectedListId, mission.taskId, {
              status: 'completed',
              notes: `[SonePlays Gaming Mission] COMPLETED & CLAIMED!\nEarned: +$${mission.cashReward.toFixed(2)} Cash & +${mission.coinsReward} Coins.\n(Auto-synced with Google Play Games)`,
            });
          } catch (err) {
            console.warn('Could not update task status in Google Tasks:', err);
          }
        }

        // Update local state
        setMissions(prev =>
          prev.map(m => (m.id === mission.id ? { ...m, claimed: true, completed: true } : m))
        );

        addToast({
          title: 'Reward Claimed!',
          subtitle: `+$${mission.cashReward.toFixed(2)} USD & +${mission.coinsReward} Coins added to your wallet!`,
          type: 'cash_reward',
          cash: mission.cashReward,
          coins: mission.coinsReward,
          xp: mission.xpReward,
        });
      },
    });
  };

  // Delete Custom Mission with Mandatory User Confirmation
  const promptDeleteMission = (mission: DailyMission) => {
    setConfirmModal({
      isOpen: true,
      title: `Delete Mission?`,
      description: `Are you sure you want to delete "${mission.title}"?${
        mission.taskId
          ? ' This will also permanently remove the task from your Google Tasks account.'
          : ''
      }`,
      confirmButtonText: 'Delete Mission',
      isDestructive: true,
      onConfirm: async () => {
        if (mission.taskId && selectedListId && accessToken) {
          try {
            await deleteTask(selectedListId, mission.taskId);
          } catch (err) {
            console.warn('Failed to delete from Google Tasks:', err);
          }
        }
        setMissions(prev => prev.filter(m => m.id !== mission.id));
        addToast({
          title: 'Mission Removed',
          subtitle: `"${mission.title}" has been removed.`,
          type: 'quest',
        });
      },
    });
  };

  // Create New Custom Mission with User Confirmation
  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMissionTitle.trim()) return;

    const targetVal = parseFloat(newMissionTarget) || 10;
    const cashVal = parseFloat(newMissionCash) || 0.25;
    const coinsVal = parseInt(newMissionCoins, 10) || 150;
    const xpVal = parseInt(newMissionXP, 10) || 400;

    const newMission: DailyMission = {
      id: `custom-mission-${Date.now()}`,
      title: newMissionTitle.trim(),
      description: newMissionDesc.trim() || 'Custom gaming milestone',
      gameId: newMissionCategory === 'gameplay' ? selectedGameId : undefined,
      category: newMissionCategory,
      currentValue: 0,
      targetValue: targetVal,
      unit: newMissionUnit.trim() || 'Points',
      cashReward: cashVal,
      coinsReward: coinsVal,
      xpReward: xpVal,
      completed: false,
      claimed: false,
      dueString: 'Today',
      isCustom: true,
    };

    setIsCreateModalOpen(false);

    // If connected to Google Tasks, sync directly with confirmation
    if (accessToken && selectedListId) {
      setConfirmModal({
        isOpen: true,
        title: 'Add Task to Google Tasks?',
        description: `Create "${newMission.title}" in your Google Tasks list "${
          taskLists.find(l => l.id === selectedListId)?.title || 'SonePlays Gaming Missions'
        }"?`,
        confirmButtonText: 'Create in Google Tasks',
        isDestructive: false,
        onConfirm: async () => {
          try {
            const task = await insertTask(selectedListId, {
              title: newMission.title,
              notes: `[SonePlays Gaming Mission]\nGoal: 0 / ${targetVal} ${newMission.unit}\nReward: +$${cashVal.toFixed(2)} USD • +${coinsVal} Coins • +${xpVal} XP\nDescription: ${newMission.description}`,
            });
            newMission.taskId = task.id;
            newMission.taskListId = selectedListId;
            newMission.lastSyncedAt = new Date().toISOString();
            setMissions(prev => [newMission, ...prev]);
            addToast({
              title: 'Mission Created in Google Tasks!',
              subtitle: `"${newMission.title}" added to your Google Tasks.`,
              type: 'quest',
            });
          } catch (err: any) {
            console.error('Failed to create in Google Tasks:', err);
            setMissions(prev => [newMission, ...prev]);
            addToast({
              title: 'Saved Locally',
              subtitle: 'Saved mission locally (could not create in Google Tasks).',
              type: 'quest',
            });
          }
        },
      });
    } else {
      setMissions(prev => [newMission, ...prev]);
      addToast({
        title: 'Custom Mission Added!',
        subtitle: `"${newMission.title}" added to your daily goals.`,
        type: 'quest',
      });
    }

    // Reset form
    setNewMissionTitle('');
    setNewMissionDesc('');
  };

  // Filtered list of missions
  const filteredMissions = useMemo(() => {
    if (filterCategory === 'all') return missions;
    return missions.filter(m => m.category === filterCategory);
  }, [missions, filterCategory]);

  // Overall Completion Metrics
  const completedCount = missions.filter(m => m.completed).length;
  const claimedCount = missions.filter(m => m.claimed).length;
  const overallPercentage = Math.round((completedCount / (missions.length || 1)) * 100);

  return (
    <div
      id="daily-mission-widget"
      className="bg-[#181818] border border-neutral-800 rounded-3xl p-5 sm:p-6 shadow-xl relative overflow-hidden transition-all"
    >
      {/* Background ambient gamer lighting */}
      <div className="absolute top-0 right-0 w-96 h-96 bg-[#00875a]/10 rounded-full blur-3xl pointer-events-none -mr-20 -mt-20" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-amber-500/5 rounded-full blur-3xl pointer-events-none -ml-20 -mb-20" />

      {/* Widget Header & Google Tasks Integration Status */}
      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 pb-5 border-b border-neutral-800/80">
        <div>
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full bg-[#00875a]/20 border border-[#00875a]/40 text-[#34a853] text-[11px] font-mono font-bold uppercase tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#34a853] animate-pulse" />
              Google Tasks Live Sync
            </span>
            <span className="text-xs text-neutral-400 flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-amber-400" />
              {completedCount}/{missions.length} Goals Completed ({overallPercentage}%)
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white font-display flex items-center gap-2.5">
            <ListTodo className="w-6 h-6 text-[#00875a]" />
            Daily Missions & Play-to-Earn Milestones
          </h2>
          <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
            Sync gaming goals with your Google Tasks account. Complete objectives and earn instant cash bounties.
          </p>
        </div>

        {/* Google Tasks Auth & List Selector / Connect Card */}
        <div className="flex items-center gap-2.5 w-full lg:w-auto flex-wrap sm:flex-nowrap justify-start lg:justify-end">
          {accessToken && currentUser ? (
            <div className="flex items-center gap-2 flex-wrap">
              {/* Task list picker */}
              {taskLists.length > 0 && (
                <div className="relative">
                  <select
                    id="google-tasks-list-select"
                    value={selectedListId}
                    onChange={e => setSelectedListId(e.target.value)}
                    className="bg-neutral-900 border border-neutral-700 hover:border-neutral-600 text-white text-xs rounded-xl px-3 py-2 pr-7 font-medium appearance-none focus:outline-none focus:border-[#00875a] transition-all cursor-pointer"
                  >
                    {taskLists.map(list => (
                      <option key={list.id} value={list.id}>
                        {list.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="w-3.5 h-3.5 text-neutral-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              )}

              {/* Sync Button */}
              <button
                id="sync-google-tasks-btn"
                onClick={promptSyncGoogleTasks}
                disabled={isSyncing}
                title="Sync Daily Missions to Google Tasks"
                className="px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-95 shadow-sm disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? 'Syncing...' : lastSyncTime ? `Synced ${lastSyncTime}` : 'Sync with Tasks'}
              </button>

              {/* User badge */}
              <div
                title={`Connected as ${currentUser.email || currentUser.displayName}`}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-neutral-900 border border-neutral-800 text-xs text-neutral-300"
              >
                <div className="w-5 h-5 rounded-full bg-[#00875a] flex items-center justify-center text-[10px] text-white font-bold overflow-hidden">
                  {currentUser.photoURL ? (
                    <img src={currentUser.photoURL} alt="Avatar" className="w-full h-full object-cover" />
                  ) : (
                    currentUser.displayName?.charAt(0) || 'G'
                  )}
                </div>
                <span className="hidden sm:inline font-medium truncate max-w-[100px]">
                  {currentUser.displayName || currentUser.email?.split('@')[0]}
                </span>
                <button
                  onClick={handleLogout}
                  title="Disconnect Google Tasks"
                  className="text-neutral-500 hover:text-red-400 ml-1"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {/* Official Google Sign-In Material Button */}
              <button
                id="google-tasks-signin-btn"
                onClick={handleGoogleSignIn}
                disabled={isSigningIn}
                className="gsi-material-button shadow-md"
              >
                <div className="gsi-material-button-state"></div>
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      ></path>
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      ></path>
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      ></path>
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      ></path>
                      <path fill="none" d="M0 0h48v48H0z"></path>
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isSigningIn ? 'Connecting...' : 'Sync with Google Tasks'}
                  </span>
                  <span style={{ display: 'none' }}>Sign in with Google</span>
                </div>
              </button>
            </div>
          )}

          {/* Add Custom Mission button */}
          <button
            id="create-mission-btn"
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold flex items-center gap-1.5 transition-all shadow-md active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Mission
          </button>
        </div>
      </div>

      {/* Progress Summary Ribbon */}
      <div className="relative z-10 py-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-neutral-900/90 border border-neutral-800/80 rounded-2xl p-3">
          <div className="text-[11px] text-neutral-400 font-medium">Daily Goals Completed</div>
          <div className="text-xl font-black text-white font-mono mt-0.5 flex items-center gap-1.5">
            <span className="text-emerald-400">{completedCount}</span> / {missions.length}
            <span className="text-xs text-neutral-500 font-normal">({overallPercentage}%)</span>
          </div>
          <div className="w-full bg-neutral-800 h-1.5 rounded-full mt-2 overflow-hidden">
            <div
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${overallPercentage}%` }}
            />
          </div>
        </div>

        <div className="bg-neutral-900/90 border border-neutral-800/80 rounded-2xl p-3">
          <div className="text-[11px] text-neutral-400 font-medium">Available Cash Bounty</div>
          <div className="text-xl font-black text-emerald-400 font-mono mt-0.5">
            +$
            {missions
              .filter(m => !m.claimed)
              .reduce((acc, m) => acc + m.cashReward, 0)
              .toFixed(2)}{' '}
            <span className="text-xs text-neutral-400 font-normal">USD</span>
          </div>
          <div className="text-[10px] text-neutral-500 mt-1 flex items-center gap-1">
            <Coins className="w-3 h-3 text-amber-400" />
            {missions.filter(m => !m.claimed).reduce((acc, m) => acc + m.coinsReward, 0)} Coins
          </div>
        </div>

        <div className="bg-neutral-900/90 border border-neutral-800/80 rounded-2xl p-3">
          <div className="text-[11px] text-neutral-400 font-medium">Google Tasks Status</div>
          <div className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
            {accessToken ? (
              <>
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">Live Connected</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 text-amber-400" />
                <span className="text-neutral-400">Local Only (Sign In)</span>
              </>
            )}
          </div>
          <div className="text-[10px] text-neutral-500 mt-1 truncate">
            {accessToken
              ? taskLists.find(l => l.id === selectedListId)?.title || 'SonePlays Gaming Missions'
              : 'Sign in to sync with Google Tasks'}
          </div>
        </div>

        <div className="bg-neutral-900/90 border border-neutral-800/80 rounded-2xl p-3">
          <div className="text-[11px] text-neutral-400 font-medium">Rewards Claimed</div>
          <div className="text-xl font-black text-amber-400 font-mono mt-0.5">
            {claimedCount} / {missions.length}
          </div>
          <div className="text-[10px] text-neutral-500 mt-1">
            {claimedCount === missions.length ? 'All claimed today!' : `${missions.length - claimedCount} left to claim`}
          </div>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="relative z-10 flex items-center gap-2 overflow-x-auto pb-3 pt-1 scrollbar-none">
        {(
          [
            { id: 'all', label: 'All Missions', icon: Target },
            { id: 'gameplay', label: 'Gaming Goals', icon: Zap },
            { id: 'play_to_earn', label: 'Play-to-Earn Milestones', icon: DollarSign },
            { id: 'level', label: 'Gamer XP & Level', icon: Trophy },
            { id: 'custom', label: 'Custom Tasks', icon: Plus },
          ] as const
        ).map(tab => {
          const Icon = tab.icon;
          const isActive = filterCategory === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setFilterCategory(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-all ${
                isActive
                  ? 'bg-white text-neutral-950 shadow-md'
                  : 'bg-neutral-900/80 hover:bg-neutral-800 text-neutral-300 border border-neutral-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Missions List */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4 mt-3">
        {filteredMissions.map(mission => {
          const pct = Math.min(100, Math.round((mission.currentValue / mission.targetValue) * 100));
          const isComplete = mission.completed;
          const isClaimed = mission.claimed;
          const linkedGame = mission.gameId ? allGames.find(g => g.id === mission.gameId) : null;

          return (
            <div
              key={mission.id}
              className={`rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between ${
                isClaimed
                  ? 'bg-[#151515] border-neutral-800/60 opacity-80'
                  : isComplete
                  ? 'bg-gradient-to-br from-[#12281d] to-[#181818] border-emerald-500/40 shadow-lg shadow-emerald-950/20'
                  : 'bg-[#1e1e1e] border-neutral-800 hover:border-neutral-700'
              }`}
            >
              <div>
                {/* Top Tags & Rewards Header */}
                <div className="flex items-start justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${
                        mission.category === 'play_to_earn'
                          ? 'bg-emerald-950/80 text-emerald-300 border-emerald-800/80'
                          : mission.category === 'gameplay'
                          ? 'bg-amber-950/80 text-amber-300 border-amber-800/80'
                          : mission.category === 'level'
                          ? 'bg-purple-950/80 text-purple-300 border-purple-800/80'
                          : 'bg-blue-950/80 text-blue-300 border-blue-800/80'
                      }`}
                    >
                      {mission.category.replace('_', ' ')}
                    </span>

                    {mission.taskId && (
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-900/30 text-blue-300 border border-blue-700/50 flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" /> Synced to Google Tasks
                      </span>
                    )}
                  </div>

                  {/* Bounty Rewards Badge */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-mono font-black text-xs">
                      +${mission.cashReward.toFixed(2)}
                    </span>
                    <span className="px-2 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-mono font-bold text-xs">
                      +{mission.coinsReward} C
                    </span>
                  </div>
                </div>

                {/* Title & Description */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-white font-display leading-snug">
                      {mission.title}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-1 leading-relaxed">
                      {mission.description}
                    </p>
                  </div>
                  {mission.isCustom && (
                    <button
                      onClick={() => promptDeleteMission(mission)}
                      title="Delete custom mission"
                      className="text-neutral-500 hover:text-red-400 p-1 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Progress Bar & Numerical Metrics */}
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span className="text-neutral-400 flex items-center gap-1.5">
                      <TrendingUp className="w-3.5 h-3.5 text-neutral-500" />
                      Progress: <strong className="text-white">{mission.currentValue}</strong> / {mission.targetValue} {mission.unit}
                    </span>
                    <span
                      className={`font-black ${
                        isComplete ? 'text-emerald-400' : pct > 50 ? 'text-amber-400' : 'text-neutral-400'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>

                  {/* Visual Progress Track */}
                  <div className="w-full bg-neutral-900 h-2.5 rounded-full overflow-hidden border border-neutral-800">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${
                        isComplete
                          ? 'bg-gradient-to-r from-[#00875a] to-[#34a853]'
                          : pct > 40
                          ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                          : 'bg-gradient-to-r from-blue-600 to-cyan-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="mt-4 pt-3 border-t border-neutral-800/60 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono text-neutral-400">
                  <Clock className="w-3 h-3 text-neutral-500" />
                  <span>{mission.dueString || 'Daily'}</span>
                  <span>•</span>
                  <span>+{mission.xpReward} XP</span>
                </div>

                <div className="flex items-center gap-2">
                  {/* Play Game Button if tied to game */}
                  {linkedGame && !isComplete && (
                    <button
                      onClick={() => launchGame(linkedGame)}
                      className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold flex items-center gap-1 transition-all active:scale-95"
                    >
                      <Play className="w-3 h-3 fill-current text-emerald-400" />
                      Play
                    </button>
                  )}

                  {/* Claim Button */}
                  {isClaimed ? (
                    <div className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Claimed
                    </div>
                  ) : isComplete ? (
                    <button
                      onClick={() => promptClaimMission(mission)}
                      className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-neutral-950 text-xs font-black shadow-md flex items-center gap-1.5 transition-all active:scale-95 animate-pulse"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Claim Bounty
                    </button>
                  ) : (
                    <button
                      onClick={() => promptClaimMission(mission)}
                      className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-400 text-xs font-semibold flex items-center gap-1 transition-all"
                    >
                      In Progress
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredMissions.length === 0 && (
        <div className="text-center py-10 bg-neutral-900/40 rounded-2xl border border-dashed border-neutral-800 my-4">
          <ListTodo className="w-10 h-10 text-neutral-600 mx-auto mb-2" />
          <p className="text-sm font-bold text-neutral-300">No missions found in this category</p>
          <p className="text-xs text-neutral-500 mt-1">
            Tap "Add Mission" above to define a new gaming goal or play-to-earn milestone.
          </p>
        </div>
      )}

      {/* User Confirmation Dialog for Workspace API Mutating Operations (MANDATORY RULE) */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1c1c1c] border border-neutral-700 rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3 mb-4">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  confirmModal.isDestructive
                    ? 'bg-red-500/20 border border-red-500/40 text-red-400'
                    : 'bg-[#00875a]/20 border border-[#00875a]/40 text-[#34a853]'
                }`}
              >
                {confirmModal.isDestructive ? (
                  <Trash2 className="w-5 h-5" />
                ) : (
                  <CheckCircle2 className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white font-display">
                  {confirmModal.title}
                </h3>
                <span className="text-xs text-neutral-400 font-mono">
                  Google Workspace Confirmation
                </span>
              </div>
            </div>

            <p className="text-sm text-neutral-300 leading-relaxed mb-6">
              {confirmModal.description}
            </p>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                className="px-4 py-2.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setConfirmModal(prev => ({ ...prev, isOpen: false }));
                  await action();
                }}
                className={`px-5 py-2.5 rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 ${
                  confirmModal.isDestructive
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : 'bg-[#00875a] hover:bg-[#00734c] text-white'
                }`}
              >
                {confirmModal.confirmButtonText}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Custom Mission Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1c1c1c] border border-neutral-700 rounded-3xl max-w-lg w-full p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-800 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#00875a]/20 border border-[#00875a]/40 text-[#34a853] flex items-center justify-center">
                  <Plus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white font-display">
                    Create Daily Mission
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Will sync to your Google Tasks account
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-neutral-400 hover:text-white p-1 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateMission} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1">
                  Mission Title *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Score 25 in Helix Spiral Drop"
                  value={newMissionTitle}
                  onChange={e => setNewMissionTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-sm text-white focus:outline-none focus:border-[#00875a]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-300 mb-1">
                  Description / Objective
                </label>
                <input
                  type="text"
                  placeholder="e.g., Complete 3 consecutive perfect drops without touching red sectors."
                  value={newMissionDesc}
                  onChange={e => setNewMissionDesc(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-neutral-900 border border-neutral-700 rounded-xl text-sm text-white focus:outline-none focus:border-[#00875a]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Category
                  </label>
                  <select
                    value={newMissionCategory}
                    onChange={e => setNewMissionCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#00875a]"
                  >
                    <option value="gameplay">Gaming Goal</option>
                    <option value="play_to_earn">Play-to-Earn Milestone</option>
                    <option value="custom">Custom Task</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Related Game
                  </label>
                  <select
                    value={selectedGameId}
                    onChange={e => setSelectedGameId(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-white focus:outline-none focus:border-[#00875a]"
                  >
                    {allGames
                      .filter(g => g.isCustom || !g.id.startsWith('sone-exp-') || g.id === selectedGameId)
                      .map(g => (
                        <option key={g.id} value={g.id}>
                          {g.title}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Target Goal Value
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    required
                    value={newMissionTarget}
                    onChange={e => setNewMissionTarget(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1">
                    Unit of Measurement
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Points, Games, USD"
                    value={newMissionUnit}
                    onChange={e => setNewMissionUnit(e.target.value)}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-xl text-xs text-white font-mono"
                  />
                </div>
              </div>

              {/* Reward Bounties */}
              <div className="p-3 bg-neutral-900/80 border border-neutral-800 rounded-2xl">
                <div className="text-xs font-bold text-neutral-300 mb-2">Bounty Rewards</div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-neutral-400 mb-0.5">Cash Bounty ($)</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.05"
                      max="5.00"
                      value={newMissionCash}
                      onChange={e => setNewMissionCash(e.target.value)}
                      className="w-full px-2 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-xs text-emerald-400 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-neutral-400 mb-0.5">Coins Bounty</label>
                    <input
                      type="number"
                      step="25"
                      min="10"
                      value={newMissionCoins}
                      onChange={e => setNewMissionCoins(e.target.value)}
                      className="w-full px-2 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-xs text-amber-300 font-mono font-bold"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-neutral-400 mb-0.5">Gamer XP</label>
                    <input
                      type="number"
                      step="50"
                      min="50"
                      value={newMissionXP}
                      onChange={e => setNewMissionXP(e.target.value)}
                      className="w-full px-2 py-1.5 bg-neutral-950 border border-neutral-700 rounded-lg text-xs text-purple-300 font-mono font-bold"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-neutral-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold shadow-md transition-all active:scale-95"
                >
                  Create Mission
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
