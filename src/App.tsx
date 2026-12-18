import React from 'react';
import { GameProvider, useGame } from './context/GameContext';
import { Navbar } from './components/Navbar';
import { Navigation } from './components/Navigation';
import { HomeView } from './components/views/HomeView';
import { ArcadeView } from './components/views/ArcadeView';
import { PlayStoreView } from './components/views/PlayStoreView';
import { AchievementsView } from './components/views/AchievementsView';
import { LeaderboardsView } from './components/views/LeaderboardsView';
import { ProfileView } from './components/views/ProfileView';
import { RewardsView } from './components/views/RewardsView';
import { CreatorView } from './components/views/CreatorView';
import { GoogleDriveView } from './components/views/GoogleDriveView';
import { GmailView } from './components/views/GmailView';
import { YouTubeView } from './components/views/YouTubeView';
import { DatabaseDashboardView } from './components/views/DatabaseDashboardView';
import { GameModal } from './components/GameModal';
import { GameDetailsModal } from './components/GameDetailsModal';
import { ScoreComparisonModal } from './components/modals/ScoreComparisonModal';
import { InviteFriendsModal } from './components/modals/InviteFriendsModal';
import { AuthModal } from './components/modals/AuthModal';
import { LegalModal, openLegalModal } from './components/modals/LegalModal';
import { CollabModal, openCollabModal, SAYGAMES_COLLAB_URL } from './components/modals/CollabModal';
import { AccountSyncModal } from './components/modals/AccountSyncModal';
import { GameCreatorModal } from './components/creator/GameCreatorModal';
import { AchievementToast } from './components/AchievementToast';
import { LevelUpModal } from './components/LevelUpModal';
import { OfflineBanner } from './components/OfflineBanner';
import { NotificationBar } from './components/NotificationBar';
import { Gamepad2, ShieldCheck, Scale, Copyright, BadgeCheck, EyeOff, FileCheck2, ShieldAlert, Cpu, Building2, Handshake, ExternalLink } from 'lucide-react';

