import { GameCategory, GameItem } from '../types';

interface CategoryBlueprint {
  category: GameCategory;
  prefixes: string[];
  cores: string[];
  suffixes: string[];
  subtitles: string[];
  descriptions: string[];
  instructions: string[];
  actionVerbs: string[];
  iconNames: string[];
  palettes: Array<{ theme: string; accent: string; bg: string }>;
}

const BLUEPRINTS: CategoryBlueprint[] = [
  {
    category: 'Action',
    prefixes: [
      'Hyper', 'Shadow', 'Cyber', 'Apex', 'Titan', 'Phantom', 'Crimson', 'Nova',
      'Vortex', 'Blaze', 'Omega', 'Quantum', 'Iron', 'Storm', 'Night', 'Solar',
      'Rogue', 'Velocity', 'Turbo', 'Zero', 'Ultra', 'Cobalt', 'Obsidian', 'Sonic',
      'Astral', 'Fury', 'Strike', 'Pulse',
    ],
    cores: [
      'Runner', 'Blaster', 'Striker', 'Raider', 'Vanguard', 'Slayer', 'Breaker', 'Dash',
      'Guardian', 'Ranger', 'Jumper', 'Brawler', 'Chaser', 'Phantom', 'Drifter',
    ],
    suffixes: [
      '3D', 'Zero', 'Reloaded', 'Legends', 'Overdrive', 'Unleashed', 'Prime', 'Arena',
      'Evolution', 'Max', 'Blitz', 'Odyssey', 'Extreme', 'DX', 'Horizon', 'X',
      'II', 'III', 'Turbo', 'Rush', 'Remix', 'Infinity', 'Showdown', 'Edge',
    ],
    subtitles: [
      '3D High-Speed Reflex Arena',
      'Nonstop 3D Action Combat',
      'Precision Dodge & Strike 3D',
      'Turbo Obstacle Dash Challenge',
    ],
    descriptions: [
      'Sprint through dynamic 3D hazard corridors, chain aerial combos, and defeat relentless arena waves in zero-latency browser 3D.',
      'Master split-second 3D dodges, unleash kinetic power bursts, and climb the global action bounty rankings.',
      'Navigate shifting 3D battlegrounds with responsive directional controls and collect glowing overdrive multipliers.',
    ],
    instructions: [
      'Tap action triggers or press Space/Arrows to dodge and strike 3D targets.',
      'Chain rapid hits within the combo window to boost your score multiplier.',
      'Survive all waves and collect bonus orbs for extra cash bounties.',
    ],
    actionVerbs: ['Strike Combo', 'Turbo Dash', 'Laser Blast', 'Aero Dodge'],
    iconNames: ['Zap', 'Flame', 'Swords', 'Rocket'],
    palettes: [
      { theme: '#dc2626', accent: '#f97316', bg: 'linear-gradient(135deg, #450a0a 0%, #991b1b 50%, #dc2626 100%)' },
      { theme: '#00875a', accent: '#34a853', bg: 'linear-gradient(135deg, #064e3b 0%, #047857 50%, #10b981 100%)' },
      { theme: '#7c3aed', accent: '#c084fc', bg: 'linear-gradient(135deg, #2e1065 0%, #5b21b6 50%, #7c3aed 100%)' },
      { theme: '#ea580c', accent: '#facc15', bg: 'linear-gradient(135deg, #431407 0%, #9a3412 50%, #ea580c 100%)' },
    ],
  },
  {
    category: 'Arcade',
    prefixes: [
      'Neon', 'Prism', 'Starlight', 'Laser', 'Galaxy', 'Chroma', 'Pulse', 'Kinetic',
      'Meteor', 'Astro', 'Lumina', 'Electro', 'Magma', 'Radiant', 'Volt', 'Orbital',
      'Spectrum', 'Flash', 'Comet', 'Sonic', 'Spark', 'Hyper', 'Zenith', 'Plasma',
      'Arcade', 'Dyno', 'Mirage', 'Vector',
    ],
    cores: [
      'Hopper', 'Bounce', 'Spinner', 'Orbiter', 'Crusher', 'Flipper', 'Jumper', 'Tower',
      'Drop', 'Pulse', 'Circuit', 'Slicer', 'Popper', 'Blitzer', 'Cascade',
    ],
    suffixes: [
      '3D', 'Fever', 'Rush', 'DX', 'Party', 'Mania', 'World', 'Ultra',
      'Blast', 'Zero', 'Max', 'Deluxe', 'Master', 'Pro', 'Plus', 'HD',
      'Turbo', 'Zone', 'Remix', 'V2', 'Star', 'Fusion', 'Peak', 'Loop',
    ],
    subtitles: [
      'Instant 3D Reflex Score Attack',
      'Fast-Paced 3D Arcade Action',
      'Endless Combo 3D Stage',
      'Vibrant 3D Skill Challenge',
    ],
    descriptions: [
      'Time every bounce, flip, and burst in crisp 3D arcade stages engineered for addictive one-more-try score chases.',
      'Rack up massive combo chains across glowing 3D platforms while dodging sudden speed shifts and traps.',
      'Easy to pick up in seconds with deep 3D timing mastery for leaderboard champions.',
    ],
    instructions: [
      'Click, tap, or press Space at peak rhythm moments for perfect combos.',
      'Avoid red hazard blocks and maintain your streak multiplier.',
      'Reach milestone scores before the clock expires to unlock rewards.',
    ],
    actionVerbs: ['Tap Pulse', 'Bounce Combo', 'Burst Core', 'Chain Flip'],
    iconNames: ['Gamepad2', 'Sparkles', 'Zap', 'Target'],
    palettes: [
      { theme: '#0891b2', accent: '#22d3ee', bg: 'linear-gradient(135deg, #083344 0%, #0e7490 50%, #06b6d4 100%)' },
      { theme: '#db2777', accent: '#f472b6', bg: 'linear-gradient(135deg, #500724 0%, #9d174d 50%, #ec4899 100%)' },
      { theme: '#4f46e5', accent: '#818cf8', bg: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 50%, #6366f1 100%)' },
      { theme: '#0d9488', accent: '#2dd4bf', bg: 'linear-gradient(135deg, #042f2e 0%, #115e59 50%, #14b8a6 100%)' },
    ],
  },
  {
    category: 'Puzzle',
    prefixes: [
      'Crystal', 'Logic', 'Mind', 'Prism', 'Emerald', 'Cubic', 'Rune', 'Cipher',
      'Hexa', 'Quantum', 'Zen', 'Golden', 'Sapphire', 'Amber', 'Tetra', 'Chrono',
      'Mosaic', 'Mystic', 'Vertex', 'Arcane', 'Mirror', 'Tactile', 'Poly', 'Grid',
      'Silver', 'Origami', 'Labyrinth', 'Bright',
    ],
    cores: [
      'Cube', 'Matrix', 'Tiles', 'Gems', 'Shift', 'Slide', 'Cascade', 'Solver',
      'Blocks', 'Vault', 'Link', 'Sort', 'Bridge', 'Sphere', 'Mesh',
    ],
    suffixes: [
      '3D', 'Quest', 'Saga', 'Master', 'Pro', 'Challenge', 'Deluxe', 'Zen',
      'Genius', 'Lab', 'Studio', 'Odyssey', 'Unlimited', 'Prime', 'HD', 'Classic',
      '100', 'IQ', 'Twist', 'DX', 'Horizon', 'Craft', 'Mix', 'Plus',
    ],
    subtitles: [
      'Spatial 3D Brain Teaser',
      'Tactile 3D Logic Grid',
      'Gem & Tile 3D Match Challenge',
      'Precision Sequence 3D Puzzle',
    ],
    descriptions: [
      'Rotate, slide, and align luminous 3D puzzle pieces to solve escalating spatial challenges and earn brain-power bounties.',
      'Combine tactical foresight with crisp 3D board feedback to clear cascades in minimal moves.',
      'A soothing yet deeply rewarding 3D logic experience crafted for daily mental sharpness.',
    ],
    instructions: [
      'Inspect the 3D board layout and tap or slide tiles into sequence.',
      'Plan multi-step alignments to trigger high-value chain bonuses.',
      'Complete puzzles quickly for time-bonus cash and XP.',
    ],
    actionVerbs: ['Solve Node', 'Align Tile', 'Match Gem', 'Shift Grid'],
    iconNames: ['Grid3x3', 'Sparkles', 'Compass', 'Star'],
    palettes: [
      { theme: '#2563eb', accent: '#60a5fa', bg: 'linear-gradient(135deg, #172554 0%, #1d4ed8 50%, #3b82f6 100%)' },
      { theme: '#059669', accent: '#34d399', bg: 'linear-gradient(135deg, #022c22 0%, #047857 50%, #10b981 100%)' },
      { theme: '#9333ea', accent: '#d8b4fe', bg: 'linear-gradient(135deg, #3b0764 0%, #6b21a8 50%, #a855f7 100%)' },
      { theme: '#d97706', accent: '#fbbf24', bg: 'linear-gradient(135deg, #451a03 0%, #b45309 50%, #f59e0b 100%)' },
    ],
  },
  {
    category: 'Racing',
    prefixes: [
      'Turbo', 'Asphalt', 'Nitro', 'Drift', 'Apex', 'Grand', 'Velocity', 'Rally',
      'Street', 'Formula', 'Midnight', 'Rocket', 'Horizon', 'Sonic', 'Outrun', 'Canyon',
      'Metro', 'Hyper', 'Offroad', 'Desert', 'Coastal', 'Alpine', 'Grid', 'Thunder',
      'Chrome', 'Track', 'Speed', 'Phantom',
    ],
    cores: [
      'Racer', 'Drift', 'Circuit', 'Kart', 'Sprint', 'GP', 'Rally', 'Chaser',
      'Cruiser', 'Torque', 'Overdrive', 'Buggy', 'Riders', 'Motor', 'Highway',
    ],
    suffixes: [
      '3D', 'GT', 'Pro', 'Turbo', 'Championship', 'Rush', 'Extreme', 'Tour',
      'World', 'Max', 'Legends', 'Horizon', 'X', 'DX', '2026', 'Zero',
      'Heat', 'Masters', 'Fury', 'Apex', 'Cup', 'Pulse', 'Unlimited', 'HD',
    ],
    subtitles: [
      'High-Octane 3D Speed Circuit',
      '3D Turbo Drift & Stunt Challenge',
      'Precision 3D Offroad Sprint',
      'Full-Throttle 3D Lap Attack',
    ],
    descriptions: [
      'Tear through neon-lit 3D speedways, nail hairpin drifts, and fire nitro thrusters past rival racers.',
      'Push your 3D suspension and reflexes to the limit across canyons, highways, and elevated sky circuits.',
      'Draft rivals, collect boost canisters, and clock blistering lap times to bank instant cash payouts.',
    ],
    instructions: [
      'Steer smoothly and trigger Nitro Boost on straightaways.',
      'Hit perfect apex timing on turns to build speed multipliers.',
      'Cross checkpoints before the countdown hits zero.',
    ],
    actionVerbs: ['Nitro Boost', 'Apex Drift', 'Turbo Shift', 'Full Throttle'],
    iconNames: ['Rocket', 'Zap', 'Compass', 'Trophy'],
    palettes: [
      { theme: '#e11d48', accent: '#fb7185', bg: 'linear-gradient(135deg, #4c0519 0%, #9f1239 50%, #e11d48 100%)' },
      { theme: '#0284c7', accent: '#38bdf8', bg: 'linear-gradient(135deg, #082f49 0%, #0369a1 50%, #0ea5e9 100%)' },
      { theme: '#ca8a04', accent: '#facc15', bg: 'linear-gradient(135deg, #422006 0%, #a16207 50%, #eab308 100%)' },
      { theme: '#475569', accent: '#94a3b8', bg: 'linear-gradient(135deg, #0f172a 0%, #334155 50%, #64748b 100%)' },
    ],
  },
  {
    category: 'Sports',
    prefixes: [
      'Pro', 'All-Star', 'Champion', 'Olympic', 'Premier', 'Super', 'Golden', 'Metro',
      'Ace', 'Royal', 'Arena', 'Stadium', 'Clutch', 'Grand', 'Street', 'World',
      'Power', 'Rapid', 'Ultimate', 'Victory', 'Major', 'Slam', 'Strike', 'Elite',
      'Peak', 'Dynamic', 'Crown', 'Legend',
    ],
    cores: [
      'Soccer', 'Hoops', 'Darts', 'Tennis', 'Golf', 'Bowling', 'Volley', 'Baseball',
      'Boxing', 'Archery', 'Hockey', 'Rugby', 'Cricket', 'Snooker', 'Sprint',
    ],
    suffixes: [
      '3D', 'Cup', 'League', 'Pro', 'Challenge', 'Masters', 'Showdown', '2026',
      'Tour', 'Arena', 'Derby', 'Clash', 'Stars', 'Championship', 'Open', 'Hero',
      'Blitz', 'Strike', 'Legends', 'World', 'Deluxe', 'Fever', 'Max', 'Live',
    ],
    subtitles: [
      'Competitive 3D Stadium Action',
      'Precision 3D Championship Match',
      'Clutch Play 3D Sports Arena',
      'Pro Tour 3D Skill Showcase',
    ],
    descriptions: [
      'Step onto the 3D stadium turf and execute clutch shots, curved free kicks, and championship plays under bright lights.',
      'Test your aim, power timing, and composure against responsive 3D defenders and pro rivals.',
      'Score streaks, unlock trophy tiers, and turn athletic precision into cash rewards.',
    ],
    instructions: [
      'Aim your shot or time your swing when the meter hits the sweet spot.',
      'Chain consecutive scores to ignite Championship Heat multipliers.',
      'Outscore rivals before the final whistle.',
    ],
    actionVerbs: ['Clutch Shot', 'Power Strike', 'Top Spin', 'Buzzer Shot'],
    iconNames: ['Trophy', 'Target', 'Crown', 'Star'],
    palettes: [
      { theme: '#16a34a', accent: '#4ade80', bg: 'linear-gradient(135deg, #052e16 0%, #166534 50%, #22c55e 100%)' },
      { theme: '#ea580c', accent: '#fb923c', bg: 'linear-gradient(135deg, #431407 0%, #9a3412 50%, #f97316 100%)' },
      { theme: '#2563eb', accent: '#60a5fa', bg: 'linear-gradient(135deg, #172554 0%, #1e40af 50%, #3b82f6 100%)' },
      { theme: '#be123c', accent: '#fda4af', bg: 'linear-gradient(135deg, #4c0519 0%, #881337 50%, #e11d48 100%)' },
    ],
  },
  {
    category: 'Strategy',
    prefixes: [
      'Empire', 'Citadel', 'Kingdom', 'Tactical', 'Commander', 'Shadow', 'Iron', 'Imperial',
      'Bastion', 'Frontier', 'Sovereign', 'Legion', 'Dynasty', 'Crown', 'Obsidian', 'Star',
      'Titan', 'Chrono', 'Grand', 'Vanguard', 'Aegis', 'Sentinel', 'Dominion', 'Highland',
      'Storm', 'Valiant', 'Mythic', 'Fortress',
    ],
    cores: [
      'Defense', 'Command', 'Siege', 'Tactics', 'Conquest', 'Warlord', 'Outpost', 'Guardians',
      'Kingdoms', 'Fleet', 'Frontline', 'Crusade', 'Alliance', 'Guild', 'Watch',
    ],
    suffixes: [
      '3D', 'TD', 'Tactics', 'Reborn', 'Wars', 'Chronicles', 'Prime', 'Zero',
      'Rising', 'Legends', 'Empire', 'Pro', 'Deluxe', 'Arena', 'X', 'Realm',
      'Master', 'Clash', 'Dawn', 'Horizon', 'Evolution', 'Gold', 'DX', 'Online',
    ],
    subtitles: [
      'Real-Time 3D Tactical Command',
      '3D Fortress & Tower Defense',
      'Squad Deployment 3D Strategy',
      'Turn-Based 3D Battlefield',
    ],
    descriptions: [
      'Command 3D battalions, fortify crystal bastions, and outmaneuver invading waves with calculated tactical precision.',
      'Balance resource economy, upgrade defensive turrets, and deploy special powers across interactive 3D battle maps.',
      'Lead your empire to victory and claim strategic bounty rewards on every cleared campaign.',
    ],
    instructions: [
      'Deploy units and trigger tactical spells as waves advance in 3D.',
      'Prioritize high-value targets to protect your citadel core.',
      'Hold the perimeter through the final wave for maximum payout.',
    ],
    actionVerbs: ['Deploy Squad', 'Fortify Core', 'Cast Aegis', 'Siege Strike'],
    iconNames: ['Shield', 'Crown', 'Swords', 'Compass'],
    palettes: [
      { theme: '#4f46e5', accent: '#818cf8', bg: 'linear-gradient(135deg, #1e1b4b 0%, #3730a3 50%, #4f46e5 100%)' },
      { theme: '#b45309', accent: '#fbbf24', bg: 'linear-gradient(135deg, #451a03 0%, #78350f 50%, #d97706 100%)' },
      { theme: '#0f766e', accent: '#2dd4bf', bg: 'linear-gradient(135deg, #042f2e 0%, #115e59 50%, #0d9488 100%)' },
      { theme: '#7e22ce', accent: '#c084fc', bg: 'linear-gradient(135deg, #3b0764 0%, #6b21a8 50%, #9333ea 100%)' },
    ],
  },
  {
    category: 'Retro',
    prefixes: [
      '8-Bit', '16-Bit', 'Pixel', 'Vectrex', 'CRT', 'Arcade', 'Synth', 'Classic',
      'Poly', 'Chip', 'Super', 'Mega', 'Retro', 'Star', 'Space', 'Cyber',
      'Neon', 'Voxel', 'Golden', 'Byte', 'Warp', 'Bit', 'Laser', 'Galaxy',
      'Cosmic', 'Moon', 'Astro', 'Pixelated',
    ],
    cores: [
      'Invaders', 'Pinball', 'Lander', 'Defender', 'Chomper', 'Brick', 'Blaster', 'Quest',
      'Odyssey', 'Viper', 'Comet', 'Knight', 'Runner', 'Breaker', 'Pilot',
    ],
    suffixes: [
      '3D', '1984', 'DX', 'Remix', 'Classic', 'Reloaded', 'Plus', 'Turbo',
      'Edition', 'Deluxe', '64', 'HD', 'Ultra', 'Pro', 'Zero', 'II',
      'Revival', 'Arcade', 'Master', 'World', 'Championship', 'Gold', 'X', 'Max',
    ],
    subtitles: [
      'Classic Token 3D Voxel Tribute',
      'Golden-Age 3D Arcade Cabinet',
      'Voxel Retro Score Chaser',
      'Synthwave 3D Classic Stage',
    ],
    descriptions: [
      'Relive the golden era of token cabinets reimagined in crisp 3D voxel geometry with responsive modern controls.',
      'Blast waves, deflect energy spheres, and chase authentic high-score glory without quarters.',
      'Pure retro-inspired 3D gameplay loops paired with instant rewards and leaderboard rivalries.',
    ],
    instructions: [
      'Use crisp arcade timing to clear targets and keep your combo alive.',
      'Collect glowing retro tokens for bonus score bursts.',
      'Beat the arcade target score before the timer hits zero.',
    ],
    actionVerbs: ['Fire Laser', 'Flip Bumper', 'Warp Thrust', 'Pixel Smash'],
    iconNames: ['Gamepad2', 'Zap', 'Rocket', 'Star'],
    palettes: [
      { theme: '#7c3aed', accent: '#f472b6', bg: 'linear-gradient(135deg, #1e1b4b 0%, #5b21b6 50%, #be185d 100%)' },
      { theme: '#d97706', accent: '#fde047', bg: 'linear-gradient(135deg, #27272a 0%, #92400e 50%, #f59e0b 100%)' },
      { theme: '#0284c7', accent: '#22d3ee', bg: 'linear-gradient(135deg, #090d16 0%, #075985 50%, #06b6d4 100%)' },
      { theme: '#16a34a', accent: '#4ade80', bg: 'linear-gradient(135deg, #052e16 0%, #15803d 50%, #22c55e 100%)' },
    ],
  },
  {
    category: 'Casual',
    prefixes: [
      'Cozy', 'Sunny', 'Happy', 'Sweet', 'Breezy', 'Pocket', 'Magic', 'Wonder',
      'Golden', 'Tiny', 'Meadow', 'Island', 'Cloud', 'Candy', 'Garden', 'Harvest',
      'Chef', 'Bubble', 'Crafty', 'Dream', 'Lucky', 'Joyful', 'Chill', 'Honey',
      'Bistro', 'Star', 'Rainbow', 'Spark',
    ],
    cores: [
      'Kitchen', 'Bakery', 'Garden', 'Island', 'Resort', 'Bistro', 'Farm', 'Market',
      'Pop', 'Bottle', 'Merge', 'Craft', 'Pals', 'Cafe', 'Town',
    ],
    suffixes: [
      '3D', 'Rush', 'Party', 'Story', 'Tycoon', 'Mania', 'Craft', 'Joy',
      'Deluxe', 'Plus', 'World', 'Festival', 'Time', 'Adventure', 'Days', 'Express',
      'Pop', 'HD', 'Club', 'Dash', 'Bloom', 'Haven', 'Studio', 'Tour',
    ],
    subtitles: [
      'Relaxing 3D Instant Mini-Game',
      'Cheerful 3D Combo & Craft Rush',
      'Pick-Up-And-Play 3D Delight',
      'Vibrant 3D Cozy Challenge',
    ],
    descriptions: [
      'Unwind with tactile 3D physics toys, bustling chef counters, and colorful pop-and-merge rounds you can finish in a minute.',
      'Serve orders, flip props, and chain cheerful 3D streaks while collecting steady coin and cash bonuses.',
      'Designed for effortless fun anytime with silky-smooth 3D animations and satisfying feedback.',
    ],
    instructions: [
      'Tap glowing prompts or match requested sequences on the 3D stage.',
      'Build happy streaks for rapid score and coin boosts.',
      'Complete the quick round to bank your cash bounty.',
    ],
    actionVerbs: ['Serve Order', 'Pop Charm', 'Craft Boost', 'Flip Combo'],
    iconNames: ['Sparkles', 'Star', 'Crown', 'Trophy'],
    palettes: [
      { theme: '#ec4899', accent: '#f9a8d4', bg: 'linear-gradient(135deg, #500724 0%, #be185d 50%, #ec4899 100%)' },
      { theme: '#0ea5e9', accent: '#7dd3fc', bg: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 50%, #38bdf8 100%)' },
      { theme: '#10b981', accent: '#6ee7b7', bg: 'linear-gradient(135deg, #064e3b 0%, #059669 50%, #34d399 100%)' },
      { theme: '#f59e0b', accent: '#fde047', bg: 'linear-gradient(135deg, #78350f 0%, #d97706 50%, #fbbf24 100%)' },
    ],
  },
  {
    category: 'Fashion & Casual',
    prefixes: [
      'Runway', 'Velvet', 'Glamour', 'Couture', 'Chic', 'Paris', 'Milan', 'Vogue',
      'Diamond', 'Starlet', 'Silk', 'Lumiere', 'Atelier', 'Luxe', 'Aura', 'Radiance',
      'Pearl', 'Crystal', 'Royal', 'Crown', 'Spotlight', 'Mirror', 'Blush', 'Gala',
      'Studio', 'Icon', 'Muse', 'Bloom',
    ],
    cores: [
      'Stylist', 'Runway', 'Boutique', 'Atelier', 'Design', 'Show', 'Lookbook', 'Catwalk',
      'Palette', 'Wardrobe', 'Showcase', 'Diva', 'Fashion', 'Trend', 'Makeover',
    ],
    suffixes: [
      '3D', 'Studio', 'Week', 'Star', 'Deluxe', 'VIP', 'Club', 'Tour',
      'Royale', 'Gala', 'Edition', 'Pro', 'Icon', 'Dreams', 'Stage', 'Collection',
      'Fever', 'Glam', 'Plus', 'HD', 'Fusion', 'Queen', 'Express', 'X',
    ],
    subtitles: [
      '3D Red Carpet Style Showcase',
      'Glamorous 3D Fashion Challenge',
      'Haute Couture 3D Runway Stage',
      'Creative 3D Style Studio',
    ],
    descriptions: [
      'Curate show-stopping outfits, coordinate luminous accessories, and dazzle the 3D spotlight judges on international runways.',
      'Blend bold silhouettes and signature palettes under bright 3D stage lights to earn top fashion critic scores.',
      'Express your signature aesthetic across quick runway rounds and collect VIP style rewards.',
    ],
    instructions: [
      'Select coordinated outfits, palettes, and spotlight poses in 3D.',
      'Match theme prompts for maximum judge applause multipliers.',
      'Finish the runway showcase to collect style coins and cash.',
    ],
    actionVerbs: ['Style Look', 'Strike Pose', 'Glam Spark', 'Catwalk Spin'],
    iconNames: ['Crown', 'Sparkles', 'Star', 'Trophy'],
    palettes: [
      { theme: '#db2777', accent: '#f472b6', bg: 'linear-gradient(135deg, #500724 0%, #9d174d 50%, #db2777 100%)' },
      { theme: '#9333ea', accent: '#e879f9', bg: 'linear-gradient(135deg, #3b0764 0%, #7e22ce 50%, #c026d3 100%)' },
      { theme: '#e11d48', accent: '#fda4af', bg: 'linear-gradient(135deg, #4c0519 0%, #be123c 50%, #f43f5e 100%)' },
      { theme: '#ca8a04', accent: '#fde047', bg: 'linear-gradient(135deg, #422006 0%, #a16207 50%, #eab308 100%)' },
    ],
  },
];

const DOWNLOAD_TIERS = ['5M+', '10M+', '25M+', '50M+', '100M+', '250M+'];
const CONTENT_RATINGS = ['Everyone 3+', 'Everyone 7+', 'Everyone 10+'];

export function generateExpandedCatalogGames(count: number, startRank = 53): GameItem[] {
  const result: GameItem[] = new Array(count);
  const usedTitles = new Set<string>();
  const categoryCount = BLUEPRINTS.length;

  for (let i = 0; i < count; i++) {
    const bp = BLUEPRINTS[i % categoryCount];
    const perCatIdx = Math.floor(i / categoryCount);

    const pLen = bp.prefixes.length;
    const cLen = bp.cores.length;
    const sLen = bp.suffixes.length;

    // Mixed-radix traversal over prefixes x cores x suffixes guarantees unique combinations up to 28*15*24 = 10,080 per category
    const pIdx = perCatIdx % pLen;
    const cIdx = Math.floor(perCatIdx / pLen) % cLen;
    const sIdx = Math.floor(perCatIdx / (pLen * cLen)) % sLen;
    const cycle = Math.floor(perCatIdx / (pLen * cLen * sLen));

    let title = `${bp.prefixes[pIdx]} ${bp.cores[cIdx]} ${bp.suffixes[sIdx]}`;
    if (cycle > 0) {
      title = `${title} Vol.${cycle + 1}`;
    }

    // Defensive collision guard
    let salt = 2;
    while (usedTitles.has(title)) {
      title = `${bp.prefixes[pIdx]} ${bp.cores[cIdx]} ${bp.suffixes[sIdx]} #${salt++}`;
    }
    usedTitles.add(title);

    const palette = bp.palettes[(i * 7 + pIdx) % bp.palettes.length];
    const subtitle = bp.subtitles[(i + cIdx) % bp.subtitles.length];
    const description = bp.descriptions[(i + sIdx) % bp.descriptions.length];
    const iconName = bp.iconNames[(i + cIdx) % bp.iconNames.length];
    const rewardDollars = (0.25 + ((i * 7) % 9) * 0.05).toFixed(2);
    const ratingRaw = 4.4 + ((i * 13 + pIdx) % 7) * 0.1;
    const rating = Number(Math.min(5.0, ratingRaw).toFixed(1));
    const playsCount = 14200 + ((i * 7919) % 485000);
    const isEditorsChoice = i % 15 === 0;
    const pkgMb = 12 + ((i * 5) % 27);

    result[i] = {
      id: `sone-exp-${String(i + 1).padStart(4, '0')}`,
      title,
      subtitle,
      category: bp.category,
      description,
      instructions: bp.instructions,
      iconName,
      themeColor: palette.theme,
      accentColor: palette.accent,
      badge: isEditorsChoice ? '3D Editors Pick' : `${bp.category} 3D`,
      rating,
      playsCount,
      bannerBg: palette.bg,
      featured: i < 12,
      rewardRate: `Earn up to $${rewardDollars} / match`,
      playStoreDownloads: DOWNLOAD_TIERS[(i + cIdx) % DOWNLOAD_TIERS.length],
      playStoreRank: startRank + i,
      isEditorsChoice,
      contentRating: CONTENT_RATINGS[(i + sIdx) % CONTENT_RATINGS.length],
      packageSize: `Instant 3D (${pkgMb} MB)`,
    };
  }

  return result;
}

// =========================================================================
// 300 Trillion (300,000,000,000,000) On-Demand Procedural Game Engine
// Generates deterministic, unique playable GameItem entries at any BigInt
// index in [1n, 300_000_000_000_000n] with O(1) memory and instant launch.
// =========================================================================
export const EXTRA_PROCEDURAL_GAMES = 300_000_000_000_000n;
export const EXTRA_PROCEDURAL_LABEL = '300T';

const SECTOR_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const TIER_TAGS = ['Prime', 'Alpha', 'Nova', 'Apex', 'Omega', 'Hyper', 'Ultra', 'Zenith', 'Quantum', 'Pulse', 'Core', 'Edge'];

export function formatBigCount(value: bigint): string {
  return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function getProceduralCategoryCount(category?: GameCategory | 'All'): bigint {
  if (!category || category === 'All') return EXTRA_PROCEDURAL_GAMES;
  const catIdx = BLUEPRINTS.findIndex(b => b.category === category);
  if (catIdx === -1) return 0n;
  const count = BigInt(BLUEPRINTS.length);
  const base = EXTRA_PROCEDURAL_GAMES / count;
  const rem = EXTRA_PROCEDURAL_GAMES % count;
  return base + (BigInt(catIdx) < rem ? 1n : 0n);
}

function hashBigInt(n: bigint): bigint {
  // SplitMix64-inspired deterministic bijection over 64 bits
  let x = (n + 0x9e3779b97f4a7c15n) & 0xffffffffffffffffn;
  x = ((x ^ (x >> 30n)) * 0xbf58476d1ce4e5b9n) & 0xffffffffffffffffn;
  x = ((x ^ (x >> 27n)) * 0x94d049bb133111ebn) & 0xffffffffffffffffn;
  x = x ^ (x >> 31n);
  return x;
}

function makeSectorCode(n: bigint): string {
  const h = hashBigInt(n);
  const l1 = SECTOR_LETTERS[Number(h % 24n)];
  const l2 = SECTOR_LETTERS[Number((h >> 5n) % 24n)];
  const num = Number((h >> 10n) % 900n) + 100;
  return `${l1}${l2}-${num}`;
}

export function getProceduralGameAt(
  localOneBasedIndex: bigint,
  category?: GameCategory | 'All'
): GameItem {
  const bpCount = BigInt(BLUEPRINTS.length);
  let clampedLocal = localOneBasedIndex;
  const maxForScope = getProceduralCategoryCount(category);
  if (clampedLocal < 1n) clampedLocal = 1n;
  if (maxForScope > 0n && clampedLocal > maxForScope) clampedLocal = maxForScope;

  let bpIdx: number;
  let globalIndex: bigint;
  let perCatIdx: bigint;

  if (category && category !== 'All') {
    const foundIdx = BLUEPRINTS.findIndex(b => b.category === category);
    bpIdx = foundIdx >= 0 ? foundIdx : 0;
    perCatIdx = clampedLocal - 1n;
    globalIndex = perCatIdx * bpCount + BigInt(bpIdx) + 1n;
  } else {
    globalIndex = clampedLocal;
    const zeroBased = globalIndex - 1n;
    bpIdx = Number(zeroBased % bpCount);
    perCatIdx = zeroBased / bpCount;
  }

  const bp = BLUEPRINTS[bpIdx];
  const pLen = BigInt(bp.prefixes.length);
  const cLen = BigInt(bp.cores.length);
  const sLen = BigInt(bp.suffixes.length);
  const tLen = BigInt(TIER_TAGS.length);

  const mixed = hashBigInt(globalIndex);
  const pIdx = Number(perCatIdx % pLen);
  const cIdx = Number((perCatIdx / pLen) % cLen);
  const sIdx = Number((perCatIdx / (pLen * cLen)) % sLen);
  const tierIdx = Number((mixed >> 8n) % tLen);
  const cycle = perCatIdx / (pLen * cLen * sLen);

  const sector = makeSectorCode(globalIndex);
  const baseTitle = `${bp.prefixes[pIdx]} ${bp.cores[cIdx]} ${bp.suffixes[sIdx]}`;
  const title = cycle > 0n ? `${baseTitle} ${TIER_TAGS[tierIdx]} ${sector}` : baseTitle;

  const palette = bp.palettes[Number((mixed >> 16n) % BigInt(bp.palettes.length))];
  const subtitle = bp.subtitles[Number((mixed >> 20n) % BigInt(bp.subtitles.length))];
  const description = `${bp.descriptions[Number((mixed >> 24n) % BigInt(bp.descriptions.length))]} Universe Entry #${formatBigCount(globalIndex)} (${sector}).`;
  const iconName = bp.iconNames[Number((mixed >> 28n) % BigInt(bp.iconNames.length))];
  const rewardDollars = (0.25 + Number((mixed >> 32n) % 12n) * 0.05).toFixed(2);
  const ratingRaw = 4.3 + Number((mixed >> 36n) % 8n) * 0.1;
  const rating = Number(Math.min(5.0, ratingRaw).toFixed(1));
  const playsCount = 1200 + Number((mixed >> 40n) % 980000n);
  const isEditorsChoice = globalIndex % 250n === 0n;
  const pkgMb = 9 + Number((mixed >> 48n) % 34n);

  return {
    id: `sone-300t-${globalIndex.toString()}`,
    title,
    subtitle,
    category: bp.category,
    description,
    instructions: bp.instructions,
    iconName,
    themeColor: palette.theme,
    accentColor: palette.accent,
    badge: isEditorsChoice ? `300T Featured · ${sector}` : `${bp.category} · ${sector}`,
    rating,
    playsCount,
    bannerBg: palette.bg,
    featured: false,
    rewardRate: `Earn up to $${rewardDollars} / match`,
    playStoreDownloads: DOWNLOAD_TIERS[Number((mixed >> 52n) % BigInt(DOWNLOAD_TIERS.length))],
    playStoreRank: 7001,
    isEditorsChoice,
    contentRating: CONTENT_RATINGS[Number((mixed >> 56n) % BigInt(CONTENT_RATINGS.length))],
    packageSize: `Instant 3D (${pkgMb} MB)`,
  };
}

export function getProceduralGamesSlice(
  startOneBased: bigint,
  count: number,
  category?: GameCategory | 'All'
): GameItem[] {
  const maxForScope = getProceduralCategoryCount(category);
  if (maxForScope <= 0n || count <= 0) return [];
  const safeStart = startOneBased < 1n ? 1n : startOneBased > maxForScope ? maxForScope : startOneBased;
  const items: GameItem[] = [];
  for (let i = 0; i < count; i++) {
    const idx = safeStart + BigInt(i);
    if (idx > maxForScope) break;
    items.push(getProceduralGameAt(idx, category));
  }
  return items;
}

export function getRandomProceduralIndex(maxCount: bigint): bigint {
  if (maxCount <= 1n) return 1n;
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  const rand64 = (BigInt(buf[0]) << 32n) | BigInt(buf[1]);
  return (rand64 % maxCount) + 1n;
}

export function parseProceduralGameNumber(rawQuery: string): bigint | null {
  const cleaned = rawQuery.trim().toLowerCase().replace(/^sone-300t-/, '').replace(/^#/, '').replace(/,/g, '');
  if (!/^\d+$/.test(cleaned)) return null;
  try {
    const parsed = BigInt(cleaned);
    if (parsed < 1n || parsed > EXTRA_PROCEDURAL_GAMES) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function searchProceduralGames(
  query: string,
  count: number,
  category?: GameCategory | 'All'
): GameItem[] {
  const maxForScope = getProceduralCategoryCount(category);
  if (maxForScope <= 0n) return [];

  const exactNum = parseProceduralGameNumber(query);
  if (exactNum !== null) {
    const target = exactNum > maxForScope ? maxForScope : exactNum;
    return getProceduralGamesSlice(target, count, category);
  }

  let h = 0xcbf29ce484222325n;
  const q = query.trim().toLowerCase();
  for (let i = 0; i < q.length; i++) {
    h ^= BigInt(q.charCodeAt(i));
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  const baseIdx = (h % maxForScope) + 1n;
  return getProceduralGamesSlice(baseIdx, count, category);
}
