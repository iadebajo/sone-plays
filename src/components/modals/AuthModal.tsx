import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Gamepad2,
  ShieldCheck,
  Dices,
  Gift,
  Zap,
} from 'lucide-react';
import { useGame } from '../../context/GameContext';
import { GameSprite } from '../games/GameSprites';
import { openLegalModal } from './LegalModal';

const AVATAR_SELECTIONS = ['controller', 'alien', 'rocket', 'bolt', 'fox', 'crown', 'target', 'dragon', 'gem', 'flame', 'shield', 'trophy'];

const RANDOM_TAG_PREFIXES = ['Neon', 'Pixel', 'Cyber', 'Apex', 'Hyper', 'Sonic', 'Vortex', 'Shadow', 'Quantum', 'Glitch'];
const RANDOM_TAG_SUFFIXES = ['Gamer', 'Knight', 'Striker', 'Pilot', 'Ninja', 'Racer', 'Master', 'Hunter', 'Blade', 'Zero'];

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    authModalTab,
    closeAuthModal,
    openAuthModal,
    login,
    signup,
    loginWithGoogle,
    loginAsGuest,
    savedAccounts,
  } = useGame();

  const [activeTab, setActiveTab] = useState<'login' | 'signup'>(authModalTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [gamerTag, setGamerTag] = useState('');
  const [selectedAvatar, setSelectedAvatar] = useState('controller');
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthModalOpen) {
      setActiveTab(authModalTab);
      setErrorMessage('');
      setPassword('');
      setConfirmPassword('');
    }
  }, [isAuthModalOpen, authModalTab]);

  if (!isAuthModalOpen) return null;

  const generateRandomTag = () => {
    const pre = RANDOM_TAG_PREFIXES[Math.floor(Math.random() * RANDOM_TAG_PREFIXES.length)];
    const suf = RANDOM_TAG_SUFFIXES[Math.floor(Math.random() * RANDOM_TAG_SUFFIXES.length)];
    const num = Math.floor(Math.random() * 900) + 100;
    setGamerTag(`${pre}${suf}#${num}`);
    setErrorMessage('');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    setTimeout(() => {
      const res = login(email, password);
      setIsSubmitting(false);
      if (!res.success) {
        setErrorMessage(res.message || 'Login failed. Please check your credentials.');
      }
    }, 300);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!agreeTerms) {
      setErrorMessage('Please accept the terms of service to create your account.');
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);

    setTimeout(() => {
      const res = signup({
        email,
        gamerTag: gamerTag.trim() || `Player#${Math.floor(1000 + Math.random() * 9000)}`,
        password,
        avatar: selectedAvatar,
      });
      setIsSubmitting(false);
      if (!res.success) {
        setErrorMessage(res.message || 'Sign-up failed. Please try again.');
      }
    }, 400);
  };

  const handleQuickDemoLogin = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('password123');
    setErrorMessage('');
    const res = login(demoEmail, 'password123');
    if (!res.success) {
      setErrorMessage(res.message || 'Quick login failed.');
    }
  };

  return (
    <AnimatePresence>
      <div
        id="auth-modal-overlay"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto"
        onClick={closeAuthModal}
      >
        <motion.div
          id="auth-modal-dialog"
          initial={{ opacity: 0, scale: 0.95, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 16 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="relative w-full max-w-md bg-[#181818] border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden my-auto"
          onClick={e => e.stopPropagation()}
        >
          {/* Top Brand Banner */}
          <div className="relative bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 border-b border-neutral-800/80 px-6 py-5">
            <button
              id="auth-modal-close-btn"
              onClick={closeAuthModal}
              className="absolute top-4 right-4 p-2 text-neutral-400 hover:text-white rounded-xl hover:bg-neutral-800/60 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#00875a] flex items-center justify-center text-white shadow-lg shadow-[#00875a]/20">
                <Gamepad2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-white tracking-tight">Sone Plays Gamer Pass</h2>
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#00875a]/20 text-[#34a853] border border-[#00875a]/30">
                    Play to Earn
                  </span>
                </div>
                <p className="text-xs text-neutral-400">Sync rewards, unlock achievements, and cash out real balance</p>
              </div>
            </div>

            {/* Tab switchers */}
            <div className="mt-4 flex bg-neutral-950/80 p-1 rounded-xl border border-neutral-800">
              <button
                id="auth-tab-login-btn"
                type="button"
                onClick={() => {
                  setActiveTab('login');
                  setErrorMessage('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${
                  activeTab === 'login'
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                Log In
              </button>
              <button
                id="auth-tab-signup-btn"
                type="button"
                onClick={() => {
                  setActiveTab('signup');
                  setErrorMessage('');
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
                  activeTab === 'signup'
                    ? 'bg-[#00875a] text-white shadow-sm shadow-[#00875a]/20'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <span>Create Account</span>
                <span className="text-[10px] bg-amber-400 text-black font-bold px-1.5 py-0.2 rounded-full">
                  +$2 Bonus
                </span>
              </button>
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {/* Quick 1-Tap Google Button */}
            <button
              id="auth-google-login-btn"
              type="button"
              onClick={loginWithGoogle}
              className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800/90 border border-neutral-700/80 text-white font-medium text-xs sm:text-sm transition-all shadow-sm active:scale-[0.99]"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google Play Games</span>
            </button>

            {/* Divider */}
            <div className="flex items-center gap-3 text-xs text-neutral-500">
              <div className="flex-1 h-px bg-neutral-800" />
              <span>or with credentials</span>
              <div className="flex-1 h-px bg-neutral-800" />
            </div>

            {/* Error Message Box */}
            {errorMessage && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3 rounded-xl bg-red-950/40 border border-red-800/60 text-red-300 text-xs flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 shrink-0 text-red-400 mt-0.5" />
                <span>{errorMessage}</span>
              </motion.div>
            )}

            {/* ===================== LOG IN FORM ===================== */}
            {activeTab === 'login' && (
              <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Email Address or Gamer Tag
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="login-email-input"
                      type="text"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="playerone@gmail.com or SonePlayerOne"
                      className="w-full pl-9 pr-3 py-2.5 bg-neutral-900 border border-neutral-700/80 rounded-xl text-neutral-100 placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-[#00875a] focus:ring-1 focus:ring-[#00875a]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-neutral-300">Password</label>
                    <button
                      type="button"
                      onClick={() => setPassword('password123')}
                      className="text-[11px] text-[#34a853] hover:underline"
                    >
                      Use default password
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                      <Lock className="w-4 h-4" />
                    </div>
                    <input
                      id="login-password-input"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-10 py-2.5 bg-neutral-900 border border-neutral-700/80 rounded-xl text-neutral-100 placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-[#00875a] focus:ring-1 focus:ring-[#00875a]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-200"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-neutral-400 pt-1">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="rounded bg-neutral-900 border-neutral-700 text-[#00875a] focus:ring-0 w-3.5 h-3.5"
                    />
                    <span>Remember on this device</span>
                  </label>
                  <span className="text-neutral-500 text-[11px]">Instant cloud sync</span>
                </div>

                <button
                  id="login-submit-btn"
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white font-semibold text-xs sm:text-sm transition-all shadow-md shadow-[#00875a]/20 flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Signing in...</span>
                  ) : (
                    <>
                      <span>Log In to Sone Plays</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

                {/* Quick 1-Click Demo Accounts */}
                <div className="pt-2 border-t border-neutral-800/60">
                  <p className="text-[11px] font-semibold text-neutral-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Quick Test Demo Accounts</span>
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickDemoLogin('playerone@gmail.com')}
                      className="p-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left transition-colors flex items-center gap-2.5 group"
                    >
                      <GameSprite token="controller" className="w-6 h-6 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate group-hover:text-[#34a853]">
                          SonePlayerOne
                        </div>
                        <div className="text-[10px] text-neutral-400">$6.45 • Lv. 2</div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickDemoLogin('retroqueen@gmail.com')}
                      className="p-2.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left transition-colors flex items-center gap-2.5 group"
                    >
                      <GameSprite token="alien" className="w-6 h-6 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate group-hover:text-[#34a853]">
                          RetroArcadeQueen
                        </div>
                        <div className="text-[10px] text-neutral-400">$18.20 • Lv. 5</div>
                      </div>
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* ===================== SIGN UP FORM ===================== */}
            {activeTab === 'signup' && (
              <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                {/* Welcome Bonus Callout */}
                <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-950/40 via-neutral-900 to-amber-950/30 border border-[#00875a]/30 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-amber-400/20 text-amber-400 flex items-center justify-center shrink-0">
                    <Gift className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <span>Instant Welcome Reward</span>
                      <span className="text-[10px] font-bold text-amber-300 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/30">
                        +$2.00 Cash + 500 Coins
                      </span>
                    </div>
                    <div className="text-[11px] text-neutral-400">
                      Deposited straight into your reward wallet upon registration!
                    </div>
                  </div>
                </div>

                {/* Gamer Tag with Generator */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-medium text-neutral-300">Gamer Tag (Username)</label>
                    <button
                      type="button"
                      onClick={generateRandomTag}
                      className="text-[11px] text-[#34a853] hover:text-[#34a853]/80 flex items-center gap-1"
                    >
                      <Dices className="w-3.5 h-3.5" />
                      <span>Randomize</span>
                    </button>
                  </div>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-tag-input"
                      type="text"
                      required
                      value={gamerTag}
                      onChange={e => setGamerTag(e.target.value)}
                      placeholder="e.g. ApexStriker#404"
                      className="w-full pl-9 pr-3 py-2.5 bg-neutral-900 border border-neutral-700/80 rounded-xl text-neutral-100 placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-[#00875a] focus:ring-1 focus:ring-[#00875a]"
                    />
                  </div>
                </div>

                {/* Avatar Picker */}
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Choose Your Gamer Avatar
                  </label>
                  <div className="flex flex-wrap gap-2 p-2 bg-neutral-900/80 rounded-xl border border-neutral-800">
                    {AVATAR_SELECTIONS.map(avatar => (
                      <button
                        key={avatar}
                        type="button"
                        onClick={() => setSelectedAvatar(avatar)}
                        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-transform ${
                          selectedAvatar === avatar
                            ? 'bg-[#00875a] text-white scale-110 shadow-md shadow-[#00875a]/30'
                            : 'bg-neutral-800/60 hover:bg-neutral-800 hover:scale-105'
                        }`}
                      >
                        <GameSprite token={avatar} className="w-6 h-6" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Email Address */}
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-1.5">Email Address</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                      <Mail className="w-4 h-4" />
                    </div>
                    <input
                      id="signup-email-input"
                      type="email"
                      required
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="youremail@example.com"
                      className="w-full pl-9 pr-3 py-2.5 bg-neutral-900 border border-neutral-700/80 rounded-xl text-neutral-100 placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-[#00875a] focus:ring-1 focus:ring-[#00875a]"
                    />
                  </div>
                </div>

                {/* Password & Confirm */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-medium text-neutral-300 mb-1.5">Password</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        id="signup-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        className="w-full pl-9 pr-3 py-2.5 bg-neutral-900 border border-neutral-700/80 rounded-xl text-neutral-100 placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-[#00875a] focus:ring-1 focus:ring-[#00875a]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-neutral-300 mb-1.5">Confirm</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-500">
                        <Lock className="w-4 h-4" />
                      </div>
                      <input
                        id="signup-confirm-password-input"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={confirmPassword}
                        onChange={e => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full pl-9 pr-3 py-2.5 bg-neutral-900 border border-neutral-700/80 rounded-xl text-neutral-100 placeholder-neutral-500 text-xs sm:text-sm focus:outline-none focus:border-[#00875a] focus:ring-1 focus:ring-[#00875a]"
                      />
                    </div>
                  </div>
                </div>

                {/* Terms Checkbox */}
                <div className="pt-1">
                  <label className="flex items-start gap-2 cursor-pointer text-xs text-neutral-400">
                    <input
                      type="checkbox"
                      checked={agreeTerms}
                      onChange={e => setAgreeTerms(e.target.checked)}
                      className="mt-0.5 rounded bg-neutral-900 border-neutral-700 text-[#00875a] focus:ring-0 w-3.5 h-3.5"
                    />
                    <span className="leading-relaxed">
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('terms');
                        }}
                        className="text-[#34a853] hover:underline font-semibold"
                      >
                        Terms of Use
                      </button>
                      ,{' '}
                      <button
                        type="button"
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('copyright');
                        }}
                        className="text-[#34a853] hover:underline font-semibold"
                      >
                        Copyright Notice
                      </button>
                      , and{' '}
                      <button
                        type="button"
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('trademark');
                        }}
                        className="text-[#34a853] hover:underline font-semibold"
                      >
                        Trademark Policy
                      </button>
                      ,{' '}
                      <button
                        type="button"
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('privacy');
                        }}
                        className="text-[#34a853] hover:underline font-semibold"
                      >
                        Privacy Policy
                      </button>
                      , and{' '}
                      <button
                        type="button"
                        onClick={e => {
                          e.preventDefault();
                          e.stopPropagation();
                          openLegalModal('eula');
                        }}
                        className="text-[#34a853] hover:underline font-semibold"
                      >
                        EULA
                      </button>
                      , and confirm I am 13+ years old. No purchase required.
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <button
                  id="signup-submit-btn"
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#00875a] hover:bg-[#00875a]/90 text-white font-semibold text-xs sm:text-sm transition-all shadow-md shadow-[#00875a]/25 flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <span>Creating Account...</span>
                  ) : (
                    <>
                      <span>Claim +$2.00 Bonus & Register</span>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                    </>
                  )}
                </button>
              </form>
            )}

            {/* Bottom Actions: Guest Option & IP Notice */}
            <div className="pt-3 border-t border-neutral-800 text-center space-y-2">
              <button
                type="button"
                onClick={loginAsGuest}
                className="text-xs text-neutral-400 hover:text-neutral-200 transition-colors"
              >
                Or <span className="underline font-medium">Continue as Guest Player</span> (play instantly without account)
              </button>
              <div className="text-[11px] text-neutral-500">
                Copyright © 2026 Sone AI™ · Sone Plays™ · All Rights Reserved ·{' '}
                <button
                  type="button"
                  onClick={() => openLegalModal('security')}
                  className="text-neutral-400 hover:text-white underline"
                >
                  Legal, Privacy &amp; Protection Docs
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
