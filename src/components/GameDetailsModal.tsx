import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Play,
  Trophy,
  Star,
  CheckCircle2,
  Lock,
  ListOrdered,
  MessageSquare,
  Send,
  ThumbsUp,
  Reply,
  Trash2,
  UserPlus,
  UserCheck,
  Sparkles,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { INITIAL_LEADERBOARDS } from '../data/games';
import { GameSprite } from './games/GameSprites';

export const GameDetailsModal: React.FC = () => {
  const {
    viewingGame,
    viewingGameFocusSection,
    viewGameDetails,
    launchGame,
    achievements,
    stats,
    friends,
    profile,
    openCompareModal,
    openInviteModal,
    isFollowingPlayer,
    toggleFollowPlayer,
    getPlayerFollowerCount,
    getCommentsForGame,
    addGameComment,
    replyToGameComment,
    toggleLikeGameComment,
    deleteGameComment,
  } = useGame();

  const [commentText, setCommentText] = useState('');
  const [commentRating, setCommentRating] = useState<number>(5);
  const [commentError, setCommentError] = useState('');
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const commentsSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCommentText('');
    setCommentRating(5);
    setCommentError('');
    setReplyingToId(null);
    setReplyText('');

    if (viewingGame && viewingGameFocusSection === 'comments') {
      const timer = setTimeout(() => {
        commentsSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [viewingGame, viewingGameFocusSection]);

  if (!viewingGame) return null;

  const gameAchievements = achievements.filter(a => a.gameId === viewingGame.id);
  const gameStats = stats[viewingGame.id] || { highScore: 0, timesPlayed: 0 };
  const leaderboards = INITIAL_LEADERBOARDS[viewingGame.id] || [];
  const comments = getCommentsForGame(viewingGame.id);

  const creatorTag = viewingGame.customConfig?.creatorTag;
  const creatorAvatar = viewingGame.customConfig?.creatorAvatar || 'wand';
  const isOwnCreatedGame =
    Boolean(creatorTag && creatorTag.toLowerCase() === profile.gamerTag.toLowerCase());
  const isFollowingCreator = creatorTag ? isFollowingPlayer(creatorTag) : false;
  const creatorFollowers = creatorTag ? getPlayerFollowerCount(creatorTag) : 0;

  // Sort friends by high score for this game
  const friendScores = friends
    .map(f => ({
      friend: f,
      score: f.highScores[viewingGame.id] || 0,
    }))
    .sort((a, b) => b.score - a.score);

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    setCommentError('');
    const res = addGameComment(viewingGame.id, commentText, commentRating);
    if (!res.success) {
      setCommentError(res.message || 'Unable to post comment.');
      return;
    }
    setCommentText('');
    setCommentRating(5);
  };

  const handlePostReply = (commentId: string) => {
    if (!replyText.trim()) return;
    const res = replyToGameComment(commentId, replyText);
    if (res.success) {
      setReplyText('');
      setReplyingToId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-2xl max-h-[90vh] bg-[#161616] border border-neutral-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden">
        {/* Banner Hero */}
        <div
          className="relative h-44 sm:h-52 p-6 flex flex-col justify-between overflow-hidden shrink-0"
          style={{ background: viewingGame.bannerBg }}
        >
          <button
            id="close-details-btn"
            onClick={() => viewGameDetails(null)}
            className="self-end w-8 h-8 rounded-full bg-black/40 hover:bg-black/70 text-white flex items-center justify-center transition-colors backdrop-blur-sm"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="relative z-10">
            <span className="text-xs uppercase font-extrabold tracking-widest text-emerald-300 bg-black/40 px-3 py-1 rounded-full border border-white/10 backdrop-blur-sm">
              {viewingGame.category} • {viewingGame.badge || 'Instant Play'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-white font-display mt-2 drop-shadow-md">
              {viewingGame.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/90 drop-shadow">{viewingGame.subtitle}</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Creator Attribution & Follow Banner (for community/custom games) */}
          {creatorTag && (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-neutral-900/90 border border-neutral-800">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                  <GameSprite token={creatorAvatar} className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-neutral-400">Created by</span>
                    <span className="text-sm font-bold text-white truncate">{creatorTag}</span>
                    {isOwnCreatedGame && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/30">
                        You
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-neutral-400 flex items-center gap-2">
                    <span>{creatorFollowers} {creatorFollowers === 1 ? 'Follower' : 'Followers'}</span>
                    {viewingGame.customConfig?.createdDate && (
                      <>
                        <span>•</span>
                        <span>Published {viewingGame.customConfig.createdDate}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {!isOwnCreatedGame && (
                <button
                  id={`details-follow-creator-${creatorTag}`}
                  type="button"
                  onClick={() => toggleFollowPlayer(creatorTag)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 border ${
                    isFollowingCreator
                      ? 'bg-[#00875a]/20 border-[#00875a]/50 text-[#34a853] hover:bg-neutral-800'
                      : 'bg-[#00875a] hover:bg-[#00734c] border-[#00875a] text-white shadow-sm'
                  }`}
                >
                  {isFollowingCreator ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Following</span>
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Follow Creator</span>
                    </>
                  )}
                </button>
              )}
            </div>
          )}

          {/* Quick Stats Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 bg-neutral-900/90 border border-neutral-800 rounded-2xl p-3.5 text-center">
            <div>
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Rating</span>
              <div className="flex items-center justify-center gap-1 font-bold text-white text-sm mt-0.5">
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>{viewingGame.rating}</span>
              </div>
            </div>
            <div className="border-x border-neutral-800">
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Your Record</span>
              <span className="font-bold text-amber-400 font-mono text-sm mt-0.5 block">{gameStats.highScore}</span>
            </div>
            <div>
              <span className="text-[10px] text-neutral-400 uppercase tracking-wider block">Total Plays</span>
              <span className="font-bold text-white font-mono text-sm mt-0.5 block">{gameStats.timesPlayed}</span>
            </div>
            <div className="hidden sm:block border-l border-neutral-800">
              <span className="text-[10px] text-emerald-400 uppercase tracking-wider block">Cash Rate</span>
              <span className="font-bold text-emerald-400 font-mono text-xs mt-0.5 block">{viewingGame.rewardRate || '+$0.30/match'}</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1.5">About the Game</h4>
            <p className="text-sm text-neutral-300 leading-relaxed">{viewingGame.description}</p>
          </div>

          {/* How to Play */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2">How to Play</h4>
            <ul className="space-y-1.5 text-xs text-neutral-300 bg-neutral-900/60 p-3.5 rounded-xl border border-neutral-800/80">
              {viewingGame.instructions.map((inst, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-[#00875a]/20 text-[#34a853] flex items-center justify-center shrink-0 text-[10px] font-bold mt-0.5">
                    {i + 1}
                  </span>
                  <span>{inst}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Achievements in this game */}
          {gameAchievements.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                  <Trophy className="w-3.5 h-3.5 text-amber-400" />
                  Game Achievements ({gameAchievements.filter(a => a.unlocked).length}/{gameAchievements.length})
                </h4>
              </div>

              <div className="space-y-2">
                {gameAchievements.map(ach => (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                      ach.unlocked
                        ? 'bg-[#00875a]/10 border-[#00875a]/30'
                        : 'bg-neutral-900/60 border-neutral-800/80 opacity-70'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          ach.unlocked ? 'bg-[#00875a] text-white shadow-sm' : 'bg-neutral-800 text-neutral-500'
                        }`}
                      >
                        {ach.unlocked ? <CheckCircle2 className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-sm font-bold text-white leading-tight">{ach.title}</div>
                        <div className="text-xs text-neutral-400">{ach.description}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-emerald-400 font-mono">
                        +${ach.cashBonus ? ach.cashBonus.toFixed(2) : '0.25'}
                      </div>
                      <div className="text-[10px] text-neutral-400 font-mono">+{ach.xp} XP</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Leaderboard sample */}
          {leaderboards.length > 0 && (
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-1.5">
                <ListOrdered className="w-3.5 h-3.5 text-blue-400" />
                Leaderboard Preview
              </h4>
              <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl overflow-hidden divide-y divide-neutral-800/80 text-xs">
                {leaderboards.slice(0, 3).map((entry, idx) => {
                  const isMe = entry.gamerTag.toLowerCase() === profile.gamerTag.toLowerCase();
                  const following = isFollowingPlayer(entry.gamerTag);
                  return (
                    <div key={entry.id} className="flex items-center justify-between p-2.5 gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className={`w-5 font-bold ${idx === 0 ? 'text-amber-400' : idx === 1 ? 'text-slate-300' : 'text-amber-600'}`}>
                          #{entry.rank}
                        </span>
                        <GameSprite token={entry.avatar} className="w-5 h-5 shrink-0" />
                        <span className="font-semibold text-white truncate">{entry.gamerTag}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-amber-400 font-mono">{entry.score} pts</span>
                        {!isMe && (
                          <button
                            type="button"
                            onClick={() => toggleFollowPlayer(entry.gamerTag)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                              following
                                ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                                : 'bg-neutral-800 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                            }`}
                          >
                            {following ? 'Following' : 'Follow'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Friends High Scores & Challenge */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                <Trophy className="w-3.5 h-3.5 text-emerald-400" />
                Friends Rivalry ({friendScores.length})
              </h4>
              <button
                onClick={() => {
                  viewGameDetails(null);
                  openInviteModal(viewingGame);
                }}
                className="text-xs text-emerald-400 hover:text-emerald-300 font-bold hover:underline"
              >
                + Challenge Friends
              </button>
            </div>

            <div className="bg-neutral-900/80 border border-neutral-800 rounded-xl overflow-hidden divide-y divide-neutral-800/80 text-xs">
              {friendScores.slice(0, 4).map(({ friend, score }) => {
                const isBeating = gameStats.highScore > score;
                const following = isFollowingPlayer(friend.gamerTag);
                return (
                  <div key={friend.id} className="flex items-center justify-between p-2.5 gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GameSprite token={friend.avatar} className="w-6 h-6 shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-white block leading-tight truncate">{friend.gamerTag}</span>
                        <span className="text-[10px] text-neutral-400">Lv.{friend.level}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`font-mono font-bold ${isBeating ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {score} pts
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleFollowPlayer(friend.gamerTag)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors ${
                          following
                            ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                            : 'bg-neutral-800 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                        }`}
                      >
                        {following ? 'Following' : 'Follow'}
                      </button>
                      <button
                        onClick={() => {
                          viewGameDetails(null);
                          openCompareModal(friend);
                        }}
                        className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-lg text-[10px] font-semibold transition-colors"
                      >
                        Compare
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Community Comments & Reviews Section */}
          <div id="game-comments-section" ref={commentsSectionRef} className="pt-2 border-t border-neutral-800 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-[#34a853]" />
                Community Comments ({comments.length})
              </h4>
              <span className="text-[11px] text-neutral-500">Share tips, feedback &amp; high-score reactions</span>
            </div>

            {/* Post Comment Form */}
            <form onSubmit={handlePostComment} className="bg-neutral-900/90 border border-neutral-800 rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <GameSprite token={profile.avatar} className="w-5 h-5" />
                  <span className="text-xs font-bold text-white">{profile.gamerTag}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[11px] text-neutral-400 mr-1">Rate:</span>
                  {[1, 2, 3, 4, 5].map(starVal => (
                    <button
                      key={starVal}
                      type="button"
                      onClick={() => setCommentRating(starVal)}
                      className="p-0.5 transition-transform hover:scale-110"
                      aria-label={`Rate ${starVal} stars`}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          starVal <= commentRating ? 'text-amber-400 fill-amber-400' : 'text-neutral-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                id="game-comment-input"
                value={commentText}
                onChange={e => {
                  setCommentText(e.target.value);
                  if (commentError) setCommentError('');
                }}
                rows={2}
                maxLength={500}
                placeholder={`Leave a comment on ${viewingGame.title}...`}
                className="w-full bg-black/50 border border-neutral-700/80 focus:border-[#00875a] rounded-xl p-2.5 text-xs text-white placeholder-neutral-500 outline-none resize-none"
              />

              {commentError && (
                <div className="text-[11px] text-red-400 font-medium">{commentError}</div>
              )}

              <div className="flex items-center justify-between">
                <span className="text-[10px] text-neutral-500 font-mono">{commentText.length}/500</span>
                <button
                  id="post-game-comment-btn"
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post Comment</span>
                </button>
              </div>
            </form>

            {/* Comments Feed */}
            {comments.length === 0 ? (
              <div className="p-6 rounded-2xl bg-neutral-900/50 border border-neutral-800/80 text-center space-y-1.5">
                <Sparkles className="w-5 h-5 text-emerald-400 mx-auto" />
                <div className="text-xs font-bold text-white">Be the first to comment!</div>
                <p className="text-[11px] text-neutral-400">
                  Tell {creatorTag || 'other players'} what you think about {viewingGame.title}.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {comments.map(comment => {
                  const isMine = comment.authorTag.toLowerCase() === profile.gamerTag.toLowerCase();
                  const isLiked = comment.likedByTags.some(
                    t => t.toLowerCase() === profile.gamerTag.toLowerCase()
                  );
                  const followingAuthor = isFollowingPlayer(comment.authorTag);

                  return (
                    <div
                      key={comment.id}
                      className="p-3.5 rounded-2xl bg-neutral-900/75 border border-neutral-800 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center shrink-0">
                            <GameSprite token={comment.authorAvatar} className="w-5 h-5" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate">{comment.authorTag}</span>
                              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-neutral-800 text-neutral-400">
                                Lv.{comment.authorLevel}
                              </span>
                              {comment.rating && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] text-amber-400 font-bold">
                                  <Star className="w-3 h-3 fill-amber-400" />
                                  {comment.rating}
                                </span>
                              )}
                              <span className="text-[10px] text-neutral-500">• {comment.createdAt}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {!isMine && (
                            <button
                              type="button"
                              onClick={() => toggleFollowPlayer(comment.authorTag)}
                              className={`px-2 py-1 rounded-lg text-[10px] font-bold border flex items-center gap-1 transition-colors ${
                                followingAuthor
                                  ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853]'
                                  : 'bg-neutral-800 hover:bg-[#00875a] border-neutral-700 text-neutral-300 hover:text-white'
                              }`}
                            >
                              {followingAuthor ? (
                                <>
                                  <UserCheck className="w-3 h-3" />
                                  <span>Following</span>
                                </>
                              ) : (
                                <>
                                  <UserPlus className="w-3 h-3" />
                                  <span>Follow</span>
                                </>
                              )}
                            </button>
                          )}

                          {isMine && (
                            <button
                              type="button"
                              onClick={() => deleteGameComment(comment.id)}
                              className="p-1 text-neutral-500 hover:text-red-400 rounded-lg transition-colors"
                              title="Delete your comment"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-neutral-200 leading-relaxed">{comment.text}</p>

                      {/* Like & Reply bar */}
                      <div className="flex items-center gap-3 pt-1 text-[11px]">
                        <button
                          type="button"
                          onClick={() => toggleLikeGameComment(comment.id)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border transition-colors ${
                            isLiked
                              ? 'bg-[#00875a]/20 border-[#00875a]/40 text-[#34a853] font-bold'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-white'
                          }`}
                        >
                          <ThumbsUp className="w-3 h-3" />
                          <span>{comment.likes}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setReplyingToId(replyingToId === comment.id ? null : comment.id);
                            setReplyText('');
                          }}
                          className="inline-flex items-center gap-1 text-neutral-400 hover:text-white font-semibold"
                        >
                          <Reply className="w-3 h-3" />
                          <span>Reply</span>
                        </button>
                      </div>

                      {/* Inline Reply Form */}
                      {replyingToId === comment.id && (
                        <div className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={replyText}
                            onChange={e => setReplyText(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handlePostReply(comment.id);
                              }
                            }}
                            placeholder={`Reply to ${comment.authorTag}...`}
                            className="flex-1 bg-black/60 border border-neutral-700 focus:border-[#00875a] rounded-xl px-3 py-1.5 text-xs text-white placeholder-neutral-500 outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => handlePostReply(comment.id)}
                            className="px-3 py-1.5 rounded-xl bg-[#00875a] hover:bg-[#00734c] text-white text-xs font-bold"
                          >
                            Reply
                          </button>
                        </div>
                      )}

                      {/* Replies Thread */}
                      {comment.replies && comment.replies.length > 0 && (
                        <div className="pl-4 border-l-2 border-neutral-800 space-y-2 mt-2">
                          {comment.replies.map(rep => (
                            <div key={rep.id} className="bg-black/30 rounded-xl p-2.5 border border-neutral-800/70 space-y-1">
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <GameSprite token={rep.authorAvatar} className="w-4 h-4" />
                                <span className="font-bold text-white">{rep.authorTag}</span>
                                <span className="text-[10px] text-neutral-500">• {rep.createdAt}</span>
                              </div>
                              <p className="text-xs text-neutral-300">{rep.text}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="p-4 bg-neutral-950/80 border-t border-neutral-800 flex items-center gap-3 shrink-0">
          <button
            id="launch-from-details-btn"
            onClick={() => {
              viewGameDetails(null);
              launchGame(viewingGame);
            }}
            className="flex-1 py-3 bg-[#00875a] hover:bg-[#00734c] text-white font-bold rounded-xl shadow-lg flex items-center justify-center gap-2 transition-transform active:scale-98"
          >
            <Play className="w-4 h-4 fill-current" />
            Play Instant Game
          </button>
        </div>
      </div>
    </div>
  );
};
