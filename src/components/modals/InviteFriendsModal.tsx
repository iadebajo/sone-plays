import React, { useState, useEffect, useMemo } from 'react';
import { X, Send, Gamepad2, Check, Copy, Share2, Sparkles, UserPlus } from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GAMES_CATALOG } from '../../data/games';
import { soundManager } from '../../utils/audio';
import { GameSprite } from '../games/GameSprites';

export const InviteFriendsModal: React.FC = () => {
  const { isInviteModalOpen, friends, inviteModalGame, closeInviteModal, sendGameInvite, addToast } = useGame();

  const [selectedGameId, setSelectedGameId] = useState<string>(
    inviteModalGame?.id || 'sone-snake'
  );
  const [invitedFriendIds, setInvitedFriendIds] = useState<Record<string, boolean>>({});
  const [copiedLink, setCopiedLink] = useState(false);

  // Sync selected game whenever a specific game is passed to openInviteModal
  useEffect(() => {
    if (inviteModalGame?.id) {
      setSelectedGameId(inviteModalGame.id);
    }
  }, [inviteModalGame]);

  // Support closing modal with Escape key
  useEffect(() => {
    if (!isInviteModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playClick();
        closeInviteModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isInviteModalOpen, closeInviteModal]);

  const selectableGames = useMemo(() => {
    const base = GAMES_CATALOG.slice(0, 60);
    if (inviteModalGame && !base.some(g => g.id === inviteModalGame.id)) {
      return [inviteModalGame, ...base];
    }
    return base;
  }, [inviteModalGame]);

  // Do not render anything when modal is closed
  if (!isInviteModalOpen) {
    return null;
  }

  const targetGame = GAMES_CATALOG.find(g => g.id === selectedGameId) || GAMES_CATALOG[0];

  const handleSendInvite = (friendId: string, friendTag: string) => {
    soundManager.playCashChime();
    sendGameInvite(friendId, targetGame.id);
    setInvitedFriendIds(prev => ({ ...prev, [friendId]: true }));
    addToast({
      type: 'social_invite',
      title: 'Invite Sent!',
      subtitle: `Challenge invite sent to ${friendTag} for ${targetGame.title}`,
    });
  };

  const handleCopyLink = () => {
    soundManager.playClick();
    navigator.clipboard?.writeText(`https://soneplays.com/challenge?game=${targetGame.id}&ref=sone_friend`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
    addToast({
      type: 'quest',
      title: 'Challenge Link Copied!',
      subtitle: 'Share this link with any friend to invite them to play.',
    });
  };

  const handleClose = () => {
    soundManager.playClick();
    closeInviteModal();
  };

  return (
    <div
      id="invite-friends-modal-backdrop"
      onClick={e => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg max-h-[90vh] bg-[#161616] border border-neutral-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-neutral-900 via-[#18231c] to-neutral-900 border-b border-neutral-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-2xl shadow-md">
              <Share2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-black font-display">Invite Friends to Play</h2>
              <p className="text-xs text-neutral-400">Send live challenges and compare high score bounties</p>
            </div>
          </div>

          <button
            id="invite-friends-close-x-btn"
            onClick={handleClose}
            className="w-9 h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game Selector */}
        <div className="p-4 bg-neutral-900/90 border-b border-neutral-800">
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 block mb-2">
            Select Challenge Game
          </label>
          <select
            value={selectedGameId}
            onChange={e => setSelectedGameId(e.target.value)}
            className="w-full bg-[#1c1c1c] border border-neutral-700 hover:border-emerald-500 focus:border-emerald-500 text-sm font-bold text-white rounded-xl px-3.5 py-2.5 outline-none transition-all"
          >
            {selectableGames.map(g => (
              <option key={g.id} value={g.id}>
                {g.title} ({g.category})
              </option>
            ))}
          </select>
        </div>

        {/* Friends List for Invites */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-neutral-400 mb-1">
            <span>Your Friends ({friends.length})</span>
            <span>Online & Ready</span>
          </div>

          {friends.map(friend => {
            const isInvited = invitedFriendIds[friend.id];
            return (
              <div
                key={friend.id}
                className="bg-neutral-900/80 border border-neutral-800 rounded-2xl p-3.5 flex items-center justify-between gap-3 hover:border-neutral-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="w-11 h-11 rounded-2xl bg-neutral-800 flex items-center justify-center border border-neutral-700 shadow-sm">
                      <GameSprite token={friend.avatar} className="w-7 h-7" />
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
                    <p className="text-xs text-neutral-400 capitalize">
                      {friend.status === 'in-game' ? `Playing ${friend.currentGameTitle}` : friend.status}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => handleSendInvite(friend.id, friend.gamerTag)}
                  disabled={isInvited}
                  className={`py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-sm ${
                    isInvited
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-500/40 cursor-default'
                      : 'bg-[#00875a] hover:bg-[#00734c] text-white active:scale-95'
                  }`}
                >
                  {isInvited ? (
                    <>
                      <Check className="w-3.5 h-3.5" /> Invited!
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" /> Invite
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Footer Link Share & Done */}
        <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-neutral-400 truncate w-full sm:w-auto text-center sm:text-left">
            <span>Or share instant invite link</span>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              onClick={handleCopyLink}
              className="py-2.5 px-4 bg-neutral-800 hover:bg-neutral-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors flex-1 sm:flex-none"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? 'Link Copied!' : 'Copy Link'}
            </button>

            <button
              id="invite-friends-done-btn"
              onClick={handleClose}
              className="py-2.5 px-6 bg-[#00875a] hover:bg-[#00734c] text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 flex-1 sm:flex-none"
            >
              <Check className="w-4 h-4" /> Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
