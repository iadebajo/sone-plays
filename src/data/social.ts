import { FollowRelation, GameComment } from '../types';

export interface CreatorDirectoryEntry {
  gamerTag: string;
  avatar: string;
  title: string;
  level: number;
  bio: string;
  status: 'online' | 'in-game' | 'offline';
}

export const KNOWN_CREATORS: CreatorDirectoryEntry[] = [
  {
    gamerTag: 'ApexStriker#404',
    avatar: 'rocket',
    title: 'Zero-G Level Architect',
    level: 36,
    status: 'in-game',
    bio: 'Building fast-paced 3D obstacle courses and cyber flappers in Sone Studio.',
  },
  {
    gamerTag: 'LoreMaster99',
    avatar: 'wizard',
    title: 'Trivia Grandmaster',
    level: 42,
    status: 'online',
    bio: 'Retro console historian & creator of Video Game Legends Trivia.',
  },
];

export const INITIAL_FOLLOW_RELATIONS: FollowRelation[] = [
  { followerTag: 'SonePlayerOne', targetTag: 'NovaBlaster', createdAt: '2 days ago' },
  { followerTag: 'SonePlayerOne', targetTag: 'RetroArcadeQueen', createdAt: 'Yesterday' },
  { followerTag: 'RetroArcadeQueen', targetTag: 'SonePlayerOne', createdAt: '2 days ago' },
  { followerTag: 'NovaBlaster', targetTag: 'SonePlayerOne', createdAt: 'Yesterday' },
  { followerTag: 'SkyFeather', targetTag: 'SonePlayerOne', createdAt: '3 days ago' },
  { followerTag: 'NovaBlaster', targetTag: 'SkyFeather', createdAt: '4 days ago' },
  { followerTag: 'LexiconLord', targetTag: 'LoreMaster99', createdAt: '2 days ago' },
  { followerTag: 'PixelNinja', targetTag: 'ApexStriker#404', createdAt: 'Yesterday' },
  { followerTag: 'RetroQueen', targetTag: 'RetroArcadeQueen', createdAt: '1 day ago' },
];

export const INITIAL_GAME_COMMENTS: GameComment[] = [
  {
    id: 'cmt-1',
    gameId: 'custom-gem-catcher',
    authorId: 'friend-1',
    authorTag: 'NovaBlaster',
    authorAvatar: 'rocket',
    authorLevel: 44,
    text: 'Super smooth saucer steering and awesome combo pace! Chasing the golden stars at high speed feels so rewarding.',
    rating: 5,
    createdAt: '3h ago',
    likes: 12,
    likedByTags: ['RetroArcadeQueen', 'SkyFeather'],
    replies: [
      {
        id: 'rep-1',
        authorTag: 'RetroArcadeQueen',
        authorAvatar: 'alien',
        authorLevel: 5,
        text: 'Thanks NovaBlaster! Glad you liked the aether orb bonus tuning.',
        createdAt: '2h ago',
      },
    ],
  },
  {
    id: 'cmt-2',
    gameId: 'custom-gem-catcher',
    authorId: 'friend-3',
    authorTag: 'SkyFeather',
    authorAvatar: 'eagle',
    authorLevel: 41,
    text: 'Love the neon space atmosphere. Watch out for the late-wave shock bolts!',
    rating: 5,
    createdAt: '1d ago',
    likes: 7,
    likedByTags: ['PixelNinja'],
    replies: [],
  },
  {
    id: 'cmt-3',
    gameId: 'custom-ninja-runner',
    authorId: 'friend-4',
    authorTag: 'PixelNinja',
    authorAvatar: 'ninja',
    authorLevel: 29,
    text: 'Tight hitbox and crisp cyberpunk barriers. Took me five tries to clear 20 gates!',
    rating: 5,
    createdAt: '5h ago',
    likes: 9,
    likedByTags: ['ApexStriker#404'],
    replies: [],
  },
  {
    id: 'cmt-4',
    gameId: 'custom-gamer-trivia',
    authorId: 'friend-2',
    authorTag: 'LexiconLord',
    authorAvatar: 'wizard',
    authorLevel: 38,
    text: 'Great mix of classic 1980s facts and modern milestones. Need a Part 2 expansion soon!',
    rating: 5,
    createdAt: '6h ago',
    likes: 11,
    likedByTags: ['LoreMaster99', 'RetroQueen'],
    replies: [],
  },
  {
    id: 'cmt-5',
    gameId: 'custom-alien-whack',
    authorId: 'friend-5',
    authorTag: 'RetroQueen',
    authorAvatar: 'crown',
    authorLevel: 35,
    text: 'Fastest reflex warm-up in Sone Plays. Those decoy bombs keep you honest!',
    rating: 5,
    createdAt: '1d ago',
    likes: 6,
    likedByTags: ['SonePlayerOne'],
    replies: [],
  },
  {
    id: 'cmt-6',
    gameId: 'subway-surfers',
    authorId: 'friend-6',
    authorTag: 'CyberValkyrie',
    authorAvatar: 'bolt',
    authorLevel: 26,
    text: 'The 3D track lane switches feel super responsive on both keyboard and touch.',
    rating: 5,
    createdAt: '4h ago',
    likes: 15,
    likedByTags: ['NovaBlaster'],
    replies: [],
  },
  {
    id: 'cmt-7',
    gameId: 'helix-jump',
    authorId: 'sug-1',
    authorTag: 'VortexPilot',
    authorAvatar: 'helix',
    authorLevel: 27,
    text: 'Multi-floor fireball drops never get old. Best quick game for daily mission cash.',
    rating: 5,
    createdAt: '8h ago',
    likes: 8,
    likedByTags: [],
    replies: [],
  },
];
