import React from 'react';

// Helper to normalize emoji variation selectors when legacy configs pass emojis
function normalizeToken(token?: string): string {
  if (!token) return 'controller';
  return token.replace(/\uFE0F/g, '').trim();
}

const LEGACY_TO_KEY: Record<string, string> = {
  '\u{1F6F8}': 'saucer',
  '\u{1F6D2}': 'cart',
  '\u{1F9FA}': 'basket',
  '\u{1F9D9}': 'wizard',
  '\u{1F9D9}\u200D\u2642': 'wizard',
  '\u{1F431}': 'cat',
  '\u{1F3CE}': 'racecar',
  '\u{1F916}': 'robot',
  '\u{1F468}\u200D\u{1F373}': 'chef',
  '\u{1F977}': 'ninja',
  '\u{1F680}': 'rocket',
  '\u{1F424}': 'bird',
  '\u{1F426}': 'bird',
  '\u{1F409}': 'dragon',
  '\u{1F432}': 'dragon',
  '\u{1F9B8}': 'hero',
  '\u{1F987}': 'bat',
  '\u{1F47B}': 'ghost',
  '\u{1F985}': 'eagle',
  '\u{1F355}': 'pizza',
  '\u{1F48E}': 'gem',
  '\u{2B50}': 'star',
  '\u{1FA99}': 'coin',
  '\u{1F52E}': 'orb',
  '\u{1F34E}': 'apple',
  '\u{1F369}': 'donut',
  '\u{1F9C0}': 'cheese',
  '\u{1F345}': 'tomato',
  '\u{1F5E1}': 'sword',
  '\u{1F451}': 'crown',
  '\u{1F3C6}': 'trophy',
  '\u{1F4A3}': 'bomb',
  '\u{26A1}': 'bolt',
  '\u{1F480}': 'skull',
  '\u{1F525}': 'flame',
  '\u{1F577}': 'spider',
  '\u{1FAB0}': 'fly',
  '\u{1F47E}': 'alien',
  '\u{1F439}': 'mole',
  '\u{1F9DF}': 'zombie',
  '\u{1F3AF}': 'target',
  '\u{1F383}': 'pumpkin',
  '\u{1F9F1}': 'wall',
  '\u{1F335}': 'cactus',
  '\u{1F5FF}': 'totem',
  '\u{1FAB5}': 'log',
  '\u{1F3F0}': 'castle',
  '\u{1F956}': 'baguette',
  '\u{1F98A}': 'fox',
  '\u{1F43C}': 'panda',
  '\u{1F981}': 'lion',
  '\u{1F438}': 'frog',
  '\u{1F984}': 'unicorn',
  '\u{1F42F}': 'tiger',
  '\u{1F989}': 'owl',
  '\u{1F40D}': 'snake',
  '\u{2753}': 'cardback',
  '\u{1F3AE}': 'controller',
  '\u{1F6E1}': 'shield',
  '\u{1F6F9}': 'skate',
  '\u{1F3C4}': 'surfer',
  '\u{1F3C4}\u200D\u2642': 'surfer',
  '\u{1F3C3}': 'runner',
  '\u{1F3C3}\u200D\u2642': 'runner',
  '\u{1F938}': 'roller',
  '\u{1F938}\u200D\u2642': 'roller',
  '\u{1F3C1}': 'flag',
  '\u{1F6A9}': 'flag',
  '\u{1F36C}': 'candy',
  '\u{1F300}': 'helix',
  '\u{1F3D7}': 'tower',
  '\u{1F699}': 'rally',
  '\u{1F3A1}': 'wheel',
  '\u{1F3B9}': 'piano',
  '\u{2328}': 'keyboard',
  '\u{26BD}': 'soccer',
  '\u{1F354}': 'burger',
  '\u{1F9E9}': 'puzzle',
  '\u{1FAA9}': 'pinball',
  '\u{1F3B1}': 'pinball',
  '\u{1F0CF}': 'cards',
  '\u{1F3C0}': 'basketball',
  '\u{1F483}': 'runway',
  '\u{1F9EE}': 'math',
  '\u{1F9E0}': 'brain',
  '\u{1F528}': 'mallet',
  '\u{1F349}': 'melon',
  '\u{274C}': 'cross',
  '\u{1FAE7}': 'bubble',
  '\u{1F534}': 'disc',
  '\u{1F4AB}': 'orbit',
  '\u{1F522}': 'tiles2048',
  '\u{265F}': 'chess',
  '\u{1F524}': 'wordle',
  '\u{1F331}': 'sprout',
  '\u{1F4B5}': 'cash',
  '\u{1F4B0}': 'cash',
  '\u{1F3C5}': 'medal',
  '\u{1F948}': 'medal',
  '\u{1F949}': 'medal',
  '\u{1F947}': 'trophy',
  '\u{1F31F}': 'star',
  '\u{2728}': 'spark',
  '\u{1F3B5}': 'music',
  '\u{1F338}': 'blossom',
  '\u{1F43A}': 'wolf',
  '\u{1F3F9}': 'bow',
  '\u{1F3A8}': 'palette',
  '\u{2660}': 'spade',
  '\u{1F575}': 'detective',
  '\u{1F579}': 'controller',
  '\u{1F3D3}': 'paddle',
  '\u{1F4A5}': 'flame',
  '\u{1F30C}': 'orbit',
};

export function resolveSpriteKey(token?: string): string {
  const norm = normalizeToken(token);
  if (!norm) return 'controller';
  return LEGACY_TO_KEY[norm] || norm.toLowerCase();
}

export interface SpriteOption {
  id: string;
  label: string;
  category?: 'player' | 'item' | 'hazard' | 'memory';
}

export const PLAYER_SPRITE_OPTIONS: SpriteOption[] = [
  { id: 'saucer', label: 'UFO Saucer' },
  { id: 'rocket', label: 'Star Rocket' },
  { id: 'ninja', label: 'Cyber Ninja' },
  { id: 'wizard', label: 'Arcane Mage' },
  { id: 'chef', label: 'Master Chef' },
  { id: 'robot', label: 'Mecha Bot' },
  { id: 'racecar', label: 'Turbo Racer' },
  { id: 'cat', label: 'Street Cat' },
  { id: 'dragon', label: 'Sky Dragon' },
  { id: 'hero', label: 'Aero Hero' },
  { id: 'bird', label: 'Sky Bird' },
  { id: 'cart', label: 'Supply Cart' },
  { id: 'basket', label: 'Harvest Basket' },
];

export const ITEM_SPRITE_OPTIONS: SpriteOption[] = [
  { id: 'gem', label: 'Crystal Gem' },
  { id: 'star', label: 'Gold Star' },
  { id: 'coin', label: 'Gold Coin' },
  { id: 'crown', label: 'Royal Crown' },
  { id: 'pizza', label: 'Pizza Slice' },
  { id: 'cheese', label: 'Cheese Wedge' },
  { id: 'tomato', label: 'Fresh Tomato' },
  { id: 'apple', label: 'Crisp Apple' },
  { id: 'donut', label: 'Glazed Donut' },
  { id: 'orb', label: 'Energy Orb' },
  { id: 'sword', label: 'Steel Blade' },
  { id: 'trophy', label: 'Gold Cup' },
];

export const HAZARD_SPRITE_OPTIONS: SpriteOption[] = [
  { id: 'bomb', label: 'Iron Bomb' },
  { id: 'bolt', label: 'Shock Bolt' },
  { id: 'skull', label: 'Danger Skull' },
  { id: 'flame', label: 'Inferno' },
  { id: 'spider', label: 'Cyber Spider' },
  { id: 'fly', label: 'Pest Fly' },
  { id: 'alien', label: 'Void Invader' },
  { id: 'zombie', label: 'Gloom Ghoul' },
  { id: 'wall', label: 'Brick Barrier' },
  { id: 'cactus', label: 'Desert Spike' },
  { id: 'castle', label: 'Fortress' },
  { id: 'baguette', label: 'Crust Gate' },
];

export const MEMORY_DECK_PRESETS: Array<{ id: string; label: string; cards: string[]; back: string }> = [
  {
    id: 'critters',
    label: 'Woodland & Mythic',
    cards: ['fox', 'panda', 'lion', 'frog', 'unicorn', 'tiger'],
    back: 'cardback',
  },
  {
    id: 'arcade',
    label: 'Arcade Icons',
    cards: ['rocket', 'gem', 'crown', 'sword', 'bolt', 'trophy'],
    back: 'shield',
  },
  {
    id: 'space',
    label: 'Cosmic Fleet',
    cards: ['saucer', 'alien', 'rocket', 'star', 'orb', 'dragon'],
    back: 'orbit',
  },
];