const MainContent: React.FC = () => {
  const { activeTab, theme } = useGame();

  const renderCurrentTab = () => {
    switch (activeTab) {
      case 'home':
        return <HomeView />;
      case 'playstore':
        return <PlayStoreView />;
      case 'arcade':
        return <ArcadeView />;
      case 'rewards':
        return <RewardsView />;
      case 'achievements':
        return <AchievementsView />;
      case 'leaderboards':
        return <LeaderboardsView />;
      case 'profile':
        return <ProfileView />;
      case 'creator':
        return <CreatorView />;
      case 'drive':
        return <GoogleDriveView />;
      case 'gmail':
        return <GmailView />;
      case 'youtube':
        return <YouTubeView />;
      case 'database':
        return <DatabaseDashboardView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div
      id="app-root-container"
      data-theme={theme}
      className={`min-h-screen ${
        theme === 'light'
          ? 'bg-[#f8fafc] text-neutral-900 selection:bg-[#00754a]/20 selection:text-[#00754a]'
          : 'bg-[#121212] text-neutral-100 selection:bg-[#00875a]/30 selection:text-[#34a853]'
      } flex flex-col antialiased transition-colors duration-200`}
    >
      {/* Toast notifications */}
      <AchievementToast />

      {/* Celebratory Level Up Overlay */}
      <LevelUpModal />

      {/* Active Game Modal Player */}
      <GameModal />

      {/* Custom Game Creator Studio */}
      <GameCreatorModal />

      {/* Game Details & Trophy Drawer */}
      <GameDetailsModal />

      {/* Score Comparison Head-to-Head Modal */}
      <ScoreComparisonModal />

      {/* Invite Friends Modal */}
      <InviteFriendsModal />

      {/* Login & Sign Up Authentication Modal */}
      <AuthModal />

      {/* Copyright, Terms of Use & Trademark Legal Center */}
      <LegalModal />

      {/* Partner Collaboration Hub (SayGames x Sone Plays) */}
      <CollabModal />

      {/* Cross-Device Account Saving & QR Code Sync */}
      <AccountSyncModal />

      {/* Offline Mode & Cache Status Banner */}
      <OfflineBanner />

      {/* Google Play Games Top Navbar */}
      <Navbar />

      {/* Persistent Live Notification Bar */}
      <NotificationBar />

      {/* Navigation Bars */}
      <Navigation />

      {/* Main View Screen Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
        {renderCurrentTab()}
      </main>

      {/* Footer & Sone AI™ Company Brand Block */}
      <footer
        id="app-footer"
        className={`w-full ${
          theme === 'light'
            ? 'bg-white border-t border-slate-300 text-slate-600'
            : 'bg-[#0d0d0d] border-t border-neutral-800/80 text-neutral-500'
        } py-8 px-4 text-xs mb-14 md:mb-0 transition-colors`}
      >
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Sone AI™ Parent Company Showcase */}
          <div
            id="sone-ai-company-banner"
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
              theme === 'light'
                ? 'bg-slate-50 border-slate-300/90'
                : 'bg-gradient-to-r from-[#141917] via-[#151515] to-[#131816] border-neutral-800'
            }`}
          >
            <div className="flex items-start sm:items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#00875a] to-[#005c3d] flex items-center justify-center text-white shadow-md shadow-[#00875a]/25 shrink-0 border border-[#34a853]/40">
                <Cpu className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-sm sm:text-base font-extrabold tracking-tight font-display ${
                      theme === 'light' ? 'text-slate-900' : 'text-white'
                    }`}
                  >
                    Sone AI™
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#00875a]/15 text-[#34a853] border border-[#00875a]/30">
                    <Building2 className="w-3 h-3" />
                    <span>Parent Company &amp; Studio</span>
                  </span>
                </div>
                <p className={`text-xs leading-relaxed max-w-2xl ${theme === 'light' ? 'text-slate-600' : 'text-neutral-400'}`}>
                  Sone AI™ engineers interactive 3D WebGL gaming, creator studios, and intelligent play-to-earn ecosystems.{' '}
                  <strong className={theme === 'light' ? 'text-slate-800' : 'text-neutral-200'}>Sone Plays™</strong> is a flagship product operated by Sone AI™.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 ${
                  theme === 'light'
                    ? 'bg-white border-slate-300 text-slate-700'
                    : 'bg-neutral-900/90 border-neutral-800 text-neutral-300'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5 text-[#34a853]" />
                <span>A Sone AI™ Company</span>
              </div>
              <button
                id="footer-collab-saygames-btn"
                type="button"
                onClick={() => openCollabModal('overview')}
                className="px-3 py-1.5 rounded-xl bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 text-[11px] font-bold transition-colors flex items-center gap-1.5"
              >
                <Handshake className="w-3.5 h-3.5" />
                <span>Collab: SayGames</span>
              </button>
              <a
                href={SAYGAMES_COLLAB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-semibold flex items-center gap-1.5 transition-colors ${
                  theme === 'light'
                    ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'bg-neutral-900/90 border-neutral-800 text-neutral-300 hover:text-white'
                }`}
              >
                <span className="font-mono">say0gamesio.base44.app</span>
                <ExternalLink className="w-3 h-3 text-emerald-400" />
              </a>
              <button
                id="footer-company-trademark-btn"
                type="button"
                onClick={() => openLegalModal('trademark')}
                className="px-3 py-1.5 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-[11px] font-bold shadow-sm transition-colors flex items-center gap-1.5"
              >
                <BadgeCheck className="w-3.5 h-3.5" />
                <span>About Sone AI™ IP</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className={`flex items-center gap-2 ${theme === 'light' ? 'text-slate-800 font-bold' : 'text-neutral-300 font-semibold'}`}>
              <div className="w-6 h-6 rounded-lg bg-[#00875a] flex items-center justify-center text-white text-xs shadow-sm">
                <Gamepad2 className="w-3.5 h-3.5" />
              </div>
              <span>
                Sone Plays™ by Sone AI™ • Copyright © 2026 Sone AI™. All Rights Reserved.
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
              <button
                id="footer-copyright-btn"
                type="button"
                onClick={() => openLegalModal('copyright')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    : 'border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <Copyright className="w-3.5 h-3.5 text-[#34a853]" />
                <span>Copyright Notice</span>
              </button>

              <button
                id="footer-terms-btn"
                type="button"
                onClick={() => openLegalModal('terms')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    : 'border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <Scale className="w-3.5 h-3.5 text-[#34a853]" />
                <span>Terms of Use</span>
              </button>

              <button
                id="footer-trademark-btn"
                type="button"
                onClick={() => openLegalModal('trademark')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    : 'border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <BadgeCheck className="w-3.5 h-3.5 text-[#34a853]" />
                <span>Trademark Guidelines</span>
              </button>

              <button
                id="footer-privacy-btn"
                type="button"
                onClick={() => openLegalModal('privacy')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    : 'border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <EyeOff className="w-3.5 h-3.5 text-[#34a853]" />
                <span>Privacy Policy</span>
              </button>

              <button
                id="footer-eula-btn"
                type="button"
                onClick={() => openLegalModal('eula')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    : 'border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <FileCheck2 className="w-3.5 h-3.5 text-[#34a853]" />
                <span>EULA</span>
              </button>

              <button
                id="footer-security-btn"
                type="button"
                onClick={() => openLegalModal('security')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
                    : 'border-neutral-800 text-neutral-300 hover:bg-neutral-900 hover:text-white'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 text-[#34a853]" />
                <span>Security &amp; Docs</span>
              </button>
            </div>
          </div>

          <div
            className={`pt-3 border-t flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] ${
              theme === 'light'
                ? 'border-slate-200 text-slate-500'
                : 'border-neutral-800/70 text-neutral-500'
            }`}
          >
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#34a853] shrink-0" />
              <span>
                Sone AI™, Sone Plays™, Sone Plays Gamer Pass™, Sone Plays Studio™, and associated 3D game emblems are protected trademarks of Sone AI™.
              </span>
            </div>
            <span>Sone AI™ Inquiries &amp; DMCA: adebajoadeolu@gmail.com</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <GameProvider>
      <MainContent />
    </GameProvider>
  );
}
