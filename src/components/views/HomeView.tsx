import React, { useState, useMemo, useEffect } from 'react';
import { Play, Trophy, Sparkles, Star, Flame, ChevronRight, Zap, Info, Clock, CheckCircle2, Banknote, Coins, ArrowUpRight, Wand2, Plus, MessageSquare, ChevronDown, Handshake, ExternalLink, Globe } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GameItem } from '../../types';
import { DailyMissionWidget } from '../DailyMissionWidget';
import { GameArtworkIcon } from '../games/GameSprites';
import { openCollabModal, SAYGAMES_COLLAB_URL } from '../modals/CollabModal';

export const HomeView: React.FC = () => {
  const {
    allGames,
    launchGame,
    viewGameDetails,
    stats,
    profile,
    wallet,
    searchQuery,
    getXPProgress,
    addXP,
    addCashReward,
    setActiveTab,
    openCreateGameModal,
    getCommentsForGame,
    isFollowingPlayer,
    toggleFollowPlayer,
  } = useGame();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [dailyQuestClaimed, setDailyQuestClaimed] = useState(false);
  const [visibleCount, setVisibleCount] = useState<number>(24);

  useEffect(() => {
    setVisibleCount(24);
  }, [selectedCategory, searchQuery]);

  const { currentLevelXP, nextLevelXPRequired, percentage } = getXPProgress();

  // Filter games based on category and search query
  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allGames.filter(game => {
      const isCustomGame = Boolean(game.isCustom || game.customConfig || game.id.startsWith('custom-'));
      const matchesCategory =
        selectedCategory === 'All' ||
        (selectedCategory === 'Creator Games' ? isCustomGame : game.category === selectedCategory);
      const matchesSearch =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q) ||
        game.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [allGames, selectedCategory, searchQuery]);

  const visibleGames = useMemo(
    () => filteredGames.slice(0, visibleCount),
    [filteredGames, visibleCount]
  );

  const featuredGame = allGames[0]; // First game

  // Recently played games (games with timesPlayed > 0)
  const recentlyPlayed = useMemo(
    () => allGames.filter(g => stats[g.id] && stats[g.id].timesPlayed > 0),
    [allGames, stats]
  );

  const categories = ['All', 'Creator Games', 'Fashion & Casual', 'Casual', 'Arcade', 'Puzzle', 'Action', 'Racing', 'Strategy', 'Retro', 'Sports'];

  const claimDailyQuest = () => {
    if (dailyQuestClaimed) return;
    setDailyQuestClaimed(true);
    addXP(750, 'Daily Quest Completed');
    addCashReward(0.50, 250, 'Daily Challenge Bounty: Sone Snake', 'daily_quest');
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Featured Instant Hero Banner (Google Play Games Banner) */}
      {!searchQuery && (
        <div className="relative rounded-3xl overflow-hidden border border-neutral-800 shadow-2xl bg-neutral-900">
          <div
            className="relative p-6 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #0b3d2e 0%, #00875a 60%, #10a37f 100%)',
            }}
          >
            {/* Ambient pattern */}
            <div className="absolute -right-10 -bottom-10 w-80 h-80 rounded-full bg-white/10 blur-3xl pointer-events-none" />

            <div className="relative z-10 max-w-xl">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full bg-black/40 text-emerald-300 text-xs font-bold uppercase tracking-wider backdrop-blur-sm border border-white/10 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  Featured Instant Play
                </span>
                <span className="text-white/80 text-xs font-semibold flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" /> 4.9 Rating
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white font-display tracking-tight leading-none mb-3">
                {featuredGame.title}
              </h1>
              <p className="text-emerald-100 text-sm sm:text-base leading-relaxed mb-6 max-w-lg">
                The beloved classic with instant responsive gameplay. Devour apples, chase glowing supernova stars, unlock Google Play style achievements, and level up your Gamer profile!
              </p>

              <div className="flex items-center gap-3 flex-wrap">
                <button
                  id="hero-play-instant-btn"
                  onClick={() => launchGame(featuredGame)}
                  className="px-7 py-3.5 bg-white hover:bg-neutral-100 active:scale-95 text-[#00875a] font-extrabold rounded-2xl shadow-xl flex items-center gap-2 text-sm tracking-wide transition-all"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Instant Play
                </button>
                <button
                  id="hero-view-details-btn"
                  onClick={() => viewGameDetails(featuredGame)}
                  className="px-5 py-3.5 bg-black/30 hover:bg-black/50 text-white rounded-2xl font-bold text-sm backdrop-blur-sm border border-white/15 transition-all flex items-center gap-2"
                >
                  <Info className="w-4 h-4" />
                  Game Details
                </button>
              </div>
            </div>

            {/* Visual game card preview */}
            <div className="relative z-10 hidden md:flex flex-col items-center">
              <div className="w-48 h-48 rounded-3xl bg-black/40 border border-white/20 p-4 shadow-2xl flex flex-col items-center justify-center text-center backdrop-blur-md">
                <div className="mb-2 animate-bounce">
                  <GameArtworkIcon gameId={featuredGame.id} className="w-16 h-16" />
                </div>
                <div className="text-sm font-bold text-white">Google Play Classic</div>
                <div className="text-xs text-emerald-200 mt-1">Ready to play instantly</div>
                <div className="mt-3 px-3 py-1 rounded-full bg-emerald-500/30 text-emerald-200 text-[11px] font-mono font-bold">
                  +1500 XP Available
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Gamer Level Progression Card */}
      <div className="bg-[#181818] border border-neutral-800/80 rounded-2xl p-5 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#00875a]/20 border border-[#00875a]/40 text-[#34a853] flex items-center justify-center font-mono font-bold text-sm">
              Lv.{profile.level}
            </div>
            <div>
              <h3 className="text-sm font-bold text-white font-display">Gamer Level Progress</h3>
              <p className="text-xs text-neutral-400">Play games, complete daily missions, and level up your Google Gamer Tag</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-[#34a853] px-3 py-1 bg-emerald-950/60 rounded-xl border border-emerald-800/60">
            {profile.xp.toLocaleString()} XP
          </span>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs text-neutral-400 mb-1.5 font-mono">
            <span>Level Progress</span>
            <span>{currentLevelXP} / {nextLevelXPRequired} XP ({percentage}%)</span>
          </div>
          <div className="w-full bg-neutral-800 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#00875a] to-[#34a853] h-full rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      </div>

      {/* Daily Mission Widget synced with Google Tasks */}
      <DailyMissionWidget />

      {/* Play-To-Earn Live Wallet Bar */}
      <div className="bg-gradient-to-r from-[#0d261c] via-[#133226] to-[#0e2118] border border-emerald-500/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-400 shrink-0">
            <Banknote className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Your Real Gaming Earnings</span>
              <span className="text-[10px] bg-emerald-950 text-emerald-300 px-2 py-0.2 rounded border border-emerald-800/60 font-bold">
                Play-to-Earn Active
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-2xl font-black text-white font-mono">${wallet.cashBalance.toFixed(2)} USD</span>
              <span className="text-xs text-amber-300 font-mono flex items-center gap-1">
                <Coins className="w-3 h-3 text-amber-400" />
                {wallet.coinsBalance.toLocaleString()} Coins
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setActiveTab('rewards')}
            className="flex-1 sm:flex-initial py-2.5 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs shadow-md flex items-center justify-center gap-1.5 transition-all"
          >
            <Banknote className="w-3.5 h-3.5" />
            Cash Out / Rewards
          </button>
          <button
            onClick={() => setActiveTab('arcade')}
            className="flex-1 sm:flex-initial py-2.5 px-4 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-bold text-xs border border-neutral-700 flex items-center justify-center gap-1.5 transition-all"
          >
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Earn in Games
          </button>
        </div>
      </div>

      {/* Continue Playing Shelf (if any played) */}
      {recentlyPlayed.length > 0 && !searchQuery && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white font-display flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" /> Continue Playing
            </h2>
            <span className="text-xs text-neutral-400 font-medium">Instant Resumes</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recentlyPlayed.map(game => {
              const gameStat = stats[game.id];
              return (
                <div
                  key={game.id}
                  className="bg-[#181818] hover:bg-[#202020] border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 transition-all shadow-sm flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center shadow-md shrink-0 p-2"
                      style={{ background: game.themeColor }}
                    >
                      <GameArtworkIcon
                        gameId={game.id}
                        engine={game.customConfig?.engine}
                        customToken={
                          game.customConfig?.catcherConfig?.playerEmoji ||
                          game.customConfig?.flappyConfig?.characterEmoji ||
                          game.customConfig?.whackConfig?.targetEmoji
                        }
                        className="w-8 h-8"
                      />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white group-hover:text-emerald-300 transition-colors leading-tight">
                        {game.title}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-neutral-400 mt-1">
                        <span>Best: <strong className="text-amber-400">{gameStat.highScore}</strong></span>
                        <span>•</span>
                        <span>Played {gameStat.timesPlayed}x</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => launchGame(game)}
                    className="w-10 h-10 rounded-full bg-[#00875a] hover:bg-[#00734c] active:scale-95 text-white flex items-center justify-center shadow-md transition-transform"
                    title="Launch"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Game Creator Studio Feature Card */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-neutral-900 via-[#181d24] to-[#12241e] border border-neutral-800 p-6 sm:p-8 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/80 border border-purple-500/30 text-purple-300 text-xs font-bold font-mono">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>AI ARCADE GAME CREATOR</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-white">
              Chat with AI to Create Your Game
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300">
              Converse with our Gemini AI Game Architect in natural language. Brainstorm concepts, tune mechanics and hazards, and playtest your custom game in real time!
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openCreateGameModal('ai')}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-[#00875a] hover:opacity-95 text-white font-bold text-xs shadow-lg shadow-purple-950/40 transition-all active:scale-95 flex items-center gap-2"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Chat with AI</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('creator')}
              className="px-4 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs transition-colors"
            >
              Studio Hub
            </button>
          </div>
        </div>
      </section>

      {/* SayGames Partner Collab Showcase */}
      <section className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#0e2219] via-[#151e26] to-[#111927] border border-emerald-500/30 p-5 sm:p-6 shadow-xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-500/30 text-cyan-300 text-xs font-bold font-mono">
              <Handshake className="w-3.5 h-3.5 text-cyan-400" />
              <span>OFFICIAL PARTNER COLLABORATION</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-white">
              Sone Plays™ × SayGames (<span className="text-emerald-400 font-mono">say0gamesio.base44.app</span>)
            </h3>
            <p className="text-xs sm:text-sm text-neutral-300">
              Jump between Sone Plays™ 3D games and SayGames' curated browser arcade. Connect the partner hub to claim a +$0.50 &amp; +500 XP welcome bounty.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              id="home-open-collab-btn"
              type="button"
              onClick={() => openCollabModal('overview')}
              className="px-4 py-3 rounded-2xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs shadow-lg transition-all active:scale-95 flex items-center gap-2"
            >
              <Globe className="w-4 h-4" />
              <span>Open Collab Hub</span>
            </button>
            <a
              href={SAYGAMES_COLLAB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-100 font-bold text-xs border border-neutral-700 transition-colors flex items-center gap-1.5"
            >
              <span>Visit SayGames</span>
              <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
            </a>
          </div>
        </div>
      </section>

      {/* Instant Games Library */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-white font-display">Instant 3D Arcade Games</h2>
              <span className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40">
                {filteredGames.length.toLocaleString()} Games
              </span>
            </div>
            <p className="text-xs text-neutral-400">
              Showing {visibleGames.length.toLocaleString()} of {filteredGames.length.toLocaleString()} zero-install 3D games • Play directly in Sone Plays™
            </p>
          </div>

          {/* Genre Category Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap border ${
                  selectedCategory === cat
                    ? 'bg-[#00875a] text-white border-[#00875a] shadow-sm'
                    : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white hover:bg-neutral-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Games Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleGames.map(game => {
            const gameStat = stats[game.id] || { highScore: 0, timesPlayed: 0 };
            const commentsCount = getCommentsForGame(game.id).length;
            const creatorTag = game.customConfig?.creatorTag;
            const isOtherCreator =
              Boolean(creatorTag && creatorTag.toLowerCase() !== profile.gamerTag.toLowerCase());
            const followingCreator = creatorTag ? isFollowingPlayer(creatorTag) : false;

            return (
              <div
                key={game.id}
                className="bg-[#181818] border border-neutral-800 hover:border-neutral-700 rounded-3xl overflow-hidden shadow-lg transition-all flex flex-col group"
              >
                {/* Game Banner Header */}
                <div
                  className="h-32 p-4 flex flex-col justify-between relative overflow-hidden"
                  style={{ background: game.bannerBg }}
                >
                  <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/40 text-white border border-white/10 backdrop-blur-sm">
                        {game.category}
                      </span>
                      {game.rewardRate && (
                        <span className="text-[10px] font-bold text-emerald-200 bg-black/50 border border-emerald-400/40 px-2 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1">
                          <Banknote className="w-3 h-3 text-emerald-400" />
                          <span>{game.rewardRate}</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-xs text-amber-300 font-bold backdrop-blur-sm">
                      <Star className="w-3 h-3 fill-current" /> {game.rating}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 relative z-10">
                    <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-center shadow-md backdrop-blur-sm p-2">
                      <GameArtworkIcon
                        gameId={game.id}
                        engine={game.customConfig?.engine}
                        customToken={
                          game.customConfig?.catcherConfig?.playerEmoji ||
                          game.customConfig?.flappyConfig?.characterEmoji ||
                          game.customConfig?.whackConfig?.targetEmoji
                        }
                        className="w-8 h-8"
                      />
                    </div>
                    <div>
                      <h3 className="text-lg font-black text-white font-display leading-tight">{game.title}</h3>
                      <p className="text-xs text-white/80">{game.subtitle}</p>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <p className="text-xs text-neutral-400 line-clamp-2 leading-relaxed">
                      {game.description}
                    </p>
                    {creatorTag && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                        <span className="truncate">
                          Creator: <strong className="text-neutral-200">{creatorTag}</strong>
                        </span>
                        {isOtherCreator && (
                          <button
                            type="button"
                            onClick={() => toggleFollowPlayer(creatorTag)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors ${
                              followingCreator
                                ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                                : 'bg-neutral-800 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                            }`}
                          >
                            {followingCreator ? 'Following' : 'Follow'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between text-xs text-neutral-400 pt-2 border-t border-neutral-800/80">
                    <div>
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">Personal Best</span>
                      <strong className="text-amber-400 font-mono text-sm">{gameStat.highScore}</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-neutral-500 block">Total Plays</span>
                      <span className="font-mono text-white text-xs">{game.playsCount.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      id={`play-game-${game.id}`}
                      onClick={() => launchGame(game)}
                      className="flex-1 py-2.5 bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5 transition-transform active:scale-95"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Play Now
                    </button>
                    <button
                      id={`comments-game-${game.id}`}
                      onClick={() => viewGameDetails(game, 'comments')}
                      className="px-3 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-xl text-xs font-bold border border-neutral-700/80 transition-colors flex items-center gap-1"
                      title="Read & Post Comments"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#34a853]" />
                      <span>{commentsCount}</span>
                    </button>
                    <button
                      id={`details-game-${game.id}`}
                      onClick={() => viewGameDetails(game)}
                      className="px-3 py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-xl text-xs font-semibold border border-neutral-700/80 transition-colors"
                      title="View Details & Achievements"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {visibleGames.length < filteredGames.length && (
          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => setVisibleCount(prev => Math.min(filteredGames.length, prev + 24))}
              className="px-6 py-3 rounded-2xl bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-all active:scale-95"
            >
              <ChevronDown className="w-4 h-4" />
              <span>
                Load 24 More Games ({(filteredGames.length - visibleGames.length).toLocaleString()} remaining)
              </span>
            </button>
            {filteredGames.length - visibleGames.length > 72 && (
              <button
                type="button"
                onClick={() => setVisibleCount(prev => Math.min(filteredGames.length, prev + 96))}
                className="px-4 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold border border-neutral-700 transition-colors"
              >
                +96 More
              </button>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