export const TARGET_SPRITE_OPTIONS: SpriteOption[] = [
  { id: 'alien', label: 'Void Invader' },
  { id: 'mole', label: 'Burrow Mole' },
  { id: 'zombie', label: 'Gloom Ghoul' },
  { id: 'dragon', label: 'Wyvern' },
  { id: 'ninja', label: 'Shadow Rogue' },
  { id: 'target', label: 'Bullseye' },
  { id: 'pumpkin', label: 'Jack-o-Lantern' },
  { id: 'ghost', label: 'Phantom' },
];

export const GameSprite: React.FC<{ token?: string; className?: string }> = ({
  token,
  className = 'w-8 h-8',
}) => {
  const key = resolveSpriteKey(token);

  switch (key) {
    case 'saucer':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="48" rx="18" ry="4" fill="#22D3EE" fillOpacity="0.28" />
          <path d="M18 32C18 21 24 15 32 15C40 15 46 21 46 32H18Z" fill="#67E8F9" stroke="#0891B2" strokeWidth="2.5" />
          <path d="M23 22C25 19 28 18 31 18" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="32" cy="34" rx="26" ry="9" fill="#4F46E5" stroke="#312E81" strokeWidth="2.5" />
          <ellipse cx="32" cy="32" rx="22" ry="5.5" fill="#818CF8" />
          <circle cx="17" cy="34" r="2.6" fill="#FACC15" />
          <circle cx="32" cy="36" r="2.8" fill="#22D3EE" />
          <circle cx="47" cy="34" r="2.6" fill="#FACC15" />
        </svg>
      );

    case 'rocket':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M26 48L32 59L38 48H26Z" fill="#F97316" />
          <path d="M29 48L32 55L35 48H29Z" fill="#FACC15" />
          <path d="M20 35L11 44L22 44L24 38Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          <path d="M44 35L53 44L42 44L40 38Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
          <path d="M32 7C22 16 20 31 22 46H42C44 31 42 16 32 7Z" fill="#F8FAFC" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 7C27 12 24.5 18 24 22H40C39.5 18 37 12 32 7Z" fill="#EF4444" />
          <circle cx="32" cy="30" r="6" fill="#38BDF8" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="30" cy="28.5" r="2" fill="#E0F2FE" />
        </svg>
      );

    case 'ninja':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M45 20L56 16L52 24Z" fill="#EF4444" />
          <path d="M45 23L55 26L48 29Z" fill="#DC2626" />
          <circle cx="32" cy="33" r="20" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M13 24H51V31H13V24Z" fill="#EF4444" />
          <rect x="18" y="29" width="28" height="10" rx="5" fill="#FDE68A" />
          <circle cx="25" cy="34" r="2.6" fill="#0F172A" />
          <circle cx="39" cy="34" r="2.6" fill="#0F172A" />
          <path d="M22 30L28 32" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
          <path d="M42 30L36 32" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'wizard':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 29H50L44 24L35 6L21 24L14 29Z" fill="#4F46E5" stroke="#312E81" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M21 24H43L45 28H19L21 24Z" fill="#FACC15" />
          <circle cx="33" cy="18" r="2.5" fill="#FDE047" />
          <ellipse cx="32" cy="30" rx="22" ry="4" fill="#4338CA" stroke="#312E81" strokeWidth="2" />
          <circle cx="32" cy="40" r="11" fill="#FDE68A" stroke="#92400E" strokeWidth="2" />
          <path d="M21 41C21 51 26 57 32 57C38 57 43 51 43 41C39 44 35 45 32 45C29 45 25 44 21 41Z" fill="#E2E8F0" stroke="#64748B" strokeWidth="2" />
          <circle cx="28" cy="38" r="2" fill="#1E293B" />
          <circle cx="36" cy="38" r="2" fill="#1E293B" />
        </svg>
      );

    case 'chef':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M18 24C13 24 11 19 14 15C16 12 20 11 23 13C26 9 38 9 41 13C44 11 48 12 50 15C53 19 51 24 46 24V31H18V24Z" fill="#FFFFFF" stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="19" y="29" width="26" height="5" fill="#E2E8F0" stroke="#475569" strokeWidth="2" />
          <circle cx="32" cy="43" r="12" fill="#FDBA74" stroke="#9A3412" strokeWidth="2" />
          <circle cx="27.5" cy="41" r="2" fill="#1E293B" />
          <circle cx="36.5" cy="41" r="2" fill="#1E293B" />
          <path d="M24 47C27 45 30 46 32 48C34 46 37 45 40 47" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'robot':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <line x1="32" y1="7" x2="32" y2="16" stroke="#64748B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="7" r="3.5" fill="#22D3EE" />
          <rect x="14" y="16" width="36" height="34" rx="8" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" />
          <rect x="19" y="23" width="26" height="12" rx="4" fill="#0F172A" />
          <circle cx="26" cy="29" r="3" fill="#22D3EE" />
          <circle cx="38" cy="29" r="3" fill="#22D3EE" />
          <rect x="22" y="40" width="20" height="5" rx="2" fill="#E2E8F0" />
          <line x1="27" y1="40" x2="27" y2="45" stroke="#475569" strokeWidth="1.5" />
          <line x1="32" y1="40" x2="32" y2="45" stroke="#475569" strokeWidth="1.5" />
          <line x1="37" y1="40" x2="37" y2="45" stroke="#475569" strokeWidth="1.5" />
          <rect x="8" y="27" width="6" height="12" rx="2" fill="#475569" />
          <rect x="50" y="27" width="6" height="12" rx="2" fill="#475569" />
        </svg>
      );

    case 'racecar':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 36L19 23H42L52 33L56 36V44H8V38L12 36Z" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M21 25H39L45 33H17L21 25Z" fill="#BAE6FD" stroke="#0369A1" strokeWidth="2" />
          <rect x="25" y="36" width="14" height="3" rx="1.5" fill="#FACC15" />
          <circle cx="19" cy="45" r="7" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="19" cy="45" r="3" fill="#CBD5E1" />
          <circle cx="46" cy="45" r="7" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <circle cx="46" cy="45" r="3" fill="#CBD5E1" />
          <path d="M8 31H15L13 24H8V31Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="2" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 28L16 11L27 20H37L48 11L50 28C52 33 52 43 46 49C41 53 23 53 18 49C12 43 12 33 14 28Z" fill="#FB923C" stroke="#9A3412" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M17 24L18 15L24 21Z" fill="#FDBA74" />
          <path d="M47 24L46 15L40 21Z" fill="#FDBA74" />
          <circle cx="24" cy="34" r="3" fill="#0F172A" />
          <circle cx="40" cy="34" r="3" fill="#0F172A" />
          <circle cx="25" cy="33" r="1" fill="#FFFFFF" />
          <circle cx="41" cy="33" r="1" fill="#FFFFFF" />
          <path d="M29 39H35L32 42L29 39Z" fill="#F43F5E" />
          <path d="M27 44C29 46 31 45 32 43C33 45 35 46 37 44" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="10" y1="37" x2="18" y2="38" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="10" y1="42" x2="18" y2="41" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="54" y1="37" x2="46" y2="38" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
          <line x1="54" y1="42" x2="46" y2="41" stroke="#7C2D12" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'cart':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M8 16H16L22 41H49L55 22H18" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M19 22H53L48 39H22L19 22Z" fill="#0284C7" fillOpacity="0.3" stroke="#7DD3FC" strokeWidth="2" />
          <circle cx="25" cy="49" r="5" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
          <circle cx="46" cy="49" r="5" fill="#FACC15" stroke="#78350F" strokeWidth="2" />
        </svg>
      );

    case 'basket':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M20 26L28 13M44 26L36 13" stroke="#92400E" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M12 26H52L46 50H18L12 26Z" fill="#D97706" stroke="#78350F" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="9" y="23" width="46" height="6" rx="3" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <line x1="22" y1="30" x2="24" y2="49" stroke="#92400E" strokeWidth="2" />
          <line x1="32" y1="30" x2="32" y2="49" stroke="#92400E" strokeWidth="2" />
          <line x1="42" y1="30" x2="40" y2="49" stroke="#92400E" strokeWidth="2" />
        </svg>
      );

    case 'bird':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="30" cy="34" rx="18" ry="15" fill="#FACC15" stroke="#A16207" strokeWidth="2.5" />
          <ellipse cx="26" cy="38" rx="9" ry="7" fill="#FEF08A" />
          <path d="M46 31L57 35L46 39V31Z" fill="#F97316" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="38" cy="28" r="5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          <circle cx="39.5" cy="28" r="2.2" fill="#0F172A" />
          <path d="M16 30C12 25 22 21 28 26" fill="#FDE047" stroke="#A16207" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'dragon':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M16 20L10 10L24 16L30 8L34 18L44 12L42 23" fill="#F59E0B" stroke="#78350F" strokeWidth="2" strokeLinejoin="round" />
          <path d="M15 24C15 18 22 15 32 15C44 15 51 22 52 31C52 38 46 43 38 43H27C19 43 15 35 15 24Z" fill="#10B981" stroke="#065F46" strokeWidth="2.5" />
          <path d="M22 43L18 54H38L42 43" fill="#34D399" stroke="#065F46" strokeWidth="2" />
          <circle cx="37" cy="26" r="4" fill="#FEF08A" stroke="#065F46" strokeWidth="2" />
          <ellipse cx="38" cy="26" rx="1.2" ry="2.5" fill="#0F172A" />
          <path d="M47 34C51 34 55 36 56 38C53 40 49 40 46 38" fill="#EF4444" />
        </svg>
      );

    case 'hero':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M10 38L24 26L40 26L54 38L46 50H18L10 38Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
          <circle cx="32" cy="26" r="13" fill="#3B82F6" stroke="#1D4ED8" strokeWidth="2.5" />
          <path d="M20 24L32 28L44 24V29L32 33L20 29V24Z" fill="#FACC15" />
          <circle cx="27" cy="26" r="2" fill="#FFFFFF" />
          <circle cx="37" cy="26" r="2" fill="#FFFFFF" />
          <path d="M26 40L32 34L38 40L32 47L26 40Z" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
        </svg>
      );

    case 'bat':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M6 26C12 20 20 23 24 29L26 20L30 25H34L38 20L40 29C44 23 52 20 58 26C54 35 48 41 42 40L36 46H28L22 40C16 41 10 35 6 26Z" fill="#6D28D9" stroke="#2E1065" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="28" cy="31" r="2.3" fill="#FDE047" />
          <circle cx="36" cy="31" r="2.3" fill="#FDE047" />
          <path d="M29 37L31 40M35 37L33 40" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'ghost':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M15 31C15 19 22 11 32 11C42 11 49 19 49 31V51L42 45L36 52L32 46L28 52L22 45L15 51V31Z" fill="#F1F5F9" stroke="#64748B" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="26" cy="28" r="3.5" fill="#0F172A" />
          <circle cx="38" cy="28" r="3.5" fill="#0F172A" />
          <ellipse cx="32" cy="37" rx="4" ry="5" fill="#334155" />
        </svg>
      );

    case 'eagle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M8 24C16 18 24 22 28 28L32 16L36 28C40 22 48 18 56 24C50 34 44 39 38 39L32 50L26 39C20 39 14 34 8 24Z" fill="#78350F" stroke="#451A03" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="32" cy="25" r="8" fill="#FFFFFF" stroke="#451A03" strokeWidth="2" />
          <path d="M29 27L35 27L32 33L29 27Z" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
          <circle cx="29" cy="24" r="1.6" fill="#0F172A" />
          <circle cx="35" cy="24" r="1.6" fill="#0F172A" />
        </svg>
      );

    case 'gem':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M19 14H45L55 27L32 53L9 27L19 14Z" fill="#06B6D4" stroke="#0E7490" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M19 14L25 27L32 14L39 27L45 14" fill="#67E8F9" />
          <path d="M9 27H55L32 53L9 27Z" fill="#22D3EE" fillOpacity="0.65" />
          <path d="M25 27H39L32 53L25 27Z" fill="#A5F3FC" fillOpacity="0.7" />
        </svg>
      );

    case 'star':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 7L39.5 22.4L56.5 24.9L44.2 36.8L47.1 53.7L32 45.7L16.9 53.7L19.8 36.8L7.5 24.9L24.5 22.4L32 7Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 12L37 24L49 26L32 32V12Z" fill="#FEF08A" fillOpacity="0.7" />
        </svg>
      );

    case 'coin':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#F59E0B" stroke="#B45309" strokeWidth="3" />
          <circle cx="32" cy="32" r="16" fill="#FACC15" stroke="#D97706" strokeWidth="2" />
          <path d="M32 21V43M27 26C27 24 29 23 32 23C35 23 37 24.5 37 26.5C37 29.5 27 29.5 27 33C27 35 29 37 32 37C35 37 37 35.5 37 33.5" stroke="#92400E" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'orb':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="13" fill="#C4B5FD" fillOpacity="0.45" />
          <ellipse cx="25" cy="23" rx="6" ry="3.5" transform="rotate(-30 25 23)" fill="#FFFFFF" fillOpacity="0.8" />
          <circle cx="38" cy="40" r="2.5" fill="#DDD6FE" />
        </svg>
      );

    case 'crown':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M10 47L8 21L21 31L32 14L43 31L56 21L54 47H10Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="10" y="47" width="44" height="6" rx="2" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <circle cx="32" cy="12" r="3" fill="#EF4444" />
          <circle cx="8" cy="19" r="2.5" fill="#38BDF8" />
          <circle cx="56" cy="19" r="2.5" fill="#38BDF8" />
          <circle cx="32" cy="37" r="4" fill="#EF4444" />
        </svg>
      );

    case 'trophy':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M17 16H10C10 26 14 31 20 32M47 16H54C54 26 50 31 44 32" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M18 12H46V27C46 36 40 42 32 42C24 42 18 36 18 27V12Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" />
          <path d="M29 42H35V50H29V42Z" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="21" y="50" width="22" height="6" rx="2" fill="#B45309" />
          <path d="M24 18V27" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'pizza':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 16C25 10 39 10 52 16L32 54L12 16Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M11 16C24 10 40 10 53 16L49 22C38 17 26 17 15 22L11 16Z" fill="#D97706" stroke="#92400E" strokeWidth="2" />
          <circle cx="28" cy="28" r="4" fill="#EF4444" />
          <circle cx="38" cy="31" r="3.5" fill="#EF4444" />
          <circle cx="31" cy="40" r="3.5" fill="#EF4444" />
        </svg>
      );

    case 'cheese':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M10 35L44 15L54 27V47H10V35Z" fill="#FACC15" stroke="#B45309" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M10 35H54L44 15L10 35Z" fill="#FEF08A" />
          <circle cx="24" cy="41" r="3.5" fill="#D97706" />
          <circle cx="38" cy="39" r="4.5" fill="#D97706" />
          <circle cx="47" cy="43" r="2.5" fill="#D97706" />
        </svg>
      );

    case 'tomato':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="35" r="19" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
          <path d="M23 19L32 23L41 19L36 14L32 18L28 14L23 19Z" fill="#22C55E" stroke="#15803D" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="24" cy="29" rx="4" ry="2.5" transform="rotate(-25 24 29)" fill="#FCA5A5" />
        </svg>
      );

    case 'apple':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 19C26 16 14 20 14 34C14 47 22 54 28 54C30 54 31 53 32 53C33 53 34 54 36 54C42 54 50 47 50 34C50 20 38 16 32 19Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
          <path d="M32 19V11" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
          <path d="M33 13C38 10 44 12 45 17C40 19 35 18 33 13Z" fill="#22C55E" stroke="#15803D" strokeWidth="1.5" />
          <ellipse cx="22" cy="30" rx="3" ry="6" transform="rotate(15 22 30)" fill="#FCA5A5" fillOpacity="0.65" />
        </svg>
      );

    case 'donut':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="33" r="21" fill="#F59E0B" stroke="#92400E" strokeWidth="2.5" />
          <path d="M13 30C15 19 23 13 32 13C41 13 49 19 51 30C47 33 43 30 39 33C35 36 30 31 25 34C21 37 16 34 13 30Z" fill="#F472B6" />
          <circle cx="32" cy="33" r="7" fill="#0F172A" stroke="#92400E" strokeWidth="2.5" />
          <line x1="22" y1="21" x2="26" y2="23" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="39" y1="20" x2="42" y2="24" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="29" y1="18" x2="33" y2="19" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'sword':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M48 10L54 16L27 43L21 37L48 10Z" fill="#E2E8F0" stroke="#475569" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M48 10L51 13L25 39L22 36L48 10Z" fill="#FFFFFF" />
          <path d="M16 33L31 48L28 51L13 36L16 33Z" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
          <path d="M19 45L12 52" stroke="#78350F" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="11" cy="53" r="3" fill="#FACC15" stroke="#92400E" strokeWidth="1.5" />
        </svg>
      );

    case 'bomb':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M40 18C43 13 48 13 51 15" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
          <path d="M52 10L54 14L58 14L55 17L56 21L52 18L48 20L50 16L47 13L51 13L52 10Z" fill="#EF4444" />
          <rect x="33" y="15" width="9" height="6" rx="2" transform="rotate(25 33 15)" fill="#475569" stroke="#0F172A" strokeWidth="2" />
          <circle cx="29" cy="37" r="18" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <ellipse cx="22" cy="30" rx="4.5" ry="3" transform="rotate(-30 22 30)" fill="#64748B" />
        </svg>
      );

    case 'bolt':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M36 7L14 35H30L25 57L50 28H33L36 7Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M34 14L20 33H32L29 48L43 30H31L34 14Z" fill="#FEF08A" />
        </svg>
      );

    case 'skull':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 29C14 17 22 10 32 10C42 10 50 17 50 29C50 36 46 40 43 43V51H21V43C18 40 14 36 14 29Z" fill="#F1F5F9" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="25" cy="29" r="5" fill="#0F172A" />
          <circle cx="39" cy="29" r="5" fill="#0F172A" />
          <path d="M30 38L32 34L34 38H30Z" fill="#0F172A" />
          <line x1="27" y1="45" x2="27" y2="51" stroke="#334155" strokeWidth="2" />
          <line x1="32" y1="45" x2="32" y2="51" stroke="#334155" strokeWidth="2" />
          <line x1="37" y1="45" x2="37" y2="51" stroke="#334155" strokeWidth="2" />
        </svg>
      );

    case 'flame':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M33 8C34 17 44 21 46 31C48 41 42 54 32 54C21 54 15 44 17 34C18 28 22 24 23 20C25 23 26 26 27 28C27 19 29 12 33 8Z" fill="#F97316" stroke="#C2410C" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 25C36 31 39 36 38 42C37 47 35 50 31 50C27 50 24 46 25 40C25 35 29 31 32 25Z" fill="#FACC15" />
        </svg>
      );

    case 'spider':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M22 27L10 18M22 33L8 34M23 39L11 49M42 27L54 18M42 33L56 34M41 39L53 49" stroke="#334155" strokeWidth="3" strokeLinecap="round" />
          <circle cx="32" cy="39" r="11" fill="#1E293B" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="32" cy="24" r="7" fill="#334155" stroke="#0F172A" strokeWidth="2" />
          <circle cx="29" cy="22" r="2" fill="#EF4444" />
          <circle cx="35" cy="22" r="2" fill="#EF4444" />
        </svg>
      );

    case 'fly':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="22" cy="25" rx="11" ry="6" transform="rotate(-25 22 25)" fill="#BAE6FD" fillOpacity="0.8" stroke="#0284C7" strokeWidth="2" />
          <ellipse cx="42" cy="25" rx="11" ry="6" transform="rotate(25 42 25)" fill="#BAE6FD" fillOpacity="0.8" stroke="#0284C7" strokeWidth="2" />
          <ellipse cx="32" cy="37" rx="9" ry="13" fill="#334155" stroke="#0F172A" strokeWidth="2.5" />
          <circle cx="28" cy="26" r="4" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
          <circle cx="36" cy="26" r="4" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );

    case 'alien':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M18 12L24 20M46 12L40 20" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
          <rect x="14" y="20" width="36" height="26" rx="10" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
          <path d="M18 46V53M27 46V53M37 46V53M46 46V53" stroke="#15803D" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="24" cy="32" rx="4.5" ry="6" fill="#0F172A" />
          <ellipse cx="40" cy="32" rx="4.5" ry="6" fill="#0F172A" />
          <circle cx="25" cy="30" r="1.5" fill="#FFFFFF" />
          <circle cx="41" cy="30" r="1.5" fill="#FFFFFF" />
          <path d="M27 41H37" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'mole':
      return <MoleSprite className={className} />;

    case 'zombie':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="15" y="13" width="34" height="38" rx="10" fill="#84CC16" stroke="#3F6212" strokeWidth="2.5" />
          <path d="M21 26C21 24 27 24 27 28C27 30 21 30 21 26Z" fill="#FEF08A" stroke="#0F172A" strokeWidth="2" />
          <circle cx="39" cy="27" r="4" fill="#FEF08A" stroke="#0F172A" strokeWidth="2" />
          <circle cx="39" cy="27" r="1.5" fill="#DC2626" />
          <rect x="22" y="38" width="20" height="7" rx="3" fill="#3F6212" />
          <rect x="26" y="38" width="4" height="4" fill="#FFFFFF" />
          <rect x="34" y="41" width="4" height="4" fill="#FFFFFF" />
          <path d="M19 19L29 22" stroke="#3F6212" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'target':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#FFFFFF" stroke="#DC2626" strokeWidth="5" />
          <circle cx="32" cy="32" r="14" fill="#FFFFFF" stroke="#DC2626" strokeWidth="5" />
          <circle cx="32" cy="32" r="5.5" fill="#DC2626" />
        </svg>
      );

    case 'pumpkin':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M30 11H35L33 19H29L30 11Z" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <ellipse cx="32" cy="35" rx="22" ry="17" fill="#F97316" stroke="#9A3412" strokeWidth="2.5" />
          <ellipse cx="32" cy="35" rx="11" ry="17" fill="#FB923C" stroke="#C2410C" strokeWidth="1.5" />
          <path d="M21 31L26 27L27 33L21 31Z" fill="#FEF08A" />
          <path d="M43 31L38 27L37 33L43 31Z" fill="#FEF08A" />
          <path d="M22 41L27 45L32 41L37 45L42 41" stroke="#FEF08A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'wall':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="14" width="44" height="36" rx="4" fill="#B91C1C" stroke="#450A0A" strokeWidth="2.5" />
          <line x1="10" y1="26" x2="54" y2="26" stroke="#FCA5A5" strokeWidth="2" />
          <line x1="10" y1="38" x2="54" y2="38" stroke="#FCA5A5" strokeWidth="2" />
          <line x1="32" y1="14" x2="32" y2="26" stroke="#FCA5A5" strokeWidth="2" />
          <line x1="21" y1="26" x2="21" y2="38" stroke="#FCA5A5" strokeWidth="2" />
          <line x1="43" y1="26" x2="43" y2="38" stroke="#FCA5A5" strokeWidth="2" />
          <line x1="32" y1="38" x2="32" y2="50" stroke="#FCA5A5" strokeWidth="2" />
        </svg>
      );

    case 'cactus':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="26" y="11" width="12" height="43" rx="6" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
          <path d="M26 32H17C14 32 13 30 13 27V21C13 18 19 18 19 21V26H26" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
          <path d="M38 27H47C50 27 51 25 51 22V17C51 14 45 14 45 17V21H38" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
          <line x1="32" y1="18" x2="32" y2="48" stroke="#15803D" strokeWidth="2" strokeDasharray="3 4" />
        </svg>
      );

    case 'totem':
    case 'log':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="18" y="11" width="28" height="42" rx="6" fill="#78716C" stroke="#292524" strokeWidth="2.5" />
          <path d="M22 22H42M24 34H40" stroke="#292524" strokeWidth="3" strokeLinecap="round" />
          <circle cx="26" cy="27" r="2.5" fill="#FACC15" />
          <circle cx="38" cy="27" r="2.5" fill="#FACC15" />
          <rect x="24" y="40" width="16" height="6" rx="2" fill="#292524" />
        </svg>
      );

    case 'castle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 20H18V26H24V20H30V26H34V20H40V26H46V20H52V52H12V20Z" fill="#94A3B8" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M25 52V39C25 35 28 32 32 32C36 32 39 35 39 39V52H25Z" fill="#78350F" stroke="#334155" strokeWidth="2" />
          <rect x="18" y="30" width="4" height="7" rx="1" fill="#1E293B" />
          <rect x="42" y="30" width="4" height="7" rx="1" fill="#1E293B" />
        </svg>
      );

    case 'baguette':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="22" width="44" height="20" rx="10" transform="rotate(-20 32 32)" fill="#F59E0B" stroke="#92400E" strokeWidth="2.5" />
          <path d="M22 27L27 33M32 23L37 29M42 20L46 25" stroke="#92400E" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'fox':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M13 24L16 11L27 20H37L48 11L51 24C51 37 42 49 32 52C22 49 13 37 13 24Z" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M14 31C20 33 25 40 32 51C22 48 15 39 14 31Z" fill="#FFF7ED" />
          <path d="M50 31C44 33 39 40 32 51C42 48 49 39 50 31Z" fill="#FFF7ED" />
          <circle cx="24" cy="30" r="2.8" fill="#0F172A" />
          <circle cx="40" cy="30" r="2.8" fill="#0F172A" />
          <circle cx="32" cy="49" r="3.5" fill="#0F172A" />
        </svg>
      );

    case 'panda':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="17" cy="18" r="7" fill="#0F172A" />
          <circle cx="47" cy="18" r="7" fill="#0F172A" />
          <circle cx="32" cy="34" r="20" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2.5" />
          <ellipse cx="23" cy="31" rx="5.5" ry="7" transform="rotate(15 23 31)" fill="#0F172A" />
          <ellipse cx="41" cy="31" rx="5.5" ry="7" transform="rotate(-15 41 31)" fill="#0F172A" />
          <circle cx="24" cy="30" r="2" fill="#FFFFFF" />
          <circle cx="40" cy="30" r="2" fill="#FFFFFF" />
          <ellipse cx="32" cy="40" rx="4" ry="2.5" fill="#0F172A" />
        </svg>
      );

    case 'lion':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="33" r="23" fill="#B45309" stroke="#78350F" strokeWidth="2.5" strokeDasharray="7 3" />
          <circle cx="32" cy="33" r="15" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
          <circle cx="26" cy="30" r="2.5" fill="#0F172A" />
          <circle cx="38" cy="30" r="2.5" fill="#0F172A" />
          <path d="M29 36H35L32 39L29 36Z" fill="#78350F" />
          <path d="M27 42C29 44 35 44 37 42" stroke="#78350F" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );

    case 'frog':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="21" cy="21" r="8" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
          <circle cx="43" cy="21" r="8" fill="#4ADE80" stroke="#15803D" strokeWidth="2.5" />
          <ellipse cx="32" cy="37" rx="22" ry="15" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" />
          <circle cx="21" cy="21" r="3.5" fill="#FFFFFF" />
          <circle cx="43" cy="21" r="3.5" fill="#FFFFFF" />
          <circle cx="21" cy="21" r="1.8" fill="#0F172A" />
          <circle cx="43" cy="21" r="1.8" fill="#0F172A" />
          <path d="M20 39C26 44 38 44 44 39" stroke="#14532D" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'unicorn':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 6L37 22H27L32 6Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
          <path d="M16 26C16 20 23 17 32 17C41 17 48 20 48 26C48 39 42 50 32 52C22 50 16 39 16 26Z" fill="#F8FAFC" stroke="#7C3AED" strokeWidth="2.5" />
          <path d="M18 22C22 15 30 16 34 20" stroke="#EC4899" strokeWidth="4" strokeLinecap="round" />
          <circle cx="25" cy="31" r="2.5" fill="#4C1D95" />
          <circle cx="39" cy="31" r="2.5" fill="#4C1D95" />
          <ellipse cx="32" cy="43" rx="9" ry="6" fill="#FBCFE8" />
        </svg>
      );

    case 'tiger':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="17" cy="18" r="6" fill="#F97316" stroke="#7C2D12" strokeWidth="2" />
          <circle cx="47" cy="18" r="6" fill="#F97316" stroke="#7C2D12" strokeWidth="2" />
          <circle cx="32" cy="34" r="19" fill="#FB923C" stroke="#7C2D12" strokeWidth="2.5" />
          <path d="M32 16V24M24 18L27 23M40 18L37 23M14 34H20M44 34H50" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <circle cx="25" cy="31" r="2.6" fill="#0F172A" />
          <circle cx="39" cy="31" r="2.6" fill="#0F172A" />
          <path d="M29 38H35L32 41L29 38Z" fill="#7C2D12" />
        </svg>
      );

    case 'cardback':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="10" fill="#312E81" stroke="#818CF8" strokeWidth="2.5" />
          <path d="M32 17L47 32L32 47L17 32L32 17Z" fill="#4F46E5" stroke="#A5B4FC" strokeWidth="2" />
          <circle cx="32" cy="32" r="5" fill="#C7D2FE" />
        </svg>
      );

    case 'shield':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 8L52 16V31C52 44 43 52 32 56C21 52 12 44 12 31V16L32 8Z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 14V49" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M18 28H46" stroke="#BAE6FD" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'orbit':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="32" rx="24" ry="10" transform="rotate(-25 32 32)" stroke="#38BDF8" strokeWidth="3" />
          <circle cx="32" cy="32" r="10" fill="#6366F1" stroke="#E0E7FF" strokeWidth="2" />
          <circle cx="49" cy="21" r="4" fill="#FACC15" />
        </svg>
      );

    case 'flag':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <line x1="18" y1="10" x2="18" y2="54" stroke="#E2E8F0" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 12L50 20L20 32V12Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );

    case 'owl':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M16 14L24 20H40L48 14L46 28C49 36 45 50 32 52C19 50 15 36 18 28L16 14Z" fill="#78350F" stroke="#451A03" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="24" cy="29" r="7" fill="#FEF3C7" stroke="#451A03" strokeWidth="2" />
          <circle cx="40" cy="29" r="7" fill="#FEF3C7" stroke="#451A03" strokeWidth="2" />
          <circle cx="24" cy="29" r="3" fill="#0F172A" />
          <circle cx="40" cy="29" r="3" fill="#0F172A" />
          <path d="M29 34H35L32 40L29 34Z" fill="#F59E0B" stroke="#92400E" strokeWidth="1.5" />
        </svg>
      );

    case 'snake':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 45C14 35 28 37 28 26C28 16 42 16 48 22" stroke="#22C55E" strokeWidth="10" strokeLinecap="round" />
          <circle cx="48" cy="22" r="7" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <circle cx="50" cy="20" r="1.8" fill="#FEF08A" />
          <path d="M54 24L59 23M54 25L58 28" stroke="#EF4444" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );

    case 'puzzle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 20H26C26 15 38 15 38 20H50V32C55 32 55 42 50 42V52H14V20Z" fill="#10B981" stroke="#065F46" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="32" cy="34" r="5" fill="#A7F3D0" />
        </svg>
      );

    case 'cards':
    case 'spade':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="14" y="10" width="36" height="44" rx="6" fill="#F8FAFC" stroke="#334155" strokeWidth="2.5" />
          <path d="M32 19C26 26 22 30 22 35C22 38.5 25 41 28 41C30 41 31 40 32 38C33 40 34 41 36 41C39 41 42 38.5 42 35C42 30 38 26 32 19Z" fill="#0F172A" />
          <path d="M29 39L32 45L35 39H29Z" fill="#0F172A" />
        </svg>
      );

    case 'basketball':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" />
          <line x1="11" y1="32" x2="53" y2="32" stroke="#431407" strokeWidth="2.5" />
          <line x1="32" y1="11" x2="32" y2="53" stroke="#431407" strokeWidth="2.5" />
          <path d="M18 17C24 25 24 39 18 47M46 17C40 25 40 39 46 47" stroke="#431407" strokeWidth="2.2" />
        </svg>
      );

    case 'bubble':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="23" cy="24" r="11" fill="#EC4899" stroke="#9D174D" strokeWidth="2" />
          <circle cx="42" cy="23" r="10" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <circle cx="32" cy="42" r="11" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <circle cx="20" cy="20" r="3" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="39" cy="19" r="2.8" fill="#FFFFFF" fillOpacity="0.65" />
        </svg>
      );

    case 'helix':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="44" rx="22" ry="8" fill="#EC4899" stroke="#831843" strokeWidth="2" />
          <ellipse cx="32" cy="33" rx="22" ry="8" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="2" />
          <rect x="28" y="12" width="8" height="36" rx="4" fill="#E2E8F0" />
          <circle cx="20" cy="20" r="6" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
        </svg>
      );

    case 'blossom':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="18" r="9" fill="#F472B6" />
          <circle cx="45" cy="28" r="9" fill="#F472B6" />
          <circle cx="40" cy="43" r="9" fill="#F472B6" />
          <circle cx="24" cy="43" r="9" fill="#F472B6" />
          <circle cx="19" cy="28" r="9" fill="#F472B6" />
          <circle cx="32" cy="32" r="8" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
        </svg>
      );

    case 'wolf':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 25L18 10L28 19H36L46 10L50 25C50 38 42 49 32 52C22 49 14 38 14 25Z" fill="#64748B" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 33L32 50L42 33H22Z" fill="#E2E8F0" />
          <circle cx="24" cy="29" r="2.8" fill="#FACC15" />
          <circle cx="40" cy="29" r="2.8" fill="#FACC15" />
          <circle cx="32" cy="46" r="3.5" fill="#0F172A" />
        </svg>
      );

    case 'bow':
    case 'detective':
    case 'paddle':
    case 'palette':
    case 'spark':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 8L37 27L56 32L37 37L32 56L27 37L8 32L27 27L32 8Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );

    case 'surfer':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M8 46C16 40 24 50 32 45C40 40 48 50 56 44" stroke="#38BDF8" strokeWidth="4" strokeLinecap="round" />
          <path d="M16 41L48 31L52 35L20 45L16 41Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="33" cy="21" r="6" fill="#FDE68A" stroke="#0F172A" strokeWidth="2" />
          <path d="M27 28L36 27L39 37H29L27 28Z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );

    case 'user':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#334155" stroke="#64748B" strokeWidth="2.5" />
          <circle cx="32" cy="24" r="9" fill="#E2E8F0" />
          <path d="M16 49C18 40 24 36 32 36C40 36 46 40 48 49" fill="#CBD5E1" />
        </svg>
      );

    case 'controller':
    default:
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M18 20H46C52 20 56 26 55 34L53 45C52 48 48 50 45 47L39 40H25L19 47C16 50 12 48 11 45L9 34C8 26 12 20 18 20Z" fill="#6366F1" stroke="#312E81" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M19 26V34M15 30H23" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <circle cx="44" cy="27" r="2.5" fill="#FACC15" />
          <circle cx="48" cy="32" r="2.5" fill="#22D3EE" />
          <circle cx="40" cy="32" r="2.5" fill="#F472B6" />
        </svg>
      );
  }
};

