import React, { useState, useMemo, useEffect } from 'react';
import {
  Play,
  Info,
  Star,
  Trophy,
  Gamepad2,
  Banknote,
  Wand2,
  Plus,
  MessageSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Shuffle,
  Sparkles,
  Hash,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GameArtworkIcon } from '../games/GameSprites';
import { GameCategory, GameItem } from '../../types';
import {
  EXTRA_PROCEDURAL_GAMES,
  EXTRA_PROCEDURAL_LABEL,
  formatBigCount,
  getProceduralCategoryCount,
  getProceduralGamesSlice,
  getRandomProceduralIndex,
  parseProceduralGameNumber,
  searchProceduralGames,
} from '../../data/catalogExpansion';

const UNIVERSE_PAGE_SIZE = 24;

export const ArcadeView: React.FC = () => {
  const {
    allGames,
    launchGame,
    viewGameDetails,
    achievements,
    profile,
    searchQuery,
    setActiveTab,
    openCreateGameModal,
    getCommentsForGame,
    isFollowingPlayer,
    toggleFollowPlayer,
  } = useGame();
  const [category, setCategory] = useState('All');
  const [visibleCount, setVisibleCount] = useState(24);
  const [browseMode, setBrowseMode] = useState<'curated' | 'universe'>('curated');
  const [universeStartIndex, setUniverseStartIndex] = useState<bigint>(1n);
  const [jumpInput, setJumpInput] = useState('');
  const [jumpError, setJumpError] = useState<string | null>(null);

  useEffect(() => {
    setVisibleCount(24);
  }, [category, searchQuery]);

  useEffect(() => {
    setUniverseStartIndex(1n);
    setJumpError(null);
  }, [category]);

  const categories = ['All', 'Creator Games', 'Fashion & Casual', 'Casual', 'Arcade', 'Puzzle', 'Action', 'Racing', 'Strategy', 'Retro', 'Sports'];

  const isCreatorCategory = category === 'Creator Games';
  const proceduralScope: GameCategory | 'All' =
    category === 'All' || isCreatorCategory ? 'All' : (category as GameCategory);
  const proceduralMax = useMemo(
    () => (isCreatorCategory ? 0n : getProceduralCategoryCount(proceduralScope)),
    [isCreatorCategory, proceduralScope]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allGames.filter(game => {
      const isCustomGame = Boolean(game.isCustom || game.customConfig || game.id.startsWith('custom-'));
      const matchesCat =
        category === 'All' ||
        (category === 'Creator Games' ? isCustomGame : game.category === category);
      const matchesSearch =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [allGames, category, searchQuery]);

  const curatedCategoryCount = useMemo(() => {
    return allGames.filter(game => {
      const isCustomGame = Boolean(game.isCustom || game.customConfig || game.id.startsWith('custom-'));
      return category === 'All' || (isCreatorCategory ? isCustomGame : game.category === category);
    }).length;
  }, [allGames, category, isCreatorCategory]);

  const combinedTotalCount = BigInt(curatedCategoryCount) + proceduralMax;

  const visibleGames = useMemo(() => filtered.slice(0, visibleCount), [filtered, visibleCount]);

  const numericSearchTarget = useMemo(
    () => parseProceduralGameNumber(searchQuery),
    [searchQuery]
  );

  const universeGames = useMemo(() => {
    if (isCreatorCategory || proceduralMax <= 0n) return [];
    const trimmed = searchQuery.trim();
    if (trimmed) {
      return searchProceduralGames(trimmed, UNIVERSE_PAGE_SIZE, proceduralScope);
    }
    return getProceduralGamesSlice(universeStartIndex, UNIVERSE_PAGE_SIZE, proceduralScope);
  }, [isCreatorCategory, proceduralMax, searchQuery, proceduralScope, universeStartIndex]);

  const numericMatchGames = useMemo(() => {
    if (browseMode !== 'curated' || isCreatorCategory || numericSearchTarget === null) return [];
    const target = numericSearchTarget > proceduralMax ? proceduralMax : numericSearchTarget;
    return getProceduralGamesSlice(target, 3, proceduralScope);
  }, [browseMode, isCreatorCategory, numericSearchTarget, proceduralMax, proceduralScope]);

  const pageEndIndex = useMemo(() => {
    if (proceduralMax <= 0n || universeGames.length === 0) return universeStartIndex;
    const end = universeStartIndex + BigInt(universeGames.length) - 1n;
    return end > proceduralMax ? proceduralMax : end;
  }, [proceduralMax, universeGames.length, universeStartIndex]);

  const canGoPrev = universeStartIndex > 1n && !searchQuery.trim();
  const canGoNext = pageEndIndex < proceduralMax && !searchQuery.trim();

  const handleOpenUniverse = (startAt: bigint = 1n) => {
    if (isCreatorCategory) setCategory('All');
    setBrowseMode('universe');
    setUniverseStartIndex(startAt < 1n ? 1n : startAt);
    setJumpError(null);
  };

  const handleJumpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (proceduralMax <= 0n) return;
    const parsed = parseProceduralGameNumber(jumpInput);
    if (parsed === null || parsed > proceduralMax) {
      setJumpError(`Enter a game number between 1 and ${formatBigCount(proceduralMax)}.`);
      return;
    }
    setJumpError(null);
    setUniverseStartIndex(parsed);
  };

  const handleRandomJump = () => {
    if (proceduralMax <= 0n) return;
    setJumpError(null);
    const maxStart = proceduralMax > BigInt(UNIVERSE_PAGE_SIZE - 1)
      ? proceduralMax - BigInt(UNIVERSE_PAGE_SIZE - 1)
      : 1n;
    const next = getRandomProceduralIndex(maxStart);
    setUniverseStartIndex(next);
    setJumpInput(formatBigCount(next));
  };

  const handleJumpToEnd = () => {
    if (proceduralMax <= 0n) return;
    setJumpError(null);
    const endStart = proceduralMax > BigInt(UNIVERSE_PAGE_SIZE - 1)
      ? proceduralMax - BigInt(UNIVERSE_PAGE_SIZE - 1)
      : 1n;
    setUniverseStartIndex(endStart);
  };

  const renderGameCard = (game: GameItem, indexLabel?: string) => {
    const gameAchievements = achievements.filter(a => a.gameId === game.id);
    const unlockedCount = gameAchievements.filter(a => a.unlocked).length;
    const commentsCount = getCommentsForGame(game.id).length;
    const creatorTag = game.customConfig?.creatorTag;
    const isOtherCreator =
      Boolean(creatorTag && creatorTag.toLowerCase() !== profile.gamerTag.toLowerCase());
    const followingCreator = creatorTag ? isFollowingPlayer(creatorTag) : false;

    return (
      <div
        key={game.id}
        className="bg-[#181818] border border-neutral-800 hover:border-neutral-700 rounded-3xl overflow-hidden shadow-lg transition-all flex flex-col"
      >
        {/* Banner */}
        <div
          className="h-36 p-5 flex flex-col justify-between relative overflow-hidden"
          style={{ background: game.bannerBg }}
        >
          <div className="flex items-center justify-between relative z-10 gap-2">
            <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-black/40 text-white border border-white/10 backdrop-blur-sm">
                {game.category}
              </span>
              {indexLabel && (
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950/80 text-cyan-200 border border-cyan-400/40 backdrop-blur-sm">
                  {indexLabel}
                </span>
              )}
              {game.rewardRate && !indexLabel && (
                <span className="text-[10px] font-bold text-emerald-200 bg-black/50 border border-emerald-400/40 px-2 py-0.5 rounded-full backdrop-blur-sm flex items-center gap-1 font-mono">
                  <Banknote className="w-3 h-3 text-emerald-400" />
                  <span>{game.rewardRate}</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 bg-black/40 px-2 py-0.5 rounded-full text-xs text-amber-300 font-bold backdrop-blur-sm shrink-0">
              <Star className="w-3 h-3 fill-current" /> {game.rating}
            </div>
          </div>

          <div className="flex items-center gap-3 relative z-10">
            <div className="w-12 h-12 rounded-2xl bg-black/40 border border-white/20 flex items-center justify-center shadow-md backdrop-blur-sm p-2 shrink-0">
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
            <div className="min-w-0">
              <h3 className="text-lg font-black text-white font-display leading-tight truncate">{game.title}</h3>
              <p className="text-xs text-white/80 truncate">{game.subtitle}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <p className="text-xs text-neutral-400 leading-relaxed">{game.description}</p>
            {indexLabel && game.rewardRate && (
              <div className="text-[11px] font-mono text-emerald-300 flex items-center gap-1.5">
                <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                <span>{game.rewardRate}</span>
              </div>
            )}
            {creatorTag && (
              <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400">
                <span className="truncate">
                  By <strong className="text-neutral-200">{creatorTag}</strong>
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

          {/* Achievements progress in this game */}
          <div className="bg-neutral-900/80 border border-neutral-800/80 rounded-xl p-3">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-neutral-400 flex items-center gap-1">
                <Trophy className="w-3 h-3 text-amber-400" /> Achievements
              </span>
              <span className="font-mono font-bold text-white">
                {unlockedCount} / {gameAchievements.length}
              </span>
            </div>
            <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-amber-400 h-full rounded-full transition-all"
                style={{
                  width: `${(unlockedCount / (gameAchievements.length || 1)) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Footer buttons */}
          <div className="flex items-center gap-2 pt-1">
            <button
              onClick={() => launchGame(game)}
              className="flex-1 py-3 bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-2 transition-transform active:scale-95"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Now
            </button>
            <button
              onClick={() => viewGameDetails(game, 'comments')}
              className="px-3 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-xl text-xs font-bold border border-neutral-700 transition-colors flex items-center gap-1"
              title="View & Post Comments"
            >
              <MessageSquare className="w-4 h-4 text-[#34a853]" />
              <span>{commentsCount}</span>
            </button>
            <button
              onClick={() => viewGameDetails(game)}
              className="px-3.5 py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white rounded-xl text-xs font-semibold border border-neutral-700 transition-colors"
              title="Game Information"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                <Banknote className="w-3 h-3" /> Play-to-Earn Enabled
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> +{EXTRA_PROCEDURAL_LABEL} On-Demand Universe
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white font-display flex items-center gap-2.5 flex-wrap">
              <Gamepad2 className="w-7 h-7 text-[#34a853]" />
              <span>Instant 3D Arcade</span>
              <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40">
                {formatBigCount(combinedTotalCount)} Games
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-neutral-400 mt-0.5">
              {browseMode === 'universe' && !isCreatorCategory ? (
                <>
                  Browsing the <strong className="text-cyan-300">{EXTRA_PROCEDURAL_LABEL}</strong> on-demand catalog ({formatBigCount(proceduralMax)} in {category}) • Every game launches instantly.
                </>
              ) : (
                <>
                  Showing {visibleGames.length.toLocaleString()} of {filtered.length.toLocaleString()} curated mini-games plus {formatBigCount(proceduralMax)} procedural titles.
                </>
              )}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-2 bg-neutral-900/90 border border-neutral-800 p-1 rounded-2xl shrink-0 self-start md:self-auto">
            <button
              type="button"
              onClick={() => setBrowseMode('curated')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                browseMode === 'curated'
                  ? 'bg-[#00875a] text-white shadow-sm'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Gamepad2 className="w-3.5 h-3.5" />
              <span>Curated ({curatedCategoryCount.toLocaleString()})</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenUniverse(universeStartIndex)}
              disabled={isCreatorCategory}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                browseMode === 'universe' && !isCreatorCategory
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : isCreatorCategory
                  ? 'text-neutral-600 cursor-not-allowed'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>{EXTRA_PROCEDURAL_LABEL} Universe</span>
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all border shrink-0 ${
                category === cat
                  ? 'bg-[#00875a] text-white border-[#00875a] shadow-sm'
                  : 'bg-neutral-900 text-neutral-400 border-neutral-800 hover:text-white hover:bg-neutral-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 300T Universe Navigator Banner */}
      {browseMode === 'universe' && !isCreatorCategory ? (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#091821] via-[#101c28] to-[#0f1f1b] border border-cyan-500/30 shadow-lg space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Compass className="w-4 h-4 text-cyan-400" />
                <h2 className="text-sm font-black text-white uppercase tracking-wide">
                  {EXTRA_PROCEDURAL_LABEL} Procedural Universe Explorer
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/40">
                  {formatBigCount(EXTRA_PROCEDURAL_GAMES)} Added
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                {searchQuery.trim() ? (
                  <>Showing {universeGames.length} instant matches for &ldquo;{searchQuery.trim()}&rdquo; across {formatBigCount(proceduralMax)} {category === 'All' ? 'games' : `${category} games`}.</>
                ) : (
                  <>
                    Viewing games <span className="font-mono text-cyan-300">#{formatBigCount(universeStartIndex)}</span> –{' '}
                    <span className="font-mono text-cyan-300">#{formatBigCount(pageEndIndex)}</span> of{' '}
                    <span className="font-mono text-white">{formatBigCount(proceduralMax)}</span>. Generated on demand with zero extra memory.
                  </>
                )}
              </p>
            </div>

            <form onSubmit={handleJumpSubmit} className="flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-neutral-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={jumpInput}
                  onChange={e => {
                    setJumpInput(e.target.value);
                    if (jumpError) setJumpError(null);
                  }}
                  placeholder={`1 to ${formatBigCount(proceduralMax)}`}
                  className="pl-8 pr-3 py-2 w-56 sm:w-64 rounded-xl bg-black/50 border border-neutral-700 focus:border-cyan-500 text-xs font-mono text-white placeholder:text-neutral-500 outline-none"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold transition-colors"
              >
                Go
              </button>
              <button
                type="button"
                onClick={handleRandomJump}
                className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <Shuffle className="w-3.5 h-3.5 text-cyan-400" />
                <span>Random Jump</span>
              </button>
            </form>
          </div>

          {jumpError && (
            <p className="text-xs text-rose-400 font-medium">{jumpError}</p>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-white/10">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setJumpError(null);
                  setUniverseStartIndex(1n);
                }}
                disabled={!canGoPrev}
                className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 text-xs font-bold text-neutral-200 hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Start (#1)
              </button>
              <button
                type="button"
                onClick={() =>
                  setUniverseStartIndex(prev => (prev > BigInt(UNIVERSE_PAGE_SIZE) ? prev - BigInt(UNIVERSE_PAGE_SIZE) : 1n))
                }
                disabled={!canGoPrev}
                className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 text-xs font-bold text-neutral-200 hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev {UNIVERSE_PAGE_SIZE}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() =>
                  setUniverseStartIndex(prev => {
                    const next = prev + BigInt(UNIVERSE_PAGE_SIZE);
                    return next > proceduralMax ? proceduralMax : next;
                  })
                }
                disabled={!canGoNext}
                className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 text-xs font-bold text-neutral-200 hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
              >
                <span>Next {UNIVERSE_PAGE_SIZE}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleJumpToEnd}
                disabled={!canGoNext}
                className="px-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-700 text-xs font-bold text-neutral-200 hover:bg-neutral-800 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                End (#{formatBigCount(proceduralMax)})
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Creator Studio Prompt Banner */
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-neutral-900 via-[#181d24] to-[#12221b] border border-neutral-800 shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#00875a]/20 border border-[#00875a]/40 flex items-center justify-center text-[#34a853] shrink-0">
              <Wand2 className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white">Want to create your own mini-game?</h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-purple-950/80 text-purple-300 border border-purple-500/40">
                  Studio Mode
                </span>
              </div>
              <p className="text-xs text-neutral-400">
                Customize mechanics, sprites, difficulty, and publish to the arcade to earn cash per play!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            {!isCreatorCategory && (
              <button
                type="button"
                onClick={() => handleOpenUniverse(1n)}
                className="px-3.5 py-2 rounded-xl bg-cyan-950/90 hover:bg-cyan-900 text-cyan-200 border border-cyan-500/40 text-xs font-bold transition-colors flex items-center gap-1.5"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Explore {EXTRA_PROCEDURAL_LABEL}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveTab('creator')}
              className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold transition-colors"
            >
              Open Studio
            </button>
            <button
              type="button"
              onClick={() => openCreateGameModal()}
              className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white text-xs font-bold transition-all shadow-md shadow-[#00875a]/20 flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>Create Game</span>
            </button>
          </div>
        </div>
      )}

      {/* Instant numeric search matches from the 300T Universe while browsing Curated */}
      {browseMode === 'curated' && numericMatchGames.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-sm font-bold text-cyan-300 flex items-center gap-2">
              <Hash className="w-4 h-4" />
              <span>Exact Matches in {EXTRA_PROCEDURAL_LABEL} Universe</span>
            </h2>
            <button
              type="button"
              onClick={() => handleOpenUniverse(numericSearchTarget || 1n)}
              className="text-xs font-bold text-cyan-400 hover:text-cyan-300"
            >
              Open full {EXTRA_PROCEDURAL_LABEL} page &rarr;
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {numericMatchGames.map(game =>
              renderGameCard(game, `#${formatBigCount(BigInt(game.id.replace('sone-300t-', '')))}`)
            )}
          </div>
        </div>
      )}

      {/* Grid of games */}
      {browseMode === 'universe' && !isCreatorCategory ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {universeGames.map(game => {
              const idNum = game.id.replace('sone-300t-', '');
              const label = `#${formatBigCount(BigInt(idNum))}`;
              return renderGameCard(game, label);
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                setUniverseStartIndex(prev => (prev > BigInt(UNIVERSE_PAGE_SIZE) ? prev - BigInt(UNIVERSE_PAGE_SIZE) : 1n))
              }
              disabled={!canGoPrev}
              className="px-5 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold border border-neutral-700 flex items-center gap-2"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous {UNIVERSE_PAGE_SIZE}</span>
            </button>
            <button
              type="button"
              onClick={handleRandomJump}
              className="px-5 py-3 rounded-2xl bg-neutral-900 hover:bg-neutral-800 text-cyan-300 text-xs font-bold border border-cyan-500/40 flex items-center gap-2"
            >
              <Shuffle className="w-4 h-4" />
              <span>Jump Anywhere</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setUniverseStartIndex(prev => {
                  const next = prev + BigInt(UNIVERSE_PAGE_SIZE);
                  return next > proceduralMax ? proceduralMax : next;
                })
              }
              disabled={!canGoNext}
              className="px-6 py-3 rounded-2xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-all active:scale-95"
            >
              <span>Next {UNIVERSE_PAGE_SIZE} Games</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleGames.map(game => renderGameCard(game))}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2 flex-wrap">
            {visibleGames.length < filtered.length && (
              <>
                <button
                  type="button"
                  onClick={() => setVisibleCount(prev => Math.min(filtered.length, prev + 24))}
                  className="px-6 py-3 rounded-2xl bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold shadow-lg flex items-center gap-2 transition-all active:scale-95"
                >
                  <ChevronDown className="w-4 h-4" />
                  <span>
                    Load 24 More Games ({(filtered.length - visibleGames.length).toLocaleString()} remaining)
                  </span>
                </button>
                {filtered.length - visibleGames.length > 72 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount(prev => Math.min(filtered.length, prev + 96))}
                    className="px-4 py-3 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold border border-neutral-700 transition-colors"
                  >
                    +96 More
                  </button>
                )}
              </>
            )}
            {!isCreatorCategory && (
              <button
                type="button"
                onClick={() => handleOpenUniverse(1n)}
                className="px-5 py-3 rounded-2xl bg-cyan-950/90 hover:bg-cyan-900 text-cyan-200 text-xs font-bold border border-cyan-500/40 flex items-center gap-2 transition-colors"
              >
                <Compass className="w-4 h-4" />
                <span>Browse {formatBigCount(proceduralMax)} More Games</span>
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
