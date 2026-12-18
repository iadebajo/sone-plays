import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Sparkles,
  Trophy,
  Download,
  Star,
  Play,
  Flame,
  Zap,
  Shield,
  Award,
  Crown,
  Filter,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Gamepad2,
  TrendingUp,
  Clock,
  Sparkle,
  Ticket,
  Handshake,
  Globe
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GAMES_CATALOG } from '../../data/games';
import { GameItem } from '../../types';
import { GameArtworkIcon } from '../games/GameSprites';
import { openCollabModal, SAYGAMES_COLLAB_URL } from '../modals/CollabModal';

export const PlayStoreView: React.FC = () => {
  const { launchGame, viewGameDetails, stats, addToast, wallet } = useGame();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [activeTab, setActiveTab] = useState<'top_charts' | 'categories' | 'instant_summoner' | 'play_pass'>('top_charts');
  const [isGeneratingGame, setIsGeneratingGame] = useState(false);
  const [customSearchName, setCustomSearchName] = useState('');
  const [topVisibleCount, setTopVisibleCount] = useState(24);
  const [catVisibleCount, setCatVisibleCount] = useState(24);

  useEffect(() => {
    setTopVisibleCount(24);
    setCatVisibleCount(24);
  }, [searchQuery, activeCategory, activeTab]);

  // Categories list
  const CATEGORIES = [
    'All',
    'Action',
    'Puzzle',
    'Arcade',
    'Casual',
    'Fashion & Casual',
    'Racing',
    'Strategy',
    'Sports',
    'Retro',
  ];

  // Filter games based on search and category
  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_CATALOG.filter(game => {
      const matchesSearch =
        !q ||
        game.title.toLowerCase().includes(q) ||
        game.subtitle.toLowerCase().includes(q) ||
        game.description.toLowerCase().includes(q) ||
        (game.category && game.category.toLowerCase().includes(q));

      const matchesCat = activeCategory === 'All' || game.category === activeCategory;
      return matchesSearch && matchesCat;
    });
  }, [searchQuery, activeCategory]);

  // Top Charts rank sorting (respecting active search/category filter)
  const topChartGames = useMemo(() => {
    return filteredGames
      .filter(g => g.playStoreDownloads || g.isEditorsChoice || g.playsCount > 10000)
      .sort((a, b) => (a.playStoreRank ?? 999999) - (b.playStoreRank ?? 999999));
  }, [filteredGames]);

  const visibleTopChartGames = useMemo(
    () => topChartGames.slice(0, topVisibleCount),
    [topChartGames, topVisibleCount]
  );

  const visibleCategoryGames = useMemo(
    () => filteredGames.slice(0, catVisibleCount),
    [filteredGames, catVisibleCount]
  );

  // Handle Instant AI Summon of ANY Google Play Game
  const handleSummonPlayStoreGame = async (gameName: string) => {
    if (!gameName.trim()) return;
    setIsGeneratingGame(true);

    try {
      // Check if this game is already in catalog
      const existing = GAMES_CATALOG.find(
        g => g.title.toLowerCase().includes(gameName.toLowerCase()) ||
             g.id.toLowerCase().includes(gameName.toLowerCase().replace(/\s+/g, '-'))
      );

      if (existing) {
        addToast({
          type: 'cash_reward',
          title: `Launching ${existing.title}`,
          subtitle: `Loaded official Google Play instant edition (${existing.playStoreDownloads || '100M+'} downloads)!`,
          cash: 0.10,
          coins: 20,
        });
        launchGame(existing);
        setIsGeneratingGame(false);
        return;
      }

      // Call server AI endpoint to generate custom game on the fly
      const res = await fetch('/api/ai/generate-game', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `Create a Google Play Store arcade web edition of the game "${gameName}". Make it fast, responsive, highly replayable with clear scoring, vivid colors, and smooth controls.`,
          genre: 'Arcade',
          theme: 'Google Play Games',
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const customGameItem: GameItem = {
          id: `custom-play-${Date.now()}`,
          title: data.title || gameName,
          subtitle: `Google Play Edition • ${gameName}`,
          category: 'Arcade',
          description: data.description || `Playable instant web edition of the Google Play hit ${gameName}.`,
          instructions: data.instructions || [
            'Follow on-screen controls and interactive targets.',
            'Survive and accumulate points to earn real money rewards.',
          ],
          iconName: 'Gamepad2',
          themeColor: '#00875a',
          accentColor: '#34a853',
          badge: 'Play Store Instant AI',
          rating: 4.9,
          playsCount: 1,
          bannerBg: 'linear-gradient(135deg, #0b3d2e 0%, #1e5c45 50%, #00875a 100%)',
          featured: true,
          rewardRate: 'Earn up to $0.50 / match',
          isCustom: true,
        };

        addToast({
          type: 'cash_reward',
          title: `Google Play Summon Ready!`,
          subtitle: `Successfully synthesized playable web edition of "${gameName}"!`,
          cash: 0.25,
          coins: 50,
        });

        launchGame(customGameItem);
      } else {
        // Fallback: Create instant playable wrapper
        fallbackSummonGame(gameName);
      }
    } catch (err) {
      fallbackSummonGame(gameName);
    } finally {
      setIsGeneratingGame(false);
      setCustomSearchName('');
    }
  };

  const fallbackSummonGame = (name: string) => {
    const customGameItem: GameItem = {
      id: `instant-${name.toLowerCase().replace(/\s+/g, '-')}`,
      title: name,
      subtitle: 'Google Play Instant Edition',
      category: 'Arcade',
      description: `Fast instant cloud mini-game edition of ${name} with cash reward bounties.`,
      instructions: [
        'Tap and interact to trigger actions and complete objectives.',
        'Earn points and convert your high score into real cash.',
      ],
      iconName: 'Gamepad2',
      themeColor: '#00875a',
      accentColor: '#34a853',
      badge: 'Play Store Cloud',
      rating: 4.9,
      playsCount: 1,
      bannerBg: 'linear-gradient(135deg, #0b3d2e 0%, #1e5c45 50%, #00875a 100%)',
      featured: true,
      rewardRate: 'Earn up to $0.40 / match',
    };

    addToast({
      type: 'cash_reward',
      title: `Google Play Game Summoned`,
      subtitle: `Instant cloud runner created for "${name}".`,
      cash: 0.20,
      coins: 40,
    });

    launchGame(customGameItem);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Google Play Store Top Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#01875f] via-[#0b5345] to-[#121212] p-6 sm:p-8 border border-emerald-500/30 shadow-2xl">
        <div className="relative z-10 max-w-3xl">
          <div className="flex items-center gap-2 mb-3">
            {/* Google Play Tri-color Emblem */}
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/40 border border-white/20 backdrop-blur-md">
              <Play className="w-3.5 h-3.5 text-white fill-current" />
              <span className="text-xs font-black tracking-wide text-white font-display">
                Google Play Games
              </span>
            </div>

            <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 font-bold border border-amber-400/30">
              Instant Cloud Edition
            </span>
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight font-display mb-2">
            Google Play Store Games
          </h1>
          <p className="text-sm sm:text-base text-neutral-200 mb-6 leading-relaxed max-w-2xl">
            Play legendary Google Play Store games directly in your browser with zero install wait. Play Subway Surfers, Candy Crush, Hill Climb, Helix Jump, Angry Birds, and earn real money rewards!
          </p>

          {/* Search & Instant Play Store Summoner */}
          <div className="flex flex-col sm:flex-row gap-2 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search or enter ANY game in Google Play..."
                className="w-full pl-10 pr-4 py-3 bg-black/60 border border-white/20 rounded-2xl text-sm text-white placeholder:text-neutral-400 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20 backdrop-blur-md"
              />
            </div>

            {searchQuery.trim().length > 0 && (
              <button
                onClick={() => handleSummonPlayStoreGame(searchQuery)}
                disabled={isGeneratingGame}
                className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 active:scale-95 disabled:opacity-50 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/30 whitespace-nowrap transition-all"
              >
                <Sparkles className={`w-4 h-4 ${isGeneratingGame ? 'animate-spin' : ''}`} />
                <span>{isGeneratingGame ? 'Summoning...' : 'Play This Game'}</span>
              </button>
            )}
          </div>

          {/* Quick Summon Suggestions */}
          <div className="flex flex-wrap items-center gap-1.5 mt-4 text-xs text-neutral-300">
            <span className="text-[11px] text-neutral-400 font-semibold">Popular on Play Store:</span>
            {[
              'Subway Surfers',
              'Candy Crush',
              'Helix Jump',
              'Hill Climb',
              'Angry Birds',
              'Temple Run',
              'Roblox',
              'Minecraft',
              'Clash of Clans',
              'Brawl Stars',
            ].map(name => (
              <button
                key={name}
                onClick={() => handleSummonPlayStoreGame(name)}
                className="px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-white text-[11px] font-medium transition-all"
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-emerald-500/20 to-transparent pointer-events-none" />
      </div>

      {/* Play Pass Perks Bar */}
      <div className="bg-gradient-to-r from-amber-500/15 via-purple-500/15 to-emerald-500/15 border border-amber-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-400 to-amber-600 flex items-center justify-center text-white shadow-md">
            <Ticket className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-amber-300 uppercase tracking-wider font-display">
                Google Play Pass Advantage
              </span>
              <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.2 rounded-full font-bold">
                Activated
              </span>
            </div>
            <p className="text-xs text-neutral-300">
              All Play Store games unlocked with zero intrusive ads, instant play loading, and 2x Play-to-Earn cash bounties.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-black/40 px-3 py-1.5 rounded-xl border border-neutral-800">
          <span>Earn Wallet:</span>
          <span className="font-bold text-white">${wallet.cashBalance.toFixed(2)}</span>
        </div>
      </div>

      {/* Partner Arcade Collaboration Strip */}
      <div className="bg-gradient-to-r from-cyan-950/30 via-[#171c22] to-[#11241b] border border-cyan-500/30 rounded-2xl p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-300 shrink-0">
            <Handshake className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-black text-cyan-300 uppercase tracking-wider font-display">
                SayGames Partner Collab
              </span>
              <span className="text-[10px] font-mono bg-black/50 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30">
                say0gamesio.base44.app
              </span>
            </div>
            <p className="text-xs text-neutral-300">
              Cross-play partner arcade with curated instant browser titles and a $0.50 launch bounty.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openCollabModal('portal')}
            className="px-3.5 py-2 rounded-xl bg-[#00875a] hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Open Portal</span>
          </button>
          <a
            href={SAYGAMES_COLLAB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3.5 py-2 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold border border-neutral-700 flex items-center gap-1.5 transition-colors"
          >
            <span>Launch Site</span>
            <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
          </a>
        </div>
      </div>

      {/* Tabs Filter Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-neutral-800 pb-4">
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          <button
            onClick={() => setActiveTab('top_charts')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'top_charts'
                ? 'bg-[#00875a] text-white shadow-md'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            <span>Top Charts</span>
          </button>

          <button
            onClick={() => setActiveTab('categories')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'categories'
                ? 'bg-[#00875a] text-white shadow-md'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Categories</span>
          </button>

          <button
            onClick={() => setActiveTab('instant_summoner')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'instant_summoner'
                ? 'bg-[#00875a] text-white shadow-md'
                : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>AI Play Store Summoner</span>
          </button>
        </div>

        {/* Category Filter Pills (if categories tab or for quick filter) */}
        <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0 scrollbar-none">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-all whitespace-nowrap ${
                activeCategory === cat
                  ? 'bg-neutral-100 text-neutral-900'
                  : 'bg-neutral-900/80 text-neutral-400 hover:text-white border border-neutral-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* VIEW CONTENT: Top Charts Grid */}
      {activeTab === 'top_charts' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <span>Top Free & Top Grossing Games</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-400 font-mono">
                {topChartGames.length.toLocaleString()} titles
              </span>
            </h2>
            <span className="text-xs text-neutral-400">
              Showing {visibleTopChartGames.length.toLocaleString()} of {topChartGames.length.toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleTopChartGames.map((game, idx) => {
              const rank = game.playStoreRank || idx + 1;
              const isTopThree = rank <= 3;

              return (
                <div
                  key={game.id}
                  className="bg-[#171717] hover:bg-[#1f1f1f] border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 transition-all duration-200 flex flex-col justify-between group shadow-lg"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Rank Badge */}
                    <div
                      className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                        rank === 1
                          ? 'bg-amber-400 text-neutral-950 shadow-[0_0_10px_gold]'
                          : rank === 2
                          ? 'bg-slate-300 text-neutral-950'
                          : rank === 3
                          ? 'bg-amber-700 text-white'
                          : 'bg-neutral-800 text-neutral-400'
                      }`}
                    >
                      {rank}
                    </div>

                    {/* App Icon */}
                    <div
                      className="w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 shadow-md transition-transform group-hover:scale-105 p-2.5"
                      style={{ background: game.bannerBg }}
                    >
                      <GameArtworkIcon gameId={game.id} className="w-11 h-11" />
                    </div>

                    {/* Game Details */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-sm font-bold text-white truncate group-hover:text-emerald-400 transition-colors">
                          {game.title}
                        </h3>
                      </div>
                      <p className="text-xs text-neutral-400 truncate">{game.subtitle}</p>

                      <div className="flex items-center gap-2 mt-1.5 text-[11px] text-neutral-400">
                        <span className="flex items-center gap-0.5 text-amber-400 font-bold">
                          <Star className="w-3 h-3 fill-current" />
                          {game.rating}
                        </span>
                        <span>•</span>
                        <span className="text-emerald-400 font-medium font-mono">
                          {game.playStoreDownloads || '100M+'}
                        </span>
                        <span>•</span>
                        <span className="text-neutral-500">{game.category}</span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Footer */}
                  <div className="mt-4 pt-3 border-t border-neutral-800/80 flex items-center justify-between gap-2">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-neutral-500 uppercase font-semibold">Cash Bounty</span>
                      <span className="text-xs font-bold text-emerald-400 font-mono">
                        {game.rewardRate?.replace('Earn up to ', '') || '$0.40 / run'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => viewGameDetails(game)}
                        className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-300"
                      >
                        Info
                      </button>
                      <button
                        onClick={() => launchGame(game)}
                        className="px-4 py-1.5 rounded-xl bg-[#00875a] hover:bg-emerald-500 active:scale-95 text-xs font-bold text-white flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Instant Play</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {visibleTopChartGames.length < topChartGames.length && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setTopVisibleCount(prev => Math.min(topChartGames.length, prev + 24))}
                className="px-6 py-2.5 rounded-2xl bg-[#00875a] hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-all active:scale-95"
              >
                <ChevronDown className="w-4 h-4" />
                <span>
                  Load 24 More ({(topChartGames.length - visibleTopChartGames.length).toLocaleString()} remaining)
                </span>
              </button>
              {topChartGames.length - visibleTopChartGames.length > 72 && (
                <button
                  type="button"
                  onClick={() => setTopVisibleCount(prev => Math.min(topChartGames.length, prev + 96))}
                  className="px-4 py-2.5 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold border border-neutral-700 transition-colors"
                >
                  +96 More
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW CONTENT: Categories Grid */}
      {activeTab === 'categories' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">
              Browse by Category ({activeCategory})
            </h2>
            <span className="text-xs text-neutral-400">
              Showing {visibleCategoryGames.length.toLocaleString()} of {filteredGames.length.toLocaleString()} games
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleCategoryGames.map(game => (
              <div
                key={game.id}
                className="bg-[#171717] hover:bg-[#1f1f1f] border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 transition-all duration-200 flex flex-col justify-between group shadow-lg"
              >
                <div className="flex items-start gap-3.5">
                  {/* App Icon */}
                  <div
                    className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-md p-2"
                    style={{ background: game.bannerBg }}
                  >
                    <GameArtworkIcon gameId={game.id} className="w-9 h-9" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-bold text-white truncate group-hover:text-emerald-400 transition-colors">
                      {game.title}
                    </h3>
                    <p className="text-xs text-neutral-400 truncate">{game.subtitle}</p>

                    <div className="flex items-center gap-2 mt-1 text-[11px] text-neutral-400">
                      <span className="text-amber-400 font-bold flex items-center gap-0.5">
                        <Star className="w-3 h-3 fill-current" />
                        {game.rating}
                      </span>
                      <span>•</span>
                      <span className="text-neutral-500">{game.category}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-neutral-800 flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-400 font-mono">
                    {game.rewardRate?.replace('Earn up to ', '') || '$0.40 / match'}
                  </span>
                  <button
                    onClick={() => launchGame(game)}
                    className="px-4 py-1.5 rounded-xl bg-[#00875a] hover:bg-emerald-500 active:scale-95 text-xs font-bold text-white flex items-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Play</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {visibleCategoryGames.length < filteredGames.length && (
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCatVisibleCount(prev => Math.min(filteredGames.length, prev + 24))}
                className="px-6 py-2.5 rounded-2xl bg-[#00875a] hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg transition-all active:scale-95"
              >
                <ChevronDown className="w-4 h-4" />
                <span>
                  Load 24 More ({(filteredGames.length - visibleCategoryGames.length).toLocaleString()} remaining)
                </span>
              </button>
              {filteredGames.length - visibleCategoryGames.length > 72 && (
                <button
                  type="button"
                  onClick={() => setCatVisibleCount(prev => Math.min(filteredGames.length, prev + 96))}
                  className="px-4 py-2.5 rounded-2xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-bold border border-neutral-700 transition-colors"
                >
                  +96 More
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* VIEW CONTENT: AI Play Store Instant Summoner */}
      {activeTab === 'instant_summoner' && (
        <div className="bg-[#171717] border border-neutral-800 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold mb-2">
              <Sparkles className="w-4 h-4" />
              <span>GOOGLE PLAY INSTANT CLOUD ARCHITECT</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display">
              Add & Play Any Game In The Entire Google Play Store
            </h2>
            <p className="text-sm text-neutral-300 mt-2 leading-relaxed">
              Want a game from the Google Play Store that isn't on the instant list? Simply type its name below. Our AI Game Architect will synthesize a customized, fully interactive web mini-game edition complete with real-time cash bounties and leaderboard scoring!
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 max-w-xl">
            <input
              type="text"
              value={customSearchName}
              onChange={e => setCustomSearchName(e.target.value)}
              placeholder="e.g. Clash of Clans, Crossy Road, Pac-Man, Fruit Ninja..."
              className="flex-1 px-4 py-3 bg-neutral-900 border border-neutral-700 rounded-2xl text-sm text-white focus:outline-none focus:border-emerald-500"
            />
            <button
              onClick={() => handleSummonPlayStoreGame(customSearchName)}
              disabled={isGeneratingGame || !customSearchName.trim()}
              className="px-6 py-3 bg-gradient-to-r from-[#00875a] to-[#34a853] hover:opacity-90 active:scale-95 disabled:opacity-50 text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 shadow-lg"
            >
              <Sparkles className={`w-4 h-4 ${isGeneratingGame ? 'animate-spin' : ''}`} />
              <span>{isGeneratingGame ? 'Generating Game...' : 'Summon & Play'}</span>
            </button>
          </div>

          {/* Quick Categories of Play Store Franchises */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-neutral-800">
            {[
              { id: 'subway-surfers', name: 'Subway Track Surfers', cat: 'Runner' },
              { id: 'candy-crush', name: 'Candy Sweet Crush', cat: 'Match-3' },
              { id: 'hill-climb', name: 'Hill Climb Offroad', cat: 'Physics' },
              { id: 'helix-jump', name: 'Helix Spiral Drop', cat: 'Arcade' },
              { id: 'angry-slingshot', name: 'Angry Bird Fortress', cat: 'Catapult' },
              { id: 'stack-tower', name: 'Stack Skyscraper 3D', cat: 'Rhythm' },
              { id: 'cut-rope', name: 'Cut Candy Monster', cat: 'Physics' },
              { id: 'bottle-flip', name: 'Bottle Flip 3D', cat: 'Casual' },
            ].map(item => (
              <button
                key={item.name}
                onClick={() => handleSummonPlayStoreGame(item.name)}
                className="p-3 rounded-2xl bg-neutral-900/60 hover:bg-neutral-800/80 border border-neutral-800 text-left transition-all group flex items-center gap-3"
              >
                <div className="shrink-0 group-hover:scale-110 transition-transform">
                  <GameArtworkIcon gameId={item.id} className="w-8 h-8" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-white block truncate">{item.name}</span>
                  <span className="text-[10px] text-neutral-400">{item.cat}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