// Candy Crush vector shapes (distinct silhouettes & colors)
export type CandyId = 'strawberry' | 'sapphire' | 'lemon' | 'grape' | 'tangerine' | 'lime';

export const CANDY_IDS: CandyId[] = ['strawberry', 'sapphire', 'lemon', 'grape', 'tangerine', 'lime'];

export const CandySprite: React.FC<{ type: CandyId; className?: string }> = ({
  type,
  className = 'w-8 h-8',
}) => {
  switch (type) {
    case 'strawberry':
      // Ruby wrapped bonbon
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M6 18L13 24L6 30V18Z" fill="#FB7185" stroke="#9F1239" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M42 18L35 24L42 30V18Z" fill="#FB7185" stroke="#9F1239" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="12" y="13" width="24" height="22" rx="9" fill="#F43F5E" stroke="#9F1239" strokeWidth="2" />
          <path d="M17 17H27" stroke="#FDA4AF" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'sapphire':
      // Blue faceted diamond
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 6L41 24L24 42L7 24L24 6Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 12L33 24L24 36L15 24L24 12Z" fill="#BAE6FD" fillOpacity="0.65" />
          <path d="M24 6L33 24H15L24 6Z" fill="#E0F2FE" fillOpacity="0.45" />
        </svg>
      );
    case 'lemon':
      // Golden citrus drop with starburst highlight
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <circle cx="24" cy="24" r="16" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
          <path d="M24 11L27 21L37 24L27 27L24 37L21 27L11 24L21 21L24 11Z" fill="#FEF9C3" />
        </svg>
      );
    case 'grape':
      // Royal purple cluster
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 12V7M24 9C28 7 31 9 31 12" stroke="#4ADE80" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="19" cy="20" r="6" fill="#A855F7" stroke="#581C87" strokeWidth="1.8" />
          <circle cx="29" cy="20" r="6" fill="#9333EA" stroke="#581C87" strokeWidth="1.8" />
          <circle cx="16" cy="29" r="6" fill="#9333EA" stroke="#581C87" strokeWidth="1.8" />
          <circle cx="32" cy="29" r="6" fill="#7E22CE" stroke="#581C87" strokeWidth="1.8" />
          <circle cx="24" cy="28" r="6" fill="#C084FC" stroke="#581C87" strokeWidth="1.8" />
          <circle cx="24" cy="36" r="5.5" fill="#9333EA" stroke="#581C87" strokeWidth="1.8" />
        </svg>
      );
    case 'tangerine':
      // Tangerine hexagon candy
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 7L39 15.5V32.5L24 41L9 32.5V15.5L24 7Z" fill="#FB923C" stroke="#9A3412" strokeWidth="2" strokeLinejoin="round" />
          <path d="M24 12L34 18V30L24 36L14 30V18L24 12Z" fill="#FDBA74" fillOpacity="0.6" />
          <circle cx="24" cy="24" r="4" fill="#FFF7ED" />
        </svg>
      );
    case 'lime':
    default:
      // Emerald star candy
      return (
        <svg viewBox="0 0 48 48" className={className} fill="none" aria-hidden="true">
          <path d="M24 7L29 17.5L40.5 19L32 27L34 38.5L24 33L14 38.5L16 27L7.5 19L19 17.5L24 7Z" fill="#22C55E" stroke="#14532D" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="24" r="4.5" fill="#BBF7D0" />
        </svg>
      );
  }
};

