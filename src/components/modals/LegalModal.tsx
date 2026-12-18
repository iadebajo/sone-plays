import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  ShieldCheck,
  Scale,
  Copyright,
  BadgeCheck,
  Mail,
  CheckCircle2,
  FileText,
  Lock,
  Award,
  EyeOff,
  FileCheck2,
  ShieldAlert,
  BookOpen,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';

export type LegalSection =
  | 'copyright'
  | 'terms'
  | 'trademark'
  | 'privacy'
  | 'eula'
  | 'security';

const LEGAL_EVENT_NAME = 'sone-open-legal';
const LEGAL_ACK_STORAGE_KEY = 'sone_legal_acknowledged_v1';

const VALID_SECTIONS: LegalSection[] = [
  'copyright',
  'terms',
  'trademark',
  'privacy',
  'eula',
  'security',
];

export function openLegalModal(section: LegalSection = 'terms'): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<LegalSection>(LEGAL_EVENT_NAME, { detail: section }));
}

export const LegalModal: React.FC = () => {
  const { theme } = useGame();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<LegalSection>('copyright');
  const [acknowledgedAt, setAcknowledgedAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LEGAL_ACK_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const customEvent = event as CustomEvent<LegalSection | undefined>;
      const targetTab = customEvent.detail;
      if (targetTab && VALID_SECTIONS.includes(targetTab)) {
        setActiveTab(targetTab);
      }
      setIsOpen(true);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    window.addEventListener(LEGAL_EVENT_NAME, handleOpen);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener(LEGAL_EVENT_NAME, handleOpen);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleAcknowledge = () => {
    const timestamp = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    try {
      localStorage.setItem(LEGAL_ACK_STORAGE_KEY, timestamp);
    } catch {
      // Ignore storage quota errors
    }
    setAcknowledgedAt(timestamp);
  };

  if (!isOpen) return null;

  const isLight = theme === 'light';

  const tabClass = (tab: LegalSection) =>
    `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
      activeTab === tab
        ? 'bg-[#00875a] text-white border-[#00875a] shadow-sm'
        : isLight
        ? 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
        : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:text-white hover:bg-neutral-800'
    }`;

  return (
    <AnimatePresence>
      <div
        id="legal-modal-overlay"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
        onClick={() => setIsOpen(false)}
      >
        <motion.div
          id="legal-modal-dialog"
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          onClick={e => e.stopPropagation()}
          className={`relative w-full max-w-2xl rounded-3xl border shadow-2xl overflow-hidden my-auto ${
            isLight
              ? 'bg-white border-slate-300 text-slate-900'
              : 'bg-[#161616] border-neutral-800 text-neutral-100'
          }`}
        >
          {/* Header */}
          <div
            className={`px-6 py-5 border-b flex items-start justify-between gap-4 ${
              isLight
                ? 'bg-slate-50 border-slate-200'
                : 'bg-gradient-to-r from-neutral-900 via-[#19201c] to-neutral-900 border-neutral-800'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00875a] flex items-center justify-center text-white shadow-md shadow-[#00875a]/25 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base sm:text-lg font-extrabold tracking-tight font-display">
                    Sone Plays™ Legal &amp; Protection Docs
                  </h2>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#00875a]/15 text-[#34a853] border border-[#00875a]/30">
                    Protected IP
                  </span>
                </div>
                <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                  Operated by Sone AI™ • Copyright © 2026 Sone AI™. All Rights Reserved.
                </p>
              </div>
            </div>

            <button
              id="legal-modal-close-btn"
              type="button"
              onClick={() => setIsOpen(false)}
              className={`p-2 rounded-xl transition-colors ${
                isLight
                  ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'
                  : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
              }`}
              aria-label="Close legal center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Section Tabs */}
          <div
            className={`px-6 py-3 border-b flex flex-wrap gap-2 ${
              isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-[#121212] border-neutral-800'
            }`}
          >
            <button
              id="legal-tab-copyright"
              type="button"
              onClick={() => setActiveTab('copyright')}
              className={tabClass('copyright')}
            >
              <Copyright className="w-3.5 h-3.5" />
              <span>Copyright</span>
            </button>

            <button
              id="legal-tab-terms"
              type="button"
              onClick={() => setActiveTab('terms')}
              className={tabClass('terms')}
            >
              <Scale className="w-3.5 h-3.5" />
              <span>Terms of Use</span>
            </button>

            <button
              id="legal-tab-trademark"
              type="button"
              onClick={() => setActiveTab('trademark')}
              className={tabClass('trademark')}
            >
              <BadgeCheck className="w-3.5 h-3.5" />
              <span>Trademarks</span>
            </button>

            <button
              id="legal-tab-privacy"
              type="button"
              onClick={() => setActiveTab('privacy')}
              className={tabClass('privacy')}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Privacy Policy</span>
            </button>

            <button
              id="legal-tab-eula"
              type="button"
              onClick={() => setActiveTab('eula')}
              className={tabClass('eula')}
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>EULA</span>
            </button>

            <button
              id="legal-tab-security"
              type="button"
              onClick={() => setActiveTab('security')}
              className={tabClass('security')}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Security &amp; Docs</span>
            </button>
          </div>

          {/* Scrollable Legal Content */}
          <div className="p-6 max-h-[58vh] overflow-y-auto space-y-5 text-xs sm:text-sm leading-relaxed">
            {activeTab === 'copyright' && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-emerald-950/30 border-emerald-800/50 text-emerald-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <Lock className="w-4 h-4 text-[#34a853]" />
                    <span>Proprietary Ownership Statement</span>
                  </div>
                  <p className={`text-xs ${isLight ? 'text-emerald-900' : 'text-emerald-200/90'}`}>
                    Copyright © 2026 Sone AI™. All Rights Reserved. All original software code, 3D WebGL scenes,
                    procedural sound synthesis, visual interfaces, and reward engines for Sone Plays™ are owned by
                    Sone AI™ and protected by international copyright law and treaties.
                  </p>
                </div>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#34a853]" />
                    1. Scope of Protected Materials
                  </h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Protected materials include the Sone AI™ and Sone Plays™ web and mobile codebase, all interactive 3D
                    mini-games, shaders, custom SVG sprite geometry, gamer progression systems, XP tables, daily mission
                    engines, Google Tasks/Drive integration workflows, and documentation.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">2. Prohibited Copying &amp; Distribution</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Without express written permission from Sone AI™, you may not reproduce, mirror, scrape,
                    republish, sell, sublicense, decompile, or create unauthorized derivative works or white-label clones
                    from any part of the Sone Plays™ platform.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">3. User-Created Arcade Levels</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Creators retain ownership of original level layouts they design in Sone Plays Studio™ while granting
                    Sone AI™ and Sone Plays™ a non-exclusive, worldwide license to host, render, and display those
                    creations inside the platform.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">4. DMCA &amp; Copyright Inquiries</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    To request licensing permissions or submit a takedown notice, email{' '}
                    <span className="font-semibold text-[#34a853]">adebajoadeolu@gmail.com</span> with specific
                    identification of the copyrighted work and proof of ownership.
                  </p>
                </section>
              </div>
            )}

            {activeTab === 'terms' && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight
                      ? 'bg-slate-100 border-slate-300 text-slate-900'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold mb-1">
                    <span>Effective Date: December 16, 2026</span>
                    <span className="text-[#34a853]">Sone AI™ • Sone Plays™ Terms of Use</span>
                  </div>
                  <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                    Sone Plays™ is operated by Sone AI™. By accessing or playing Sone Plays™, you agree to be bound by
                    these Terms of Use, our Fair-Play standards, and applicable intellectual property notices.
                  </p>
                </div>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">1. Eligibility &amp; Accounts</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    You must be at least 13 years old (or the minimum digital consent age in your jurisdiction) to create
                    an account. You are responsible for safeguarding your account credentials and local/cloud save data.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">2. Acceptable Use &amp; Anti-Cheat Policy</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Automated bots, score injection, memory tampering, multi-account reward farming, API abuse, or
                    circumvention of game timers and payout validations are strictly prohibited and may result in
                    immediate forfeiture of rewards and account suspension.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">3. Play-to-Earn Coins &amp; Rewards</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    No purchase is required to play. Virtual Play Coins, XP, trophies, and promotional reward balances
                    are subject to minimum redemption thresholds, anti-fraud audits, and regional availability.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">4. Third-Party Integrations &amp; Disclaimers</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Optional Google Tasks™ and Google Drive™ integrations operate only with explicit user authorization
                    and remain governed by Google’s terms. The service is provided &ldquo;AS IS&rdquo; and &ldquo;AS
                    AVAILABLE&rdquo; without warranties of uninterrupted availability, and liability is limited to the
                    maximum extent permitted by law.
                  </p>
                </section>
              </div>
            )}

            {activeTab === 'trademark' && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight
                      ? 'bg-amber-50 border-amber-200 text-amber-950'
                      : 'bg-amber-950/20 border-amber-800/40 text-amber-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <Award className="w-4 h-4 text-amber-400" />
                    <span>Protected Brand Marks &amp; Trade Dress</span>
                  </div>
                  <p className={`text-xs ${isLight ? 'text-amber-900' : 'text-amber-200/90'}`}>
                    <strong>Sone AI™</strong>, <strong>Sone Plays™</strong>, <strong>Sone Plays Gamer Pass™</strong>,{' '}
                    <strong>Sone Plays Studio™</strong>, and our emerald 3D controller emblem and interface trade dress
                    are proprietary service marks and trademarks owned by <strong>Sone AI™</strong>.
                  </p>
                </div>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">1. Permitted Brand References</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Journalists, reviewers, and community creators may refer to Sone AI™ and Sone Plays™ in factual
                    commentary or tutorials, provided the ™ symbol is retained on first prominent mention and no
                    endorsement is implied.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">2. Prohibited Trademark Misuse</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    You may not adopt confusingly similar company names, app names, store listings, domain names, or
                    icons containing &ldquo;Sone AI&rdquo; or &ldquo;Sone Plays&rdquo;, alter the emerald controller
                    emblem, or use our brand marks to imply official sponsorship or partnership without written
                    authorization from Sone AI™.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">3. Third-Party Mark Independence</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Google, Google Play, Google Tasks, and Google Drive are trademarks of Google LLC. Sone AI™ and
                    Sone Plays™ are independent and are not sponsored by or officially affiliated with Google LLC.
                  </p>
                </section>
              </div>
            )}

            {activeTab === 'privacy' && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight
                      ? 'bg-sky-50 border-sky-200 text-sky-950'
                      : 'bg-sky-950/25 border-sky-800/40 text-sky-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <EyeOff className="w-4 h-4 text-sky-400" />
                    <span>Privacy Policy &amp; Google API Limited Use Compliance</span>
                  </div>
                  <p className={`text-xs ${isLight ? 'text-sky-900' : 'text-sky-200/90'}`}>
                    Sone AI™ (operator of Sone Plays™) collects only the minimum profile, gameplay, and optional Google
                    Workspace data needed to power your arcade progression, daily missions, and cloud backups.
                  </p>
                </div>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">1. Data Stored Locally vs. Cloud</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Guest profiles, preferences, high scores, and custom games are saved locally on your device. When
                    explicitly authorized by you, Google Tasks™ scopes synchronize Daily Gaming Missions and Google
                    Drive™ (`drive.file`) stores app-created cloud save backups.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">2. Google API Services User Data Policy</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Sone Plays™ adheres strictly to Google’s Limited Use policy: authorized Google Tasks and Google Drive
                    data is never sold, shared with data brokers, or used for targeted advertising, and access may be
                    revoked anytime from your Google Account security settings.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">3. Your Privacy Rights &amp; Deletion</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    You may clear local stats anytime via Profile &rarr; Reset Stats or submit data access/deletion
                    requests to <span className="font-semibold text-[#34a853]">adebajoadeolu@gmail.com</span>.
                  </p>
                </section>
              </div>
            )}

            {activeTab === 'eula' && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                      : 'bg-emerald-950/30 border-emerald-800/50 text-emerald-100'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <FileCheck2 className="w-4 h-4 text-[#34a853]" />
                    <span>End-User License Agreement (EULA) — Licensed, Not Sold</span>
                  </div>
                  <p className={`text-xs ${isLight ? 'text-emerald-900' : 'text-emerald-200/90'}`}>
                    Sone AI™ grants you a personal, non-exclusive, non-transferable, revocable license to access and
                    run Sone Plays™ solely for personal, non-commercial entertainment.
                  </p>
                </div>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">1. Proprietary Title &amp; Source Protection</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    All source code, 3D Three.js WebGL scenes, shaders, audio synthesizers, UI layouts, and branding
                    remain 100% the exclusive property of Sone AI™ under `LICENSE` and `docs/EULA.md`.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">2. Prohibited Modifications &amp; Redistribution</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    You may not reverse engineer, decompile, repackage, mirror, sell, rent, white-label, or publish
                    clones or unofficial builds of Sone Plays™ without prior written consent.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">3. Termination &amp; Warranty Disclaimer</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Breach of this EULA terminates your usage license automatically. Software is provided &ldquo;AS
                    IS&rdquo; to the fullest extent permitted by law.
                  </p>
                </section>
              </div>
            )}

            {activeTab === 'security' && (
              <div className="space-y-4">
                <div
                  className={`p-4 rounded-2xl border ${
                    isLight
                      ? 'bg-slate-100 border-slate-300 text-slate-900'
                      : 'bg-neutral-900 border-neutral-800 text-neutral-200'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-sm mb-1">
                    <ShieldAlert className="w-4 h-4 text-[#34a853]" />
                    <span>Security, Fair-Play &amp; Repository Protection Docs</span>
                  </div>
                  <p className={`text-xs ${isLight ? 'text-slate-600' : 'text-neutral-400'}`}>
                    Comprehensive documentation protects Sone AI™ and Sone Plays™ across licensing, security disclosure,
                    DMCA enforcement, and fair-play integrity.
                  </p>
                </div>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">1. Security &amp; Vulnerability Disclosure (`SECURITY.md`)</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Do not perform DoS, credential stuffing, or score-tampering tests against live user balances. Report
                    verified security vulnerabilities responsibly to{' '}
                    <span className="font-semibold text-[#34a853]">adebajoadeolu@gmail.com</span>.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">2. Fair-Play &amp; Anti-Cheat (`docs/FAIR_PLAY_ANTI_CHEAT.md`)</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Automated bots, headless farming, localStorage/memory manipulation, and multi-account bonus abuse are
                    prohibited. Suspicious scores or reward claims are subject to audit and forfeiture.
                  </p>
                </section>

                <section className="space-y-1.5">
                  <h3 className="font-bold text-sm">3. DMCA Takedown Policy (`docs/DMCA_TAKEDOWN_POLICY.md`)</h3>
                  <p className={isLight ? 'text-slate-700' : 'text-neutral-300'}>
                    Unauthorized mirrors, rebranded builds, or infringing user submissions are subject to formal DMCA
                    takedown enforcement.
                  </p>
                </section>

                <section
                  className={`p-3.5 rounded-2xl border ${
                    isLight ? 'bg-slate-50 border-slate-200' : 'bg-neutral-900/70 border-neutral-800'
                  }`}
                >
                  <div className="flex items-center gap-2 font-bold text-xs mb-2">
                    <BookOpen className="w-3.5 h-3.5 text-[#34a853]" />
                    <span>Official Protection Documentation Suite</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono">
                    <span>README.md</span>
                    <span>LICENSE</span>
                    <span>COPYRIGHT.md</span>
                    <span>TERMS_OF_USE.md</span>
                    <span>TRADEMARKS.md</span>
                    <span>SECURITY.md</span>
                    <span>docs/PRIVACY_POLICY.md</span>
                    <span>docs/EULA.md</span>
                    <span>docs/DMCA_TAKEDOWN_POLICY.md</span>
                    <span>docs/FAIR_PLAY_ANTI_CHEAT.md</span>
                  </div>
                </section>
              </div>
            )}
          </div>

          {/* Footer Bar */}
          <div
            className={`px-6 py-4 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#121212] border-neutral-800'
            }`}
          >
            <div className="flex items-center gap-2 text-xs">
              <Mail className="w-3.5 h-3.5 text-[#34a853] shrink-0" />
              <span className={isLight ? 'text-slate-600' : 'text-neutral-400'}>
                Rights &amp; Security:{' '}
                <strong className={isLight ? 'text-slate-900' : 'text-neutral-200'}>
                  adebajoadeolu@gmail.com
                </strong>
              </span>
            </div>

            <div className="flex items-center gap-2.5 self-end sm:self-auto">
              {acknowledgedAt ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-[#00875a]/15 text-[#34a853] border border-[#00875a]/30">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Acknowledged ({acknowledgedAt})</span>
                </span>
              ) : (
                <button
                  id="legal-acknowledge-btn"
                  type="button"
                  onClick={handleAcknowledge}
                  className="px-4 py-2 rounded-xl bg-[#00875a] hover:bg-[#00754a] text-white text-xs font-bold shadow-sm transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Acknowledge Terms &amp; IP Notice</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'bg-neutral-900 border-neutral-700 text-neutral-300 hover:text-white hover:bg-neutral-800'
                }`}
              >
                Close
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
