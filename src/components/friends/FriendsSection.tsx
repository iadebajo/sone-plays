import React, { useState } from 'react';
import {
  Users,
  UserPlus,
  UserCheck,
  Swords,
  Search,
  X,
  Radio,
  Trophy,
  Compass,
  Gamepad2,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { SUGGESTED_FRIENDS } from '../../data/friends';
import { soundManager } from '../../utils/audio';
import { GameSprite } from '../games/GameSprites';

export const FriendsSection: React.FC = () => {
  const {
    friends,
    profile,
    addFriend,
    removeFriend,
    openCompareModal,
    openInviteModal,
    addToast,
    existingPlayers,
    isFollowingPlayer,
    toggleFollowPlayer,
    getPlayerFollowerCount,
    getPlayerFollowingCount,
  } = useGame();

  const [filter, setFilter] = useState<'discover' | 'following' | 'followers' | 'all' | 'online' | 'requests'>('discover');
  const [playerSearch, setPlayerSearch] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  const onlineFriends = friends.filter(f => f.status === 'online' || f.status === 'in-game');
  const pendingRequests = friends.filter(f => f.relation === 'pending_received');
  const followingPlayers = existingPlayers.filter(p => p.isFollowedByUser);
  const followerPlayers = existingPlayers.filter(p => p.followsUser);

  const myFollowersCount = getPlayerFollowerCount(profile.gamerTag);
  const myFollowingCount = getPlayerFollowingCount(profile.gamerTag);

  const displayedFriends = friends.filter(f => {
    if (filter === 'online') return f.status === 'online' || f.status === 'in-game';
    if (filter === 'requests') return f.relation === 'pending_received';
    return true;
  });

  const filteredDirectoryPlayers = existingPlayers.filter(p => {
    const matchesTab =
      filter === 'following'
        ? p.isFollowedByUser
        : filter === 'followers'
        ? p.followsUser
        : true;
    const q = playerSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.gamerTag.toLowerCase().includes(q) ||
      p.title.toLowerCase().includes(q) ||
      p.bio.toLowerCase().includes(q);
    return matchesTab && matchesSearch;
  });

  const isPlayerDirectoryMode = filter === 'discover' || filter === 'following' || filter === 'followers';

  const handleAddFriendSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tagInput.trim()) return;
    const res = addFriend(tagInput.trim());
    if (res.success) {
      soundManager.playCashChime();
      setTagInput('');
      setShowAddModal(false);
      addToast({
        type: 'quest',
        title: 'Friend Added!',
        subtitle: res.message,
      });
    }
  };

  return (
    <div id="friends-social-section" className="bg-[#181818] border border-neutral-800 rounded-3xl p-6 sm:p-7 shadow-xl space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Users className="w-5 h-5 text-[#34a853]" />
            <h3 className="text-lg font-bold text-white font-display">Players, Followers &amp; Friends</h3>
            <span className="text-xs font-mono font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
              {onlineFriends.length} Online
            </span>
            <span className="text-xs font-mono font-bold bg-neutral-900 text-neutral-300 px-2.5 py-0.5 rounded-full border border-neutral-800">
              {myFollowingCount} Following • {myFollowersCount} Followers
            </span>
          </div>
          <p className="text-xs text-neutral-400 mt-0.5">
            Discover and follow existing Sone Plays™ players, compare high scores, and challenge rivals
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => {
              soundManager.playClick();
              openInviteModal();
            }}
            className="py-2 px-3.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors border border-neutral-700"
          >
            <Swords className="w-3.5 h-3.5 text-[#34a853]" />
            Challenge Friend
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              setShowAddModal(true);
            }}
            className="py-2 px-4 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-md"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Add Friend
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 bg-neutral-900/80 p-1.5 rounded-2xl border border-neutral-800 w-fit">
        <button
          id="social-tab-discover"
          onClick={() => {
            soundManager.playClick();
            setFilter('discover');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            filter === 'discover' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Existing Players ({existingPlayers.length})</span>
        </button>

        <button
          id="social-tab-following"
          onClick={() => {
            soundManager.playClick();
            setFilter('following');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            filter === 'following' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Following ({followingPlayers.length})
        </button>

        <button
          id="social-tab-followers"
          onClick={() => {
            soundManager.playClick();
            setFilter('followers');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            filter === 'followers' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Followers ({followerPlayers.length})
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            setFilter('all');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
            filter === 'all' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Friends ({friends.length})
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            setFilter('online');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            filter === 'online' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Online ({onlineFriends.length})
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            setFilter('requests');
          }}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
            filter === 'requests' ? 'bg-[#00875a] text-white shadow-sm' : 'text-neutral-400 hover:text-white'
          }`}
        >
          Requests
          {pendingRequests.length > 0 && (
            <span className="bg-rose-500 text-white px-1.5 py-0.2 rounded-full text-[10px] font-mono">
              {pendingRequests.length}
            </span>
          )}
        </button>
      </div>

      {/* Add Friend Popup Form */}
      {showAddModal && (
        <div className="bg-neutral-900 border border-emerald-500/40 rounded-2xl p-4 animate-in fade-in duration-200">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-emerald-400" />
              Add Friend by GamerTag
            </h4>
            <button
              onClick={() => setShowAddModal(false)}
              className="text-neutral-400 hover:text-white text-xs"
            >
              Cancel
            </button>
          </div>
          <form onSubmit={handleAddFriendSubmit} className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              placeholder="e.g. PixelMaster99"
              className="flex-1 bg-black/60 border border-neutral-700 focus:border-emerald-500 text-xs text-white placeholder-neutral-500 rounded-xl px-3 py-2 outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#00875a] hover:bg-[#00734c] text-white font-bold text-xs rounded-xl shadow-sm transition-all"
            >
              Send Request
            </button>
          </form>

          {/* Suggested Quick Add */}
          <div className="mt-3 pt-3 border-t border-neutral-800">
            <span className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider block mb-2">
              Suggested Gamers
            </span>
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_FRIENDS.slice(0, 3).map(sug => (
                <button
                  key={sug.id}
                  onClick={() => {
                    addFriend(sug.gamerTag);
                    soundManager.playCashChime();
                    addToast({
                      type: 'quest',
                      title: 'Friend Added!',
                      subtitle: `You are now friends with ${sug.gamerTag}`,
                    });
                  }}
                  className="flex items-center gap-1.5 bg-black/40 hover:bg-neutral-800 border border-neutral-800 px-3 py-1.5 rounded-xl text-xs text-neutral-300 transition-colors"
                >
                  <GameSprite token={sug.avatar} className="w-5 h-5" />
                  <span className="font-bold text-white">{sug.gamerTag}</span>
                  <UserPlus className="w-3 h-3 text-emerald-400 ml-1" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Existing Players / Following / Followers Directory */}
      {isPlayerDirectoryMode ? (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="discover-players-search"
              type="text"
              value={playerSearch}
              onChange={e => setPlayerSearch(e.target.value)}
              placeholder="Search existing players by GamerTag or title..."
              className="w-full bg-neutral-900 border border-neutral-800 focus:border-[#00875a] text-xs text-white placeholder-neutral-500 rounded-xl pl-9 pr-4 py-2.5 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredDirectoryPlayers.map(player => {
              const isAlreadyFriend = friends.some(
                f => f.gamerTag.toLowerCase() === player.gamerTag.toLowerCase()
              );

              return (
                <div
                  key={player.id}
                  className="bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 flex flex-col justify-between gap-3.5 transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative shrink-0">
                        <div className="w-12 h-12 rounded-2xl bg-neutral-800 flex items-center justify-center border border-neutral-700 shadow-md">
                          <GameSprite token={player.avatar} className="w-8 h-8" />
                        </div>
                        <span
                          className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-neutral-900 ${
                            player.status === 'online'
                              ? 'bg-emerald-500'
                              : player.status === 'in-game'
                              ? 'bg-purple-500'
                              : 'bg-neutral-500'
                          }`}
                        />
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="text-sm font-bold text-white truncate">{player.gamerTag}</h4>
                          <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                            Lv.{player.level}
                          </span>
                          {player.followsUser && (
                            <span className="text-[10px] font-semibold bg-neutral-800 text-neutral-300 px-2 py-0.5 rounded-full border border-neutral-700">
                              Follows you
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-400 truncate">{player.title}</p>
                        <div className="flex items-center gap-2 text-[11px] text-neutral-500 mt-0.5 font-mono">
                          <span>{player.followersCount} followers</span>
                          {player.gamesCreatedCount > 0 && (
                            <span className="inline-flex items-center gap-1 text-emerald-400">
                              <Gamepad2 className="w-3 h-3" />
                              {player.gamesCreatedCount} {player.gamesCreatedCount === 1 ? 'game' : 'games'}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      id={`follow-player-${player.gamerTag}`}
                      type="button"
                      onClick={() => toggleFollowPlayer(player.gamerTag)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all shrink-0 ${
                        player.isFollowedByUser
                          ? 'bg-[#00875a]/20 border-[#00875a]/50 text-[#34a853] hover:bg-neutral-800'
                          : 'bg-[#00875a] hover:bg-[#00734c] border-[#00875a] text-white shadow-sm'
                      }`}
                    >
                      {player.isFollowedByUser ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Following</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>Follow</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-neutral-300 bg-black/30 p-2.5 rounded-xl border border-neutral-800/80 line-clamp-2">
                    {player.bio}
                  </p>

                  {!isAlreadyFriend && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          const res = addFriend(player.gamerTag);
                          if (res.success) {
                            soundManager.playCashChime();
                            addToast({
                              type: 'quest',
                              title: 'Friend Added!',
                              subtitle: res.message,
                            });
                          }
                        }}
                        className="text-[11px] text-neutral-300 hover:text-white font-semibold px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 transition-colors flex items-center gap-1.5"
                      >
                        <UserPlus className="w-3 h-3 text-[#34a853]" />
                        <span>Add as Rival Friend</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {filteredDirectoryPlayers.length === 0 && (
              <div className="col-span-full py-10 text-center text-neutral-400 text-xs bg-neutral-900/40 rounded-2xl border border-neutral-800">
                No matching players found. Try clearing the search filter or switching tabs.
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Friends Cards Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedFriends.map(friend => {
            const following = isFollowingPlayer(friend.gamerTag);
            return (
              <div
                key={friend.id}
                className="bg-neutral-900/90 border border-neutral-800 hover:border-neutral-700 rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all shadow-sm"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 rounded-2xl bg-neutral-800 flex items-center justify-center border border-neutral-700 shadow-md">
                        <GameSprite token={friend.avatar} className="w-8 h-8" />
                      </div>
                      <span
                        className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-neutral-900 ${
                          friend.status === 'online'
                            ? 'bg-emerald-500 animate-pulse'
                            : friend.status === 'in-game'
                            ? 'bg-purple-500 animate-pulse'
                            : 'bg-neutral-500'
                        }`}
                      />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-white">{friend.gamerTag}</h4>
                        <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/30">
                          Lv.{friend.level}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-400 font-medium">{friend.title}</p>
                      <div className="flex items-center gap-1.5 mt-1 text-[11px] text-neutral-400">
                        {friend.status === 'in-game' ? (
                          <span className="text-purple-400 font-semibold flex items-center gap-1">
                            <Radio className="w-3 h-3 animate-ping" /> Playing {friend.currentGameTitle}
                          </span>
                        ) : friend.status === 'online' ? (
                          <span className="text-emerald-400 font-semibold">Online Now</span>
                        ) : (
                          <span>Last seen {friend.lastSeen}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleFollowPlayer(friend.gamerTag)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                        following
                          ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                          : 'bg-neutral-800 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                      }`}
                    >
                      {following ? 'Following' : 'Follow'}
                    </button>
                    <button
                      onClick={() => removeFriend(friend.id)}
                      className="text-neutral-500 hover:text-red-400 text-xs p-1 rounded-lg transition-colors"
                      title="Remove Friend"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Bio */}
                <p className="text-xs text-neutral-300 italic bg-black/30 p-2.5 rounded-xl border border-neutral-800/80">
                  "{friend.bio}"
                </p>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-neutral-800">
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      openCompareModal(friend);
                    }}
                    className="py-2 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors border border-neutral-700"
                  >
                    <Trophy className="w-3.5 h-3.5 text-amber-400" />
                    Compare Scores
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      openInviteModal();
                    }}
                    className="py-2 px-3 rounded-xl bg-[#00875a]/20 hover:bg-[#00875a] text-emerald-300 hover:text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all border border-emerald-500/40"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    Invite to Play
                  </button>
                </div>
              </div>
            );
          })}

          {displayedFriends.length === 0 && (
            <div className="col-span-full py-10 text-center text-neutral-400 text-xs bg-neutral-900/40 rounded-2xl border border-neutral-800">
              No friends found in this category. Click 'Add Friend' to connect with rivals!
            </div>
          )}
        </div>
      )}
    </div>
  );
};