export type FruitType = 'watermelon' | 'banana' | 'strawberry' | 'pineapple' | 'orange' | 'apple' | 'bomb';

export const FruitSprite: React.FC<{ type: FruitType; sliced?: boolean; className?: string }> = ({
  type,
  sliced = false,
  className = 'w-14 h-14',
}) => {
  if (type === 'bomb') {
    return <GameSprite token="bomb" className={className} />;
  }

  switch (type) {
    case 'watermelon':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          {sliced ? (
            <>
              <path d="M8 26C8 42 20 50 34 50C46 50 56 41 56 26H8Z" fill="#16A34A" stroke="#14532D" strokeWidth="2.5" />
              <path d="M12 26C12 38 22 45 34 45C43 45 52 38 52 26H12Z" fill="#EF4444" />
              <circle cx="23" cy="33" r="1.8" fill="#0F172A" />
              <circle cx="32" cy="37" r="1.8" fill="#0F172A" />
              <circle cx="41" cy="33" r="1.8" fill="#0F172A" />
            </>
          ) : (
            <>
              <circle cx="32" cy="32" r="21" fill="#16A34A" stroke="#14532D" strokeWidth="2.5" />
              <path d="M22 14C26 24 26 40 22 50M32 11C35 23 35 41 32 53M42 14C39 24 39 40 42 50" stroke="#14532D" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </svg>
      );
    case 'banana':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 42C24 49 44 42 50 18L44 14C37 32 23 38 14 36L14 42Z" fill="#FACC15" stroke="#A16207" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M48 16L52 13" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'strawberry':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M18 23C18 17 46 17 46 23C46 37 37 52 32 52C27 52 18 37 18 23Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2.5" />
          <path d="M22 19L32 24L42 19L37 13L32 17L27 13L22 19Z" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <circle cx="27" cy="30" r="1.5" fill="#FEF08A" />
          <circle cx="37" cy="30" r="1.5" fill="#FEF08A" />
          <circle cx="32" cy="37" r="1.5" fill="#FEF08A" />
          <circle cx="28" cy="43" r="1.5" fill="#FEF08A" />
          <circle cx="36" cy="43" r="1.5" fill="#FEF08A" />
        </svg>
      );
    case 'pineapple':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M24 22L20 10L29 18L32 8L35 18L44 10L40 22" fill="#22C55E" stroke="#14532D" strokeWidth="2" strokeLinejoin="round" />
          <ellipse cx="32" cy="39" rx="14" ry="17" fill="#F59E0B" stroke="#92400E" strokeWidth="2.5" />
          <path d="M23 28L41 46M20 37L35 52M41 28L23 46M44 37L29 52" stroke="#B45309" strokeWidth="1.8" />
        </svg>
      );
    case 'orange':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="34" r="19" fill="#F97316" stroke="#9A3412" strokeWidth="2.5" />
          <path d="M32 15C36 10 42 11 43 16C38 18 35 17 32 15Z" fill="#22C55E" stroke="#14532D" strokeWidth="1.5" />
          <circle cx="24" cy="27" r="3" fill="#FDBA74" />
        </svg>
      );
    case 'apple':
    default:
      return <GameSprite token="apple" className={className} />;
  }
};

export const MoleSprite: React.FC<{ golden?: boolean; whacked?: boolean; className?: string }> = ({
  golden = false,
  whacked = false,
  className = 'w-14 h-14',
}) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
    {golden && (
      <path d="M22 14L20 6L28 11L32 4L36 11L44 6L42 14H22Z" fill="#FACC15" stroke="#B45309" strokeWidth="2" strokeLinejoin="round" />
    )}
    <path
      d="M15 54V33C15 21 22 14 32 14C42 14 49 21 49 33V54H15Z"
      fill={golden ? '#F59E0B' : '#92400E'}
      stroke={golden ? '#78350F' : '#451A03'}
      strokeWidth="2.5"
    />
    <ellipse cx="32" cy="40" rx="11" ry="9" fill={golden ? '#FEF08A' : '#FDE68A'} />
    <ellipse cx="32" cy="36" rx="4.5" ry="3" fill="#F43F5E" stroke="#881337" strokeWidth="1.5" />
    {whacked ? (
      <>
        <path d="M21 26L27 30M27 26L21 30" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M37 26L43 30M43 26L37 30" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="20" cy="14" r="2.5" fill="#FACC15" />
        <circle cx="44" cy="14" r="2.5" fill="#FACC15" />
      </>
    ) : (
      <>
        <circle cx="24" cy="27" r="3" fill="#0F172A" />
        <circle cx="40" cy="27" r="3" fill="#0F172A" />
        <circle cx="25" cy="26" r="1" fill="#FFFFFF" />
        <circle cx="41" cy="26" r="1" fill="#FFFFFF" />
      </>
    )}
    <line x1="16" y1="36" x2="23" y2="37" stroke="#451A03" strokeWidth="1.8" strokeLinecap="round" />
    <line x1="48" y1="36" x2="41" y2="37" stroke="#451A03" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const EXPANDED_ARTWORK_TOKENS = [
  'rocket', 'saucer', 'racecar', 'dragon', 'sword', 'gem', 'crown', 'orb',
  'ninja', 'robot', 'castle', 'target', 'wizard', 'cat', 'wolf', 'eagle',
  'bolt', 'shield', 'frog', 'panda', 'fox', 'lion', 'unicorn', 'tiger',
  'owl', 'snake', 'puzzle', 'basketball', 'bubble', 'helix', 'surfer',
  'flame', 'star', 'trophy', 'alien', 'bird',
];

function hashGameIdToken(gameId?: string): string {
  if (!gameId) return 'controller';
  let h = 2166136261;
  for (let i = 0; i < gameId.length; i++) {
    h ^= gameId.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return EXPANDED_ARTWORK_TOKENS[(h >>> 0) % EXPANDED_ARTWORK_TOKENS.length];
}

// Universal Artwork Icon for every game in GAMES_CATALOG + custom games
export const GameArtworkIcon: React.FC<{
  gameId?: string;
  engine?: string;
  customToken?: string;
  className?: string;
}> = ({ gameId, engine, customToken, className = 'w-10 h-10' }) => {
  if (customToken) {
    return <GameSprite token={customToken} className={className} />;
  }
  if (engine) {
    switch (engine) {
      case 'catcher':
        return <GameSprite token="saucer" className={className} />;
      case 'flappy':
        return <GameSprite token="rocket" className={className} />;
      case 'whack':
        return <GameSprite token="target" className={className} />;
      case 'memory':
        return <GameSprite token="cardback" className={className} />;
      case 'quiz':
        return <GameSprite token="orb" className={className} />;
    }
  }

  switch (gameId) {
    case 'subway-surfers':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="14" y="10" width="36" height="36" rx="9" fill="#0284C7" stroke="#E0F2FE" strokeWidth="2.5" />
          <rect x="20" y="16" width="24" height="14" rx="4" fill="#0F172A" />
          <circle cx="22" cy="38" r="3" fill="#FACC15" />
          <circle cx="42" cy="38" r="3" fill="#FACC15" />
          <path d="M10 52H54" stroke="#FACC15" strokeWidth="4" strokeLinecap="round" />
          <path d="M20 46L14 56M44 46L50 56" stroke="#94A3B8" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'candy-crush':
    case 'match-3':
      return <CandySprite type="strawberry" className={className} />;

    case 'helix-jump':
    case 'color-bounce':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <ellipse cx="32" cy="44" rx="22" ry="8" fill="#EC4899" stroke="#831843" strokeWidth="2" />
          <ellipse cx="32" cy="33" rx="22" ry="8" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="2" />
          <rect x="28" y="12" width="8" height="36" rx="4" fill="#E2E8F0" />
          <circle cx="20" cy="20" r="6" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
        </svg>
      );

    case 'stack-tower':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 43L32 51L52 43L32 35L12 43Z" fill="#3B82F6" stroke="#1E3A8A" strokeWidth="2" />
          <path d="M14 33L32 40L50 33L32 26L14 33Z" fill="#06B6D4" stroke="#164E63" strokeWidth="2" />
          <path d="M18 23L32 29L46 23L32 17L18 23Z" fill="#22D3EE" stroke="#155E75" strokeWidth="2" />
          <path d="M22 14L32 18L42 14L32 10L22 14Z" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
        </svg>
      );

    case 'hill-climb':
    case 'asphalt-drift':
      return <GameSprite token="racecar" className={className} />;

    case 'angry-slingshot':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 54V32M32 32L18 16M32 32L46 16" stroke="#92400E" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="21" r="9" fill="#EF4444" stroke="#7F1D1D" strokeWidth="2" />
          <circle cx="35" cy="19" r="2" fill="#FFFFFF" />
          <path d="M18 16L32 23L46 16" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'sone-snake':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M14 44C14 34 28 36 28 26C28 16 42 16 48 22" stroke="#22C55E" strokeWidth="10" strokeLinecap="round" />
          <circle cx="48" cy="22" r="7" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <circle cx="50" cy="20" r="1.8" fill="#FEF08A" />
          <circle cx="48" cy="44" r="6" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
        </svg>
      );

    case 'orbit-tap':
    case 'gravity-lander':
      return <GameSprite token="orbit" className={className} />;

    case 'sone-2048':
    case 'sliding-puzzle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#1E293B" stroke="#475569" strokeWidth="2.5" />
          <rect x="13" y="13" width="17" height="17" rx="4" fill="#F59E0B" />
          <rect x="34" y="13" width="17" height="17" rx="4" fill="#3B82F6" />
          <rect x="13" y="34" width="17" height="17" rx="4" fill="#10B981" />
          <rect x="34" y="34" width="17" height="17" rx="4" fill="#FACC15" />
        </svg>
      );

    case 'minesweeper':
      return <GameSprite token="bomb" className={className} />;

    case 'brick-breaker':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="12" width="13" height="8" rx="2" fill="#EF4444" />
          <rect x="25.5" y="12" width="13" height="8" rx="2" fill="#F59E0B" />
          <rect x="41" y="12" width="13" height="8" rx="2" fill="#22C55E" />
          <rect x="10" y="23" width="13" height="8" rx="2" fill="#3B82F6" />
          <rect x="41" y="23" width="13" height="8" rx="2" fill="#A855F7" />
          <circle cx="32" cy="36" r="5" fill="#F8FAFC" />
          <rect x="16" y="48" width="32" height="7" rx="3.5" fill="#22D3EE" />
        </svg>
      );

    case 'sone-chess':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M22 50H42L39 42H25L22 50Z" fill="#E2E8F0" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M26 42C26 33 24 27 29 22L24 21L26 14L33 16L36 12C41 16 42 25 38 42H26Z" fill="#F8FAFC" stroke="#334155" strokeWidth="2.5" strokeLinejoin="round" />
          <rect x="16" y="50" width="32" height="5" rx="2" fill="#475569" />
        </svg>
      );

    case 'sone-wordle':
    case 'speed-typer':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="18" width="14" height="28" rx="4" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <rect x="25" y="18" width="14" height="28" rx="4" fill="#EAB308" stroke="#854D0E" strokeWidth="2" />
          <rect x="42" y="18" width="14" height="28" rx="4" fill="#475569" stroke="#1E293B" strokeWidth="2" />
          <path d="M12 26L15 38L18 26M29 26H35M32 26V38" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'sone-flappy':
    case 'jetpack-runner':
      return <GameSprite token="bird" className={className} />;

    case 'galaxy-defender':
      return <GameSprite token="rocket" className={className} />;

    case 'dress-up-star':
      return <GameSprite token="crown" className={className} />;

    case 'speed-math':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
          <path d="M18 24H28M23 19V29" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 24H46" stroke="#F472B6" strokeWidth="3" strokeLinecap="round" />
          <path d="M19 37L27 45M27 37L19 45" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          <path d="M36 39H46M36 44H46" stroke="#4ADE80" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'memory-match':
    case 'solitaire':
      return <GameSprite token="cardback" className={className} />;

    case 'whack-a-mole':
      return <MoleSprite className={className} />;

    case 'simon-pattern':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M32 10A22 22 0 0 0 10 32H25A7 7 0 0 1 32 25V10Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2" />
          <path d="M32 10A22 22 0 0 1 54 32H39A7 7 0 0 0 32 25V10Z" fill="#22C55E" stroke="#0F172A" strokeWidth="2" />
          <path d="M10 32A22 22 0 0 0 32 54V39A7 7 0 0 1 25 32H10Z" fill="#FACC15" stroke="#0F172A" strokeWidth="2" />
          <path d="M54 32A22 22 0 0 1 32 54V39A7 7 0 0 0 39 32H54Z" fill="#3B82F6" stroke="#0F172A" strokeWidth="2" />
          <circle cx="32" cy="32" r="7" fill="#1E293B" />
        </svg>
      );

    case 'knife-throw':
      return <GameSprite token="sword" className={className} />;

    case 'fruit-ninja':
      return <FruitSprite type="watermelon" sliced className={className} />;

    case 'neon-tictactoe':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <line x1="25" y1="10" x2="25" y2="54" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <line x1="39" y1="10" x2="39" y2="54" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <line x1="10" y1="25" x2="54" y2="25" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <line x1="10" y1="39" x2="54" y2="39" stroke="#475569" strokeWidth="3" strokeLinecap="round" />
          <path d="M13 13L21 21M21 13L13 21" stroke="#22D3EE" strokeWidth="3" strokeLinecap="round" />
          <circle cx="47" cy="47" r="4.5" stroke="#F472B6" strokeWidth="3" />
        </svg>
      );

    case 'bubble-popit':
    case 'bubble-shooter':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="22" cy="22" r="10" fill="#EC4899" stroke="#9D174D" strokeWidth="2" />
          <circle cx="42" cy="22" r="10" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <circle cx="22" cy="42" r="10" fill="#FACC15" stroke="#A16207" strokeWidth="2" />
          <circle cx="42" cy="42" r="10" fill="#4ADE80" stroke="#15803D" strokeWidth="2" />
          <circle cx="19" cy="19" r="3" fill="#FFFFFF" fillOpacity="0.6" />
          <circle cx="39" cy="19" r="3" fill="#FFFFFF" fillOpacity="0.6" />
        </svg>
      );

    case 'connect-four':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="12" width="48" height="40" rx="6" fill="#2563EB" stroke="#1E3A8A" strokeWidth="2.5" />
          <circle cx="20" cy="24" r="5" fill="#EF4444" />
          <circle cx="32" cy="24" r="5" fill="#FACC15" />
          <circle cx="44" cy="24" r="5" fill="#0F172A" />
          <circle cx="20" cy="39" r="5" fill="#FACC15" />
          <circle cx="32" cy="39" r="5" fill="#EF4444" />
          <circle cx="44" cy="39" r="5" fill="#EF4444" />
        </svg>
      );

    case 'quiz-trivia':
      return <GameSprite token="orb" className={className} />;

    case 'rhythm-tiles':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="10" width="44" height="44" rx="10" fill="#1E1B4B" stroke="#818CF8" strokeWidth="2.5" />
          <path d="M26 40V20L44 16V36" stroke="#22D3EE" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="22" cy="41" r="5" fill="#EC4899" />
          <circle cx="40" cy="37" r="5" fill="#22D3EE" />
        </svg>
      );

    case 'penalty-kick':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          <path d="M32 23L39 28L36 36H28L25 28L32 23Z" fill="#0F172A" />
          <path d="M32 11V23M48 25L39 28M42 47L36 36M22 47L28 36M16 25L25 28" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );

    case 'burger-stack':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 28C12 18 20 13 32 13C44 13 52 18 52 28H12Z" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
          <path d="M10 32C16 30 22 34 28 32C34 30 40 34 46 32C50 31 53 32 54 33" stroke="#22C55E" strokeWidth="4" strokeLinecap="round" />
          <rect x="11" y="36" width="42" height="7" rx="3.5" fill="#78350F" />
          <path d="M13 44H51V49C51 51 49 52 47 52H17C15 52 13 51 13 49V44Z" fill="#F59E0B" stroke="#92400E" strokeWidth="2" />
        </svg>
      );

    case 'darts-bullseye':
      return <GameSprite token="target" className={className} />;

    case 'pixel-crosser':
      return <GameSprite token="frog" className={className} />;

    case 'basketball-hoops':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="21" fill="#EA580C" stroke="#7C2D12" strokeWidth="2.5" />
          <line x1="11" y1="32" x2="53" y2="32" stroke="#431407" strokeWidth="2.5" />
          <line x1="32" y1="11" x2="32" y2="53" stroke="#431407" strokeWidth="2.5" />
          <path d="M18 17C24 25 24 39 18 47M46 17C40 25 40 39 46 47" stroke="#431407" strokeWidth="2.2" />
        </svg>
      );

    case 'bottle-flip':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="27" y="9" width="10" height="7" rx="2" fill="#38BDF8" stroke="#0369A1" strokeWidth="2" />
          <path d="M24 22L27 16H37L40 22V50C40 53 38 55 35 55H29C26 55 24 53 24 50V22Z" fill="#BAE6FD" stroke="#0284C7" strokeWidth="2.5" />
          <rect x="25" y="34" width="14" height="16" rx="2" fill="#0EA5E9" fillOpacity="0.65" />
          <rect x="24" y="25" width="16" height="6" fill="#0369A1" />
        </svg>
      );

    case 'temple-run':
      return <GameSprite token="totem" className={className} />;

    case 'cut-rope':
      return <GameSprite token="frog" className={className} />;

    case 'plants-zombies':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="24" r="14" fill="#FACC15" stroke="#CA8A04" strokeWidth="2.5" />
          <circle cx="32" cy="24" r="8" fill="#92400E" />
          <path d="M32 38V54" stroke="#16A34A" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M32 45C24 41 19 44 19 49C25 50 30 48 32 45Z" fill="#22C55E" />
          <path d="M32 45C40 41 45 44 45 49C39 50 34 48 32 45Z" fill="#22C55E" />
        </svg>
      );

    case 'clash-royale':
      return <GameSprite token="crown" className={className} />;

    case 'brawl-stars':
      return <GameSprite token="star" className={className} />;

    case 'pubg-survival':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M12 28C12 16 21 10 32 10C43 10 52 16 52 28H12Z" fill="#F97316" stroke="#9A3412" strokeWidth="2.5" />
          <path d="M14 28L30 48M50 28L34 48M32 28V46" stroke="#CBD5E1" strokeWidth="2" />
          <rect x="26" y="47" width="12" height="9" rx="2" fill="#475569" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );

    case 'geometry-dash':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="13" y="13" width="38" height="38" rx="6" fill="#22C55E" stroke="#14532D" strokeWidth="2.5" />
          <rect x="21" y="23" width="7" height="7" rx="1.5" fill="#0F172A" />
          <rect x="36" y="23" width="7" height="7" rx="1.5" fill="#0F172A" />
          <rect x="21" y="37" width="22" height="5" rx="2" fill="#0F172A" />
        </svg>
      );

    case 'talking-tom':
      return <GameSprite token="cat" className={className} />;

    case 'tower-defense':
      return <GameSprite token="castle" className={className} />;

    case 'pinball-arcade':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="#1E293B" stroke="#F59E0B" strokeWidth="3" />
          <circle cx="24" cy="24" r="5" fill="#EF4444" />
          <circle cx="40" cy="24" r="5" fill="#22D3EE" />
          <circle cx="32" cy="39" r="6" fill="#E2E8F0" />
        </svg>
      );

    default:
      return <GameSprite token={hashGameIdToken(gameId)} className={className} />;
  }
};
