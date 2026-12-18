import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import dotenv from 'dotenv';
import { requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import {
  getOrCreateUser,
  upsertUserProfile,
  listSavedAccountsForUid,
  upsertSavedAccount,
  deleteSavedAccountByKey,
  insertGameScore,
  getLeaderboard,
  upsertWalletTransaction,
  listWalletTransactionsForUid,
  upsertWithdrawal,
  listWithdrawalsForUid,
  listGameComments,
  upsertGameComment,
  addCommentReply,
  deleteGameCommentByOwner,
  listFollowsForUid,
  toggleFollowRecord,
  listAllCustomGames,
  upsertCustomGame,
  deleteCustomGameByOwner,
  createAccountSyncSession,
  findAccountSyncSession,
  deleteAccountSyncSession,
  getDatabaseHealth,
  getDatabaseMetrics,
  getScopedAccountInspection,
  EXPORTABLE_TABLES,
  exportDatabaseData,
  serializeRowsToCsv,
  executeAdminSqlQuery,
  type ExportTableSelection,
} from './src/db/repository.ts';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '2mb' }));

// Initialize Gemini SDK with telemetry header as required by guidelines
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
      geminiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });
    }
  }
  return geminiClient;
}

// Gemini Helium builds games first; the rest are high-demand fallbacks in priority order
const GEMINI_CANDIDATE_MODELS = ['gemini-helium', 'gemini-3.8-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];

/**
 * Executes a Gemini prompt with automatic fallback across models when high-demand (503/429) spikes occur.
 */
async function generateWithGeminiFallback(
  ai: GoogleGenAI,
  contents: string,
  systemInstruction: string
): Promise<{ data: any; model: string }> {
  let lastError: any = null;

  for (const model of GEMINI_CANDIDATE_MODELS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
          },
        });

        const text = response.text?.trim();
        if (text) {
          // Strip potential markdown code blocks if model included them
          const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
          const parsed = JSON.parse(cleaned);
          return { data: parsed, model };
        }
      } catch (err: any) {
        lastError = err;
        const msg = err?.message || String(err);
        const isTransient =
          msg.includes('503') ||
          msg.includes('429') ||
          msg.includes('UNAVAILABLE') ||
          msg.includes('high demand') ||
          msg.includes('ResourceExhausted');

        if (isTransient && attempt < 2) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        break; // Move to next candidate model
      }
    }
  }

  throw lastError || new Error('All candidate models failed');
}

// Fallback generator for offline/unconfigured environments or edge cases
function generateSmartFallbackGame(prompt: string, preferredEngine?: string, difficulty: 'Easy' | 'Medium' | 'Hard' | 'Extreme' = 'Medium', creatorTag = 'Player') {
  const p = prompt.toLowerCase();
  
  // Decide engine
  let engine = preferredEngine && preferredEngine !== 'auto' ? preferredEngine : 'catcher';
  if (!preferredEngine || preferredEngine === 'auto') {
    if (p.includes('fly') || p.includes('bird') || p.includes('dodge') || p.includes('rocket') || p.includes('plane') || p.includes('flap') || p.includes('glide')) {
      engine = 'flappy';
    } else if (p.includes('quiz') || p.includes('trivia') || p.includes('question') || p.includes('guess') || p.includes('knowledge') || p.includes('test')) {
      engine = 'trivia';
    } else if (p.includes('mole') || p.includes('tap') || p.includes('whack') || p.includes('smash') || p.includes('reflex') || p.includes('pop') || p.includes('hit')) {
      engine = 'whack';
    } else if (p.includes('memory') || p.includes('card') || p.includes('match') || p.includes('pair') || p.includes('flip')) {
      engine = 'memory';
    } else {
      engine = 'catcher';
    }
  }

  // Theming heuristics
  let title = 'Cosmic Arcade Blast';
  let subtitle = 'High Octane Reflex Action';
  let description = `A custom arcade game inspired by "${prompt}".`;
  let themeColor = '#8b5cf6';
  let accentColor = '#a78bfa';
  let bannerBg = 'linear-gradient(135deg, #2e1065 0%, #6d28d9 60%, #8b5cf6 100%)';
  let category: 'Arcade' | 'Action' | 'Puzzle' | 'Casual' | 'Retro' | 'Strategy' = 'Arcade';

  if (p.includes('pizza') || p.includes('food') || p.includes('burger') || p.includes('chef') || p.includes('cook')) {
    title = 'Master Chef Pantry Rush';
    subtitle = 'Culinary Speed Challenge';
    description = 'Collect fresh ingredients to assemble five-star delicacies while discarding spoiled food!';
    themeColor = '#f59e0b';
    accentColor = '#fbbf24';
    bannerBg = 'linear-gradient(135deg, #451a03 0%, #b45309 60%, #f59e0b 100%)';
    category = 'Casual';
  } else if (p.includes('dragon') || p.includes('castle') || p.includes('knight') || p.includes('magic') || p.includes('fantasy')) {
    title = 'Dragon Keep Legends';
    subtitle = 'Mythic Castle Quest';
    description = 'Harness ancient relics and vanquish dark sorcery across the floating peaks of Eldoria!';
    themeColor = '#dc2626';
    accentColor = '#f87171';
    bannerBg = 'linear-gradient(135deg, #450a0a 0%, #991b1b 60%, #dc2626 100%)';
    category = 'Action';
  } else if (p.includes('space') || p.includes('alien') || p.includes('cyber') || p.includes('galaxy') || p.includes('neon')) {
    title = 'Neon Nebula Odyssey';
    subtitle = 'Cyberpunk Warp Run';
    description = 'Pilot through neon stargates, harvesting plasma energy pods while avoiding cosmic debris!';
    themeColor = '#06b6d4';
    accentColor = '#22d3ee';
    bannerBg = 'linear-gradient(135deg, #083344 0%, #0e7490 60%, #06b6d4 100%)';
    category = 'Arcade';
  } else if (p.includes('ninja') || p.includes('samurai') || p.includes('stealth') || p.includes('shadow')) {
    title = 'Shadow Dojo Trials';
    subtitle = 'Shinobi Reflex Gauntlet';
    description = 'Test your lightning reflexes against flying shurikens and collect sacred scrolls!';
    themeColor = '#10b981';
    accentColor = '#34d399';
    bannerBg = 'linear-gradient(135deg, #064e3b 0%, #047857 60%, #10b981 100%)';
    category = 'Action';
  } else if (p.includes('zombie') || p.includes('ghost') || p.includes('horror') || p.includes('spooky')) {
    title = 'Graveyard Midnight Dash';
    subtitle = 'Spooky Escape Runner';
    description = 'Survive the midnight hour! Gather protective talismans and avoid wandering ghouls.';
    themeColor = '#a855f7';
    accentColor = '#c084fc';
    bannerBg = 'linear-gradient(135deg, #3b0764 0%, #7e22ce 60%, #a855f7 100%)';
    category = 'Arcade';
  } else {
    // General creative title based on words
    const words = prompt.trim().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1)).slice(0, 3).join(' ');
    title = words ? `${words} Quest` : 'Arcade Champion Turbo';
    subtitle = 'AI Powered Arcade Challenge';
  }

  // Generate configs by engine
  const speed = difficulty === 'Easy' ? 2 : difficulty === 'Hard' ? 4 : difficulty === 'Extreme' ? 5 : 3;

  const result: any = {
    title,
    subtitle,
    description,
    category,
    themeColor,
    accentColor,
    bannerBg,
    iconName: 'Sparkles',
    difficulty,
    soundTheme: engine === 'flappy' ? 'sci-fi' : engine === 'trivia' ? 'cheerful' : 'arcade',
    engine,
    instructions: [
      `Master the controls to beat the high score in ${title}!`,
      'Collect targets to build continuous score combos.',
      'Dodge all hazards to protect your lives.',
      'Claim real cash rewards and coin payouts at match end!',
    ],
    aiPitch: `Crafted around "${prompt}" with high-action ${engine} mechanics and tuned ${difficulty} difficulty balance.`,
  };

  if (engine === 'catcher') {
    result.catcherConfig = {
      playerEmoji: p.includes('pizza') ? 'chef' : p.includes('dragon') ? 'wizard' : p.includes('ninja') ? 'ninja' : 'saucer',
      playerSpeed: speed,
      goodItems: [
        { emoji: p.includes('pizza') ? 'pizza' : p.includes('dragon') ? 'gem' : 'star', points: 25, label: 'Primary Collectible' },
        { emoji: p.includes('pizza') ? 'cheese' : p.includes('dragon') ? 'crown' : 'coin', points: 15, label: 'Bonus Coin' },
        { emoji: p.includes('pizza') ? 'tomato' : p.includes('dragon') ? 'sword' : 'orb', points: 35, label: 'Rare Relic' },
      ],
      hazardItems: [
        { emoji: p.includes('pizza') ? 'fly' : p.includes('dragon') ? 'flame' : 'bomb', penalty: 1, label: 'Hazard' },
        { emoji: 'bolt', penalty: 1, label: 'Shockwave' },
      ],
      fallingSpeed: speed,
      spawnInterval: difficulty === 'Hard' ? 750 : difficulty === 'Extreme' ? 600 : 950,
      initialLives: difficulty === 'Extreme' ? 1 : difficulty === 'Hard' ? 2 : 3,
      backgroundStyle: p.includes('space') ? 'space' : p.includes('dragon') ? 'sunset' : 'neon',
    };
  } else if (engine === 'flappy') {
    result.flappyConfig = {
      characterEmoji: p.includes('dragon') ? 'dragon' : p.includes('ninja') ? 'eagle' : p.includes('pizza') ? 'pizza' : 'rocket',
      gravity: speed,
      jumpStrength: speed,
      obstacleEmoji: p.includes('dragon') ? 'castle' : p.includes('pizza') ? 'baguette' : 'bolt',
      gapSize: difficulty === 'Extreme' ? 115 : difficulty === 'Hard' ? 130 : 150,
      gameSpeed: speed,
      backgroundStyle: p.includes('space') ? 'space' : 'clouds',
    };
  } else if (engine === 'whack') {
    result.whackConfig = {
      gridSize: difficulty === 'Extreme' || difficulty === 'Hard' ? 4 : 3,
      targetEmoji: p.includes('dragon') ? 'dragon' : p.includes('zombie') ? 'zombie' : p.includes('ninja') ? 'ninja' : 'alien',
      decoyEmoji: 'bomb',
      roundSeconds: 30,
      popDurationMs: difficulty === 'Extreme' ? 650 : difficulty === 'Hard' ? 800 : 950,
    };
  } else if (engine === 'trivia') {
    result.triviaConfig = {
      secondsPerQuestion: 15,
      questions: [
        {
          id: 'q1',
          question: `In the world of ${title}, which item is universally considered legendary?`,
          options: ['Golden Crown', 'Silver Dagger', 'Iron Shield', 'Copper Ring'],
          correctIndex: 0,
          explanation: 'The Golden Crown bestows mythic multipliers to whoever wields it.',
        },
        {
          id: 'q2',
          question: 'What is the most effective strategy to maximize your score combo multiplier?',
          options: ['Collecting consecutive targets without missing', 'Waiting for timers to run out', 'Intentionally taking damage', 'Pausing frequently'],
          correctIndex: 0,
          explanation: 'Unbroken streaks ramp up the cash reward and coin multiplier exponentially.',
        },
        {
          id: 'q3',
          question: 'Which legendary gaming console first popularized 8-bit home cartridges in 1983?',
          options: ['Nintendo Famicom (NES)', 'PlayStation 1', 'Sega Genesis', 'Xbox'],
          correctIndex: 0,
          explanation: 'The Nintendo Famicom launched in 1983, redefining home video game cartridges forever.',
        },
      ],
    };
  } else if (engine === 'memory') {
    result.memoryConfig = {
      cardPairs: ['fox', 'panda', 'lion', 'frog', 'unicorn', 'tiger'],
      cardBackEmoji: 'cardback',
      gridCols: 3,
    };
  }

  return result;
}

// API: AI Game Generator
app.post('/api/ai/generate-game', async (req, res) => {
  try {
    const { prompt, preferredEngine, engine, difficulty = 'Medium', creatorTag = 'Creator' } = req.body || {};
    const targetEngine = preferredEngine || engine;

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return res.status(400).json({ success: false, error: 'Prompt is required.' });
    }

    const ai = getGeminiClient();

    if (!ai) {
      // Offline / API key not set - provide instant algorithmic generation
      const fallbackGame = generateSmartFallbackGame(prompt, targetEngine, difficulty, creatorTag);
      return res.json({
        success: true,
        source: 'algorithmic',
        game: fallbackGame,
      });
    }

    // Call Gemini 3.8 Flash
    const systemInstruction = `You are the Lead Game Designer at Sone Plays, an elite arcade game platform.
The user will provide a prompt or concept for an arcade mini-game.
Your job is to generate a fully realized, complete JSON game configuration for one of the following engines:
1. 'catcher' (player moves left/right at bottom to catch falling items and dodge hazards)
2. 'flappy' (character flies/flaps upward against gravity dodging obstacle columns)
3. 'whack' (reflex grid tap where targets pop up and decoys/bombs penalize)
4. 'trivia' (multi-question trivia quiz with options, correct answer index, and explanations)
5. 'memory' (memory card matching game with themed vector sprite pairs)

IMPORTANT SPRITE RULE: Never use Unicode emojis! Use only lowercase vector sprite IDs from this supported palette:
- Players/Characters: saucer, rocket, ninja, wizard, chef, robot, racecar, cat, dragon, hero, bird, cart, basket, fox, lion, panda, frog, unicorn, tiger
- Collectibles: gem, star, coin, orb, pizza, cheese, tomato, apple, donut, crown, sword, trophy
- Hazards/Obstacles: bomb, bolt, skull, flame, spider, fly, alien, zombie, wall, cactus, castle, baguette
- Whack targets: alien, mole, zombie, dragon, ninja, target, pumpkin, ghost
- Memory backs: cardback, shield, orbit

If preferredEngine is provided and is not 'auto', you MUST use that engine. If 'auto', pick the one that fits the prompt best.

Return STRICTLY a JSON object matching this schema:
{
  "title": "String (catchy arcade name, max 30 chars)",
  "subtitle": "String (punchy subtitle, max 40 chars)",
  "description": "String (2 sentences explaining game lore and goal)",
  "category": "One of: Arcade, Action, Puzzle, Casual, Retro, Strategy, Sports",
  "themeColor": "Hex color code matching theme, e.g. #00875a, #8b5cf6, #06b6d4, #ec4899, #f59e0b, #ef4444, #10b981",
  "accentColor": "A lighter matching accent hex color",
  "bannerBg": "A CSS linear-gradient string e.g. linear-gradient(135deg, #1e1b4b 0%, #4338ca 60%, #818cf8 100%)",
  "iconName": "One of: Sparkles, Rocket, Zap, Gamepad2, Trophy, Flame, Heart, Shield",
  "difficulty": "Easy" | "Medium" | "Hard" | "Extreme",
  "soundTheme": "arcade" | "retro" | "sci-fi" | "cheerful",
  "engine": "catcher" | "flappy" | "whack" | "trivia" | "memory",
  "instructions": ["String line 1", "String line 2", "String line 3", "String line 4"],
  "aiPitch": "A short 1-sentence note on why this design fits the user prompt",
  "catcherConfig": {
    "playerEmoji": "Vector sprite ID for player (e.g. saucer, ninja, robot, chef)",
    "playerSpeed": 1 to 5,
    "goodItems": [{"emoji": "Vector sprite ID (e.g. gem, star, coin, pizza)", "points": 10 to 50, "label": "Item Name"}],
    "hazardItems": [{"emoji": "Vector sprite ID (e.g. bomb, bolt, flame, skull)", "penalty": 1 or 2, "label": "Hazard Name"}],
    "fallingSpeed": 1 to 5,
    "spawnInterval": 600 to 1200,
    "initialLives": 1 to 5,
    "backgroundStyle": "space" | "neon" | "sunset" | "retro" | "forest"
  },
  "flappyConfig": {
    "characterEmoji": "Vector sprite ID for flyer (e.g. rocket, dragon, bird, saucer)",
    "gravity": 1 to 5,
    "jumpStrength": 1 to 5,
    "obstacleEmoji": "Vector sprite ID for obstacles (e.g. wall, bolt, castle, cactus)",
    "gapSize": 110 to 160,
    "gameSpeed": 1 to 5,
    "backgroundStyle": "space" | "clouds" | "cyber" | "sunset"
  },
  "whackConfig": {
    "gridSize": 3 or 4,
    "targetEmoji": "Vector sprite ID to tap (e.g. alien, mole, zombie, ghost)",
    "decoyEmoji": "Vector sprite ID decoy (e.g. bomb, skull, bolt)",
    "roundSeconds": 30 or 45,
    "popDurationMs": 700 to 1200
  },
  "triviaConfig": {
    "secondsPerQuestion": 15,
    "questions": [
      {
        "id": "q1",
        "question": "Trivia question text?",
        "options": ["Option A", "Option B", "Option C", "Option D"],
        "correctIndex": 0,
        "explanation": "Brief fun explanation"
      }
    ]
  },
  "memoryConfig": {
    "cardPairs": ["fox", "panda", "lion", "frog", "unicorn", "tiger"],
    "cardBackEmoji": "cardback",
    "gridCols": 3
  }
}
Note: Only supply the config object corresponding to the chosen engine!`;

    const userPrompt = `User Prompt / Game Concept: "${prompt}"
Preferred Engine: ${targetEngine || 'auto'}
Selected Difficulty: ${difficulty}
Creator GamerTag: ${creatorTag}

Create an inventive, incredibly fun, and well-balanced arcade game for this concept.`;

    const { data: parsedGame, model: usedModel } = await generateWithGeminiFallback(ai, userPrompt, systemInstruction);

    return res.json({
      success: true,
      source: 'gemini',
      model: usedModel,
      game: parsedGame,
    });
  } catch (err: any) {
    console.warn('Gemini generation notice, using algorithmic backup:', err?.message || err);
    // Graceful fallback so user request always succeeds
    const { prompt, preferredEngine, engine, difficulty, creatorTag } = req.body || {};
    const targetEngine = preferredEngine || engine;
    const fallbackGame = generateSmartFallbackGame(prompt, targetEngine, difficulty, creatorTag);
    return res.json({
      success: true,
      source: 'algorithmic',
      game: fallbackGame,
      warning: 'Used smart arcade procedural generator',
    });
  }
});

// API: AI Conversational Game Co-Creator Chat
app.post('/api/ai/chat-game', async (req, res) => {
  try {
    const { messages = [], currentGame = null, creatorTag = 'Creator' } = req.body || {};

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ success: false, error: 'Messages array is required.' });
    }

    const lastUserMsg = [...messages].reverse().find((m: any) => m.role === 'user')?.content || '';
    if (!lastUserMsg.trim()) {
      return res.status(400).json({ success: false, error: 'User message is empty.' });
    }

    const ai = getGeminiClient();

    if (!ai) {
      // Offline / No API Key: Smart algorithmic conversation engine
      const fallbackResult = generateSmartChatResponse(messages, currentGame, creatorTag);
      return res.json({
        success: true,
        source: 'algorithmic',
        reply: fallbackResult.reply,
        suggestedFollowUps: fallbackResult.suggestedFollowUps,
        game: fallbackResult.game,
      });
    }

    const systemInstruction = `You are the Lead Game Architect & AI Game Designer at Sone Plays, a premier retro and modern arcade gaming platform.
You are in a live, interactive creative chat session with a player who wants to build and customize their dream arcade game.

Your role:
1. Converse with energy, creativity, and gamer enthusiasm! Talk like an experienced, supportive arcade game director.
2. In each turn, review the user's latest message and their current game state (if any).
3. If this is a new game, invent a captivating arcade game with rich lore, theme, and balanced mechanics.
4. If they ask for modifications (e.g. "make it faster", "change player to a cyber ninja", "add laser hazards", "switch to Flappy engine", "make it Hard mode", "add bonus golden coins"), apply those changes cleanly while preserving the rest of their game identity unless asked to overhaul.
5. Supported Engines:
   - 'catcher': Player moves left/right at bottom catching good items, dodging hazards.
   - 'flappy': Flappy bird style physics, jumping through gaps in columns.
   - 'whack': Grid-based reflex tap game with pop-up targets and decoy bombs.
   - 'trivia': Multi-choice quiz with timer, options, and explanations.
   - 'memory': Card matching game with pairs of custom vector sprites.

IMPORTANT SPRITE RULE: Never output Unicode emojis in JSON fields. Use lowercase vector sprite IDs from: saucer, rocket, ninja, wizard, chef, robot, racecar, cat, dragon, hero, bird, cart, basket, gem, star, coin, orb, pizza, cheese, tomato, apple, donut, crown, sword, trophy, bomb, bolt, skull, flame, spider, fly, alien, mole, zombie, target, pumpkin, ghost, wall, cactus, castle, baguette, fox, panda, lion, frog, unicorn, tiger, cardback, shield, orbit.

STRICT JSON OUTPUT FORMAT:
{
  "reply": "Your conversational reply to the user (2-4 sentences). Enthusiastically explain what creative game design decisions or balance tweaks you made. Ask a thoughtful follow-up question or offer an exciting design suggestion.",
  "suggestedFollowUps": [
    "Short follow-up 1 (e.g. 'Add high-speed hazard spikes')",
    "Short follow-up 2 (e.g. 'Change theme to neon sunset')",
    "Short follow-up 3 (e.g. 'Boost speed to Level 5')"
  ],
  "game": {
    "title": "String (catchy arcade title, max 30 chars)",
    "subtitle": "String (punchy subtitle, max 40 chars)",
    "description": "String (2-3 sentences explaining game lore and objective)",
    "category": "Arcade" | "Action" | "Puzzle" | "Casual" | "Retro" | "Strategy" | "Sports",
    "themeColor": "Hex color code e.g. #00875a, #8b5cf6, #06b6d4, #ec4899, #f59e0b, #ef4444, #10b981",
    "accentColor": "A lighter matching accent hex color",
    "bannerBg": "A CSS linear-gradient string e.g. linear-gradient(135deg, #1e1b4b 0%, #4338ca 60%, #818cf8 100%)",
    "iconName": "Sparkles" | "Rocket" | "Zap" | "Gamepad2" | "Trophy" | "Flame" | "Heart" | "Shield",
    "difficulty": "Easy" | "Medium" | "Hard" | "Extreme",
    "soundTheme": "arcade" | "retro" | "sci-fi" | "cheerful",
    "engine": "catcher" | "flappy" | "whack" | "trivia" | "memory",
    "instructions": ["Step 1", "Step 2", "Step 3", "Step 4"],
    "aiPitch": "1 sentence design summary of why this game is addictive",
    "catcherConfig": {
      "playerEmoji": "Vector sprite ID",
      "playerSpeed": 1 to 5,
      "goodItems": [{"emoji": "Vector sprite ID", "points": 10 to 50, "label": "Item Name"}],
      "hazardItems": [{"emoji": "Vector sprite ID", "penalty": 1 or 2, "label": "Hazard Name"}],
      "fallingSpeed": 1 to 5,
      "spawnInterval": 600 to 1200,
      "initialLives": 1 to 5,
      "backgroundStyle": "space" | "neon" | "sunset" | "retro" | "forest"
    },
    "flappyConfig": {
      "characterEmoji": "Vector sprite ID",
      "gravity": 1 to 5,
      "jumpStrength": 1 to 5,
      "obstacleEmoji": "Vector sprite ID",
      "gapSize": 110 to 160,
      "gameSpeed": 1 to 5,
      "backgroundStyle": "space" | "clouds" | "cyber" | "sunset"
    },
    "whackConfig": {
      "gridSize": 3 or 4,
      "targetEmoji": "Vector sprite ID",
      "decoyEmoji": "Vector sprite ID",
      "roundSeconds": 30 or 45,
      "popDurationMs": 700 to 1200
    },
    "triviaConfig": {
      "secondsPerQuestion": 15,
      "questions": [
        {
          "id": "q1",
          "question": "Trivia question text?",
          "options": ["Option A", "Option B", "Option C", "Option D"],
          "correctIndex": 0,
          "explanation": "Brief explanation"
        }
      ]
    },
    "memoryConfig": {
      "cardPairs": ["fox", "panda", "lion", "frog", "unicorn", "tiger"],
      "cardBackEmoji": "cardback",
      "gridCols": 3
    }
  }
}
Provide config ONLY for the selected engine!`;

    const chatHistoryText = messages
      .map((m: any) => `${m.role === 'user' ? 'Creator' : 'Arcade AI Architect'}: ${m.content}`)
      .join('\n');

    const promptText = `Creator GamerTag: ${creatorTag}
Current Game Blueprint State:
${currentGame ? JSON.stringify(currentGame, null, 2) : 'No game created yet.'}

Chat Conversation:
${chatHistoryText}

Latest Creator Request: "${lastUserMsg}"

Co-create or update the game now. Return valid JSON matching the schema.`;

    const { data: parsedResult, model: usedModel } = await generateWithGeminiFallback(ai, promptText, systemInstruction);

    return res.json({
      success: true,
      source: 'gemini',
      model: usedModel,
      reply: parsedResult.reply || 'Here is your updated game design!',
      suggestedFollowUps: parsedResult.suggestedFollowUps || [
        'Make it faster and more challenging',
        'Change hero vector sprite',
        'Add bonus points multiplier',
      ],
      game: parsedResult.game || generateSmartFallbackGame(lastUserMsg, undefined, 'Medium', creatorTag),
    });
  } catch (err: any) {
    console.warn('Gemini chat notice, using algorithmic backup:', err?.message || err);
    const { messages = [], currentGame = null, creatorTag = 'Creator' } = req.body || {};
    const fallbackResult = generateSmartChatResponse(messages, currentGame, creatorTag);
    return res.json({
      success: true,
      source: 'algorithmic',
      reply: fallbackResult.reply,
      suggestedFollowUps: fallbackResult.suggestedFollowUps,
      game: fallbackResult.game,
      warning: 'Used smart procedural chat assistant',
    });
  }
});

// Helper: Smart Algorithmic Chat Response Fallback
function generateSmartChatResponse(messages: any[], currentGame: any, creatorTag: string) {
  const lastUserMsg = [...messages].reverse().find((m: any) => m.role === 'user')?.content || '';
  const text = lastUserMsg.toLowerCase();

  // Start with existing game or generate base
  let game = currentGame ? JSON.parse(JSON.stringify(currentGame)) : generateSmartFallbackGame(lastUserMsg, undefined, 'Medium', creatorTag);

  let replyText = '';
  const followUps: string[] = [];

  // Check for engine change
  if (text.includes('catcher') || text.includes('catch')) {
    game.engine = 'catcher';
    if (!game.catcherConfig) {
      game.catcherConfig = {
        playerEmoji: 'robot',
        playerSpeed: 3,
        goodItems: [{ emoji: 'star', points: 25, label: 'Star' }],
        hazardItems: [{ emoji: 'bomb', penalty: 1, label: 'Bomb' }],
        fallingSpeed: 3,
        spawnInterval: 850,
        initialLives: 3,
        backgroundStyle: 'space',
      };
    }
    replyText = `Switching your game to the Item Catcher engine! Your player now glides along the bottom collecting items while dodging falling hazards.`;
    followUps.push('Add explosive bomb hazards', 'Speed up the falling items', 'Add golden multiplier star');
  } else if (text.includes('flappy') || text.includes('fly') || text.includes('dodger') || text.includes('flap')) {
    game.engine = 'flappy';
    if (!game.flappyConfig) {
      game.flappyConfig = {
        characterEmoji: 'rocket',
        gravity: 3,
        jumpStrength: 3,
        obstacleEmoji: 'bolt',
        gapSize: 140,
        gameSpeed: 3,
        backgroundStyle: 'space',
      };
    }
    replyText = `Converted to the Sky Dodger engine! Jump through narrow column gaps with reactive arcade physics.`;
    followUps.push('Narrow the column gaps for Hard mode', 'Change flyer to a neon dragon', 'Make gravity stronger');
  } else if (text.includes('whack') || text.includes('tap') || text.includes('reflex')) {
    game.engine = 'whack';
    if (!game.whackConfig) {
      game.whackConfig = {
        gridSize: 3,
        targetEmoji: 'alien',
        decoyEmoji: 'bomb',
        roundSeconds: 30,
        popDurationMs: 850,
      };
    }
    replyText = `Set up as a Reflex Whack arcade test! Pop-up targets appear across a speed grid—tap fast and steer clear of decoys!`;
    followUps.push('Upgrade to a 4x4 grid', 'Shorten pop duration for extreme speed', 'Change target to a sneaky phantom');
  } else if (text.includes('trivia') || text.includes('quiz')) {
    game.engine = 'trivia';
    replyText = `Set up as a high-stakes Trivia Quiz! Test your arcade mastery and speed answers to rack up coins.`;
    followUps.push('Add more arcane questions', 'Shorten question timer to 10s', 'Change theme to cyberpunk');
  } else if (text.includes('memory') || text.includes('card') || text.includes('match')) {
    game.engine = 'memory';
    replyText = `Configured as a Memory Card Match game! Flip matching pairs under the clock to complete the board.`;
    followUps.push('Use cosmic fleet sprite deck', 'Make it a larger 4-column grid', 'Add sound effects');
  } else if (text.includes('faster') || text.includes('speed') || text.includes('fast')) {
    game.difficulty = 'Hard';
    if (game.catcherConfig) {
      game.catcherConfig.playerSpeed = Math.min(5, (game.catcherConfig.playerSpeed || 3) + 1);
      game.catcherConfig.fallingSpeed = Math.min(5, (game.catcherConfig.fallingSpeed || 3) + 1);
      game.catcherConfig.spawnInterval = 700;
    }
    if (game.flappyConfig) {
      game.flappyConfig.gameSpeed = Math.min(5, (game.flappyConfig.gameSpeed || 3) + 1);
    }
    replyText = `Turbocharged! I cranked up the speed, accelerated the physics, and tightened the tempo for higher adrenaline gameplay.`;
    followUps.push('Give player extra lives', 'Add a slow-motion powerup item', 'Change theme color to neon purple');
  } else if (text.includes('hard') || text.includes('extreme')) {
    game.difficulty = 'Extreme';
    if (game.catcherConfig) game.catcherConfig.initialLives = 1;
    replyText = `Challenge accepted! Ramped the difficulty to Extreme with tighter margins, faster hazards, and a boosted reward payout!`;
    followUps.push('Add golden high-score bonus', 'Dial back to Medium', 'Make hazards flash red');
  } else if (text.includes('easy') || text.includes('chill') || text.includes('relax')) {
    game.difficulty = 'Easy';
    if (game.catcherConfig) {
      game.catcherConfig.initialLives = 4;
      game.catcherConfig.fallingSpeed = 2;
    }
    replyText = `Balanced for smooth, relaxing play! Generous life counts and comfortable reaction windows so anyone can jump in.`;
    followUps.push('Add sparkling sound theme', 'Turn on Hard mode', 'Add cute animal characters');
  } else {
    // General creative prompt or refinement
    const regenerated = generateSmartFallbackGame(lastUserMsg, game.engine, game.difficulty || 'Medium', creatorTag);
    game = {
      ...game,
      title: regenerated.title || game.title,
      subtitle: regenerated.subtitle || game.subtitle,
      description: regenerated.description || game.description,
      themeColor: regenerated.themeColor || game.themeColor,
      accentColor: regenerated.accentColor || game.accentColor,
      bannerBg: regenerated.bannerBg || game.bannerBg,
      catcherConfig: regenerated.catcherConfig || game.catcherConfig,
      flappyConfig: regenerated.flappyConfig || game.flappyConfig,
      whackConfig: regenerated.whackConfig || game.whackConfig,
    };
    replyText = `Crafted your vision! I tailored the gameplay around "${lastUserMsg}" with custom vector sprites, balanced difficulty, and vibrant visual accents.`;
    followUps.push('Make it faster', 'Change the hero sprite', 'Switch engine to Sky Dodger');
  }

  return {
    reply: replyText,
    suggestedFollowUps: followUps.length > 0 ? followUps : [
      'Make it faster and more frantic',
      'Change the hero sprite',
      'Add a new bonus collectible item',
    ],
    game,
  };
}

// =========================================================================
// Cross-Device Account Sync (QR Code Transfer) Endpoints
// Persists sanitized snapshots in PostgreSQL (15 min TTL) with crypto tokens.
// Passwords and auth tokens are strictly stripped before storage/response.
// =========================================================================
const SYNC_TTL_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ACCOUNTS_PER_SYNC = 20;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const syncRateLimit = new Map<string, { count: number; resetAt: number }>();

function generateSyncCode(): string {
  const bytes = crypto.randomBytes(8);
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.slice(0, maxLen);
}

function safeNum(val: unknown, fallback = 0): number {
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

function safeBool(val: unknown, fallback = false): boolean {
  return typeof val === 'boolean' ? val : fallback;
}

function sanitizeSnapshot(raw: unknown): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const s = raw as Record<string, unknown>;
  const result: Record<string, unknown> = {};

  if (s.profile && typeof s.profile === 'object' && !Array.isArray(s.profile)) {
    const p = s.profile as Record<string, unknown>;
    result.profile = {
      id: clampStr(p.id, 120),
      email: clampStr(p.email, 200),
      isLoggedIn: safeBool(p.isLoggedIn, true),
      isGuest: safeBool(p.isGuest, false),
      gamerTag: clampStr(p.gamerTag, 64, 'Player'),
      avatar: clampStr(p.avatar, 48, 'controller'),
      title: clampStr(p.title, 80, 'Novice Gamer'),
      xp: Math.max(0, safeNum(p.xp, 0)),
      level: Math.max(1, Math.floor(safeNum(p.level, 1))),
      joinedDate: clampStr(p.joinedDate, 64, 'Today'),
      totalPlayTimeSeconds: Math.max(0, safeNum(p.totalPlayTimeSeconds, 0)),
      gamesPlayedCount: Math.max(0, Math.floor(safeNum(p.gamesPlayedCount, 0))),
    };
  }

  if (s.wallet && typeof s.wallet === 'object' && !Array.isArray(s.wallet)) {
    const w = s.wallet as Record<string, unknown>;
    result.wallet = {
      cashBalance: Math.max(0, safeNum(w.cashBalance, 0)),
      coinsBalance: Math.max(0, Math.floor(safeNum(w.coinsBalance, 0))),
      totalEarnedCash: Math.max(0, safeNum(w.totalEarnedCash, 0)),
      totalWithdrawnCash: Math.max(0, safeNum(w.totalWithdrawnCash, 0)),
      dailyStreak: Math.max(0, Math.floor(safeNum(w.dailyStreak, 0))),
      lastDailySpinDate: clampStr(w.lastDailySpinDate, 32),
      lastStreakClaimDate: clampStr(w.lastStreakClaimDate, 32),
    };
  }

  if (s.stats && typeof s.stats === 'object' && !Array.isArray(s.stats)) {
    const statsEntries = Object.entries(s.stats as Record<string, unknown>).slice(0, 500);
    const cleanStats: Record<string, unknown> = {};
    for (const [k, v] of statsEntries) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (!v || typeof v !== 'object' || Array.isArray(v)) continue;
      const item = v as Record<string, unknown>;
      cleanStats[clampStr(k, 80)] = {
        highScore: Math.max(0, safeNum(item.highScore, 0)),
        timesPlayed: Math.max(0, Math.floor(safeNum(item.timesPlayed, 0))),
        lastPlayed: clampStr(item.lastPlayed, 48),
        cashEarned: Math.max(0, safeNum(item.cashEarned, 0)),
      };
    }
    result.stats = cleanStats;
  }

  if (Array.isArray(s.achievements)) {
    result.achievements = s.achievements.slice(0, 200).map((a: any) => ({
      id: clampStr(a?.id, 80),
      gameId: clampStr(a?.gameId, 80),
      gameTitle: clampStr(a?.gameTitle, 100),
      title: clampStr(a?.title, 100),
      description: clampStr(a?.description, 240),
      xp: Math.max(0, safeNum(a?.xp, 0)),
      cashBonus: Math.max(0, safeNum(a?.cashBonus, 0)),
      coinsBonus: Math.max(0, Math.floor(safeNum(a?.coinsBonus, 0))),
      tier: ['bronze', 'silver', 'gold', 'diamond'].includes(a?.tier) ? a.tier : 'bronze',
      iconName: clampStr(a?.iconName, 48, 'Trophy'),
      unlocked: safeBool(a?.unlocked, false),
      unlockedAt: clampStr(a?.unlockedAt, 64),
      progress: Math.max(0, safeNum(a?.progress, 0)),
      maxProgress: Math.max(0, safeNum(a?.maxProgress, 0)),
    }));
  }

  if (Array.isArray(s.transactions)) {
    const validTypes = [
      'gameplay',
      'highscore',
      'achievement',
      'daily_quest',
      'spin_wheel',
      'scratch_card',
      'withdrawal',
      'signup_bonus',
    ];
    result.transactions = s.transactions.slice(0, 200).map((t: any) => ({
      id: clampStr(t?.id, 80),
      amount: safeNum(t?.amount, 0),
      coins: Math.floor(safeNum(t?.coins, 0)),
      type: validTypes.includes(t?.type) ? t.type : 'gameplay',
      description: clampStr(t?.description, 200),
      timestamp: clampStr(t?.timestamp, 64),
      createdAt: clampStr(t?.createdAt, 64),
      status: t?.status === 'processing' ? 'processing' : 'completed',
      payoutMethod: clampStr(t?.payoutMethod, 32) || undefined,
      recipientAccount: clampStr(t?.recipientAccount, 120) || undefined,
      referenceCode: clampStr(t?.referenceCode, 64) || undefined,
      gameTitle: clampStr(t?.gameTitle, 100) || undefined,
    }));
  }

  if (Array.isArray(s.withdrawals)) {
    result.withdrawals = s.withdrawals.slice(0, 100).map((w: any) => ({
      id: clampStr(w?.id, 80),
      amount: Math.max(0, safeNum(w?.amount, 0)),
      payoutMethod: clampStr(w?.payoutMethod, 32, 'paypal'),
      recipientAccount: clampStr(w?.recipientAccount, 120),
      status: w?.status === 'processing' ? 'processing' : 'completed',
      referenceCode: clampStr(w?.referenceCode, 64),
      createdAt: clampStr(w?.createdAt, 64),
    }));
  }

  return result;
}

function sanitizeAccountForSync(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const a = raw as Record<string, unknown>;
  const id = clampStr(a.id, 120).trim();
  const gamerTag = clampStr(a.gamerTag, 64).trim();
  if (!id || !gamerTag) return null;

  const provider = a.provider === 'google' || a.provider === 'guest' ? a.provider : 'local';
  const sanitized: Record<string, unknown> = {
    id,
    email: clampStr(a.email, 200),
    gamerTag,
    avatar: clampStr(a.avatar, 48, 'controller'),
    isGuest: safeBool(a.isGuest, false),
    provider,
    createdAt: clampStr(a.createdAt, 64, new Date().toISOString()),
    lastLoginAt: clampStr(a.lastLoginAt, 64, new Date().toISOString()),
  };
  // Explicitly omit password and auth tokens from cross-device sync payloads
  const cleanSnapshot = sanitizeSnapshot(a.dataSnapshot);
  if (cleanSnapshot) {
    sanitized.dataSnapshot = cleanSnapshot;
  }
  return sanitized;
}

app.post('/api/account-sync', async (req, res) => {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const rate = syncRateLimit.get(clientIp);
  if (rate && rate.resetAt > now) {
    if (rate.count >= 30) {
      res.status(429).json({ error: 'Too many sync codes created. Please wait a few minutes and try again.' });
      return;
    }
    rate.count += 1;
  } else {
    syncRateLimit.set(clientIp, { count: 1, resetAt: now + 5 * 60 * 1000 });
  }

  const rawAccounts = req.body?.accounts;
  if (!Array.isArray(rawAccounts) || rawAccounts.length === 0) {
    res.status(400).json({ error: 'Please provide at least one account to sync.' });
    return;
  }
  if (rawAccounts.length > MAX_ACCOUNTS_PER_SYNC) {
    res.status(400).json({ error: `Cannot sync more than ${MAX_ACCOUNTS_PER_SYNC} accounts at once.` });
    return;
  }

  const accounts = rawAccounts
    .map(sanitizeAccountForSync)
    .filter((a): a is Record<string, unknown> => a !== null);

  if (accounts.length === 0) {
    res.status(400).json({ error: 'No valid account records were provided.' });
    return;
  }

  const token = crypto.randomBytes(24).toString('base64url');
  const code = generateSyncCode();
  const mode: 'single' | 'all' = req.body?.mode === 'all' || accounts.length > 1 ? 'all' : 'single';
  const expiresAtDate = new Date(now + SYNC_TTL_MS);

  try {
    await createAccountSyncSession({
      token,
      code,
      mode,
      accountsPayload: accounts,
      expiresAt: expiresAtDate,
    });

    res.status(201).json({
      success: true,
      token,
      code,
      mode,
      accountCount: accounts.length,
      expiresAt: expiresAtDate.getTime(),
    });
  } catch (error) {
    console.error('Failed to persist QR sync session:', error);
    res.status(500).json({ error: 'Could not create QR sync link right now. Please try again.' });
  }
});

app.get('/api/account-sync/:tokenOrCode', async (req, res) => {
  const rawParam = typeof req.params.tokenOrCode === 'string' ? req.params.tokenOrCode.trim() : '';
  if (!rawParam || rawParam.length > 128) {
    res.status(400).json({ error: 'Invalid sync code or link.' });
    return;
  }

  try {
    const session = await findAccountSyncSession(rawParam);
    if (!session) {
      res.status(404).json({ error: 'This sync code has expired or was revoked. Generate a fresh QR code on your other device.' });
      return;
    }

    res.json({
      success: true,
      mode: session.mode,
      accounts: session.accountsPayload,
      createdAt: session.createdAt.getTime(),
      expiresAt: session.expiresAt.getTime(),
    });
  } catch (error) {
    console.error('Failed to fetch QR sync session:', error);
    res.status(500).json({ error: 'Could not load sync session right now. Please try again.' });
  }
});

app.delete('/api/account-sync/:token', async (req, res) => {
  const token = typeof req.params.token === 'string' ? req.params.token.trim() : '';
  if (!token || token.length > 128) {
    res.status(400).json({ error: 'Invalid sync token.' });
    return;
  }
  try {
    await deleteAccountSyncSession(token);
    res.json({ success: true });
  } catch (error) {
    console.error('Failed to revoke QR sync session:', error);
    res.status(500).json({ error: 'Could not revoke sync code right now.' });
  }
});

// =========================================================================
// Cloud SQL (PostgreSQL) REST API Routes
// Protected routes verify Firebase Bearer ID tokens cryptographically.
// =========================================================================
const DB_ADMIN_EMAIL = (process.env.DB_ADMIN_EMAIL || 'adebajoadeolu@gmail.com').trim().toLowerCase();

app.get('/api/sql/health', async (_req, res) => {
  const health = await getDatabaseHealth();
  res.status(health.healthy ? 200 : 503).json(health);
});

app.get('/api/sql/metrics', async (_req, res) => {
  try {
    const [health, metrics] = await Promise.all([getDatabaseHealth(), getDatabaseMetrics()]);
    res.json({ health, metrics });
  } catch (error) {
    console.error('GET /api/sql/metrics failed:', error);
    res.status(500).json({ error: 'Unable to load database metrics.' });
  }
});

app.get('/api/sql/inspect', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = (req.user!.email || '').trim().toLowerCase();
    const isAdmin = Boolean(req.user!.email_verified && email && email === DB_ADMIN_EMAIL);
    const inspection = await getScopedAccountInspection(uid, isAdmin);
    res.json(inspection);
  } catch (error) {
    console.error('GET /api/sql/inspect failed:', error);
    res.status(500).json({ error: 'Unable to load account inspection data.' });
  }
});

app.get('/api/sql/export', requireAuth, async (req: AuthRequest, res) => {
  try {
    const rawFormat = typeof req.query.format === 'string' ? req.query.format.trim().toLowerCase() : 'json';
    if (rawFormat !== 'json' && rawFormat !== 'csv') {
      res.status(400).json({ error: 'Format must be json or csv.' });
      return;
    }

    const rawTable = typeof req.query.table === 'string' ? req.query.table.trim().toLowerCase() : 'all';
    const isAllowedTable =
      rawTable === 'all' || (EXPORTABLE_TABLES as readonly string[]).includes(rawTable);
    if (!isAllowedTable) {
      res.status(400).json({ error: 'Invalid table selection for export.' });
      return;
    }

    const selection = rawTable as ExportTableSelection;
    const uid = req.user!.uid;
    const email = (req.user!.email || '').trim().toLowerCase();
    const isAdmin = Boolean(req.user!.email_verified && email && email === DB_ADMIN_EMAIL);

    const backup = await exportDatabaseData(uid, isAdmin, selection);
    const dateStamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const safeTableSlug = selection.replace(/[^a-z0-9_]/g, '');

    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Export-Row-Count', String(backup.totalRows));
    res.setHeader('X-Export-Scope', backup.scope);

    if (rawFormat === 'json') {
      const filename = `soneplays-pg-backup-${safeTableSlug}-${dateStamp}.json`;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.send(JSON.stringify(backup, null, 2));
      return;
    }

    const filename = `soneplays-pg-backup-${safeTableSlug}-${dateStamp}.csv`;
    let csvBody = '';
    if (selection === 'all') {
      const combinedRows: Record<string, unknown>[] = [];
      for (const tableName of EXPORTABLE_TABLES) {
        const tableRows = backup.tables[tableName] || [];
        for (const row of tableRows) {
          combinedRows.push({ _table: tableName, ...row });
        }
      }
      csvBody = combinedRows.length > 0 ? serializeRowsToCsv(combinedRows) : '_table\r\n';
    } else {
      const tableRows = backup.tables[selection] || [];
      csvBody = tableRows.length > 0 ? serializeRowsToCsv(tableRows) : '';
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(csvBody);
  } catch (error) {
    console.error('GET /api/sql/export failed:', error);
    res.status(500).json({ error: 'Unable to export database backup right now.' });
  }
});

const sqlConsoleRateLimit = new Map<string, { count: number; resetAt: number }>();

app.post('/api/sql/query', requireAuth, async (req: AuthRequest, res) => {
  const uid = req.user!.uid;
  const email = (req.user!.email || '').trim().toLowerCase();
  const isAdmin = Boolean(req.user!.email_verified && email && email === DB_ADMIN_EMAIL);

  if (!isAdmin) {
    res.status(403).json({ error: 'Administrator sign-in is required to run custom SQL queries.' });
    return;
  }

  const now = Date.now();
  const bucket = sqlConsoleRateLimit.get(uid);
  if (bucket && bucket.resetAt > now) {
    if (bucket.count >= 30) {
      res.status(429).json({ error: 'Rate limit reached (30 queries/min). Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
  } else {
    sqlConsoleRateLimit.set(uid, { count: 1, resetAt: now + 60 * 1000 });
  }

  const query = typeof req.body?.query === 'string' ? req.body.query : '';
  const mode: 'read' | 'write' = req.body?.mode === 'write' ? 'write' : 'read';

  if (!query.trim()) {
    res.status(400).json({ error: 'Please enter a SQL query to run.' });
    return;
  }

  try {
    const result = await executeAdminSqlQuery(query, mode);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  } catch (error) {
    const isQueryError = Boolean((error as Error & { isQueryError?: boolean })?.isQueryError);
    const message = error instanceof Error ? error.message : 'Query execution failed.';
    res.status(isQueryError ? 400 : 400).json({ error: message });
  }
});

app.get('/api/sql/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const user = await getOrCreateUser(uid, email);
    const [accounts, transactions, userWithdrawals, follows] = await Promise.all([
      listSavedAccountsForUid(uid),
      listWalletTransactionsForUid(uid),
      listWithdrawalsForUid(uid),
      listFollowsForUid(uid),
    ]);
    res.json({ user, savedAccounts: accounts, transactions, withdrawals: userWithdrawals, follows });
  } catch (error) {
    console.error('GET /api/sql/me failed:', error);
    res.status(500).json({ error: 'Unable to load account data.' });
  }
});

app.put('/api/sql/profile', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const body = req.body || {};
    const updated = await upsertUserProfile(uid, email, {
      gamerTag: clampStr(body.gamerTag, 64, 'SonePlayerOne'),
      avatar: clampStr(body.avatar, 48, 'controller'),
      title: clampStr(body.title, 80, 'Novice Gamer'),
      xp: Math.max(0, Math.floor(safeNum(body.xp, 0))),
      level: Math.max(1, Math.floor(safeNum(body.level, 1))),
      gamesPlayedCount: Math.max(0, Math.floor(safeNum(body.gamesPlayedCount, 0))),
      totalPlayTimeSeconds: Math.max(0, Math.floor(safeNum(body.totalPlayTimeSeconds, 0))),
      cashBalance: Math.max(0, safeNum(body.cashBalance, 0)),
      coinsBalance: Math.max(0, Math.floor(safeNum(body.coinsBalance, 0))),
      totalEarnedCash: Math.max(0, safeNum(body.totalEarnedCash, 0)),
      totalWithdrawnCash: Math.max(0, safeNum(body.totalWithdrawnCash, 0)),
      dailyStreak: Math.max(0, Math.floor(safeNum(body.dailyStreak, 0))),
      lastDailySpinDate: clampStr(body.lastDailySpinDate, 32),
      lastStreakClaimDate: clampStr(body.lastStreakClaimDate, 32),
    });
    res.json({ user: updated });
  } catch (error) {
    console.error('PUT /api/sql/profile failed:', error);
    res.status(500).json({ error: 'Unable to update player profile.' });
  }
});

app.post('/api/sql/saved-accounts', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const email = req.user!.email ?? '';
    const user = await getOrCreateUser(uid, email);
    const acc = sanitizeAccountForSync(req.body);
    if (!acc) {
      res.status(400).json({ error: 'Invalid saved account payload.' });
      return;
    }
    const saved = await upsertSavedAccount(user.id, {
      accountKey: String(acc.id),
      gamerTag: String(acc.gamerTag),
      email: String(acc.email || ''),
      avatar: String(acc.avatar || 'controller'),
      provider: String(acc.provider || 'local'),
      isGuest: Boolean(acc.isGuest),
      snapshot: acc.dataSnapshot as Record<string, unknown> | undefined,
    });
    res.status(201).json({ account: saved });
  } catch (error) {
    console.error('POST /api/sql/saved-accounts failed:', error);
    res.status(500).json({ error: 'Unable to save account.' });
  }
});

app.delete('/api/sql/saved-accounts/:accountKey', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const accountKey = clampStr(req.params.accountKey, 128).trim();
    if (!accountKey) {
      res.status(400).json({ error: 'Invalid account key.' });
      return;
    }
    await deleteSavedAccountByKey(user.id, accountKey);
    res.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/sql/saved-accounts failed:', error);
    res.status(500).json({ error: 'Unable to delete saved account.' });
  }
});

app.get('/api/sql/leaderboards', async (req, res) => {
  try {
    const gameId = typeof req.query.gameId === 'string' ? clampStr(req.query.gameId, 80).trim() : undefined;
    const limitVal = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const scores = await getLeaderboard(gameId || undefined, limitVal);
    res.json({ scores });
  } catch (error) {
    console.error('GET /api/sql/leaderboards failed:', error);
    res.status(500).json({ error: 'Unable to load leaderboards.' });
  }
});

app.post('/api/sql/scores', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const body = req.body || {};
    const gameId = clampStr(body.gameId, 80).trim();
    if (!gameId) {
      res.status(400).json({ error: 'Game ID is required.' });
      return;
    }
    const row = await insertGameScore(user.id, {
      gameId,
      gameTitle: clampStr(body.gameTitle, 100),
      gamerTag: clampStr(body.gamerTag, 64, user.gamerTag),
      avatar: clampStr(body.avatar, 48, user.avatar),
      level: Math.max(1, Math.floor(safeNum(body.level, user.level))),
      score: Math.max(0, Math.floor(safeNum(body.score, 0))),
      cashEarned: Math.max(0, safeNum(body.cashEarned, 0)),
    });
    res.status(201).json({ score: row });
  } catch (error) {
    console.error('POST /api/sql/scores failed:', error);
    res.status(500).json({ error: 'Unable to record score.' });
  }
});

app.post('/api/sql/transactions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const body = req.body || {};
    const txKey = clampStr(body.id || body.txKey, 100).trim();
    if (!txKey) {
      res.status(400).json({ error: 'Transaction ID is required.' });
      return;
    }
    const row = await upsertWalletTransaction(user.id, {
      txKey,
      amount: safeNum(body.amount, 0),
      coins: Math.floor(safeNum(body.coins, 0)),
      type: clampStr(body.type, 40, 'gameplay'),
      description: clampStr(body.description, 240, 'Game reward'),
      gameTitle: clampStr(body.gameTitle, 100) || undefined,
      status: body.status === 'processing' ? 'processing' : 'completed',
      payoutMethod: clampStr(body.payoutMethod, 32) || undefined,
      referenceCode: clampStr(body.referenceCode, 64) || undefined,
    });
    res.status(201).json({ transaction: row });
  } catch (error) {
    console.error('POST /api/sql/transactions failed:', error);
    res.status(500).json({ error: 'Unable to save transaction.' });
  }
});

app.post('/api/sql/withdrawals', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const body = req.body || {};
    const withdrawalKey = clampStr(body.id || body.withdrawalKey, 100).trim();
    if (!withdrawalKey) {
      res.status(400).json({ error: 'Withdrawal ID is required.' });
      return;
    }
    const row = await upsertWithdrawal(user.id, {
      withdrawalKey,
      amount: Math.max(0, safeNum(body.amount, 0)),
      payoutMethod: clampStr(body.payoutMethod, 32, 'paypal'),
      recipientAccount: clampStr(body.recipientAccount, 200),
      status: body.status === 'processing' ? 'processing' : 'completed',
      referenceCode: clampStr(body.referenceCode, 64),
    });
    res.status(201).json({ withdrawal: row });
  } catch (error) {
    console.error('POST /api/sql/withdrawals failed:', error);
    res.status(500).json({ error: 'Unable to save withdrawal.' });
  }
});

app.get('/api/sql/comments', async (req, res) => {
  try {
    const gameId = typeof req.query.gameId === 'string' ? clampStr(req.query.gameId, 80).trim() : undefined;
    const comments = await listGameComments(gameId || undefined);
    res.json({ comments });
  } catch (error) {
    console.error('GET /api/sql/comments failed:', error);
    res.status(500).json({ error: 'Unable to load comments.' });
  }
});

app.post('/api/sql/comments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const body = req.body || {};
    const gameId = clampStr(body.gameId, 80).trim();
    const text = clampStr(body.text, 500).trim();
    if (!gameId || !text) {
      res.status(400).json({ error: 'Game ID and comment text are required.' });
      return;
    }
    const commentKey = clampStr(body.commentKey || body.id, 100).trim() || `cmt_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const ratingVal = typeof body.rating === 'number' && Number.isFinite(body.rating)
      ? Math.min(5, Math.max(1, Math.round(body.rating)))
      : undefined;
    const row = await upsertGameComment(user.id, {
      commentKey,
      gameId,
      authorTag: clampStr(body.authorTag, 64, user.gamerTag),
      authorAvatar: clampStr(body.authorAvatar, 48, user.avatar),
      authorLevel: Math.max(1, Math.floor(safeNum(body.authorLevel, user.level))),
      text,
      rating: ratingVal,
    });
    res.status(201).json({ comment: row });
  } catch (error) {
    console.error('POST /api/sql/comments failed:', error);
    res.status(500).json({ error: 'Unable to post comment.' });
  }
});

app.post('/api/sql/comments/:commentKey/replies', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const commentKey = clampStr(req.params.commentKey, 100).trim();
    const text = clampStr(req.body?.text, 400).trim();
    if (!commentKey || !text) {
      res.status(400).json({ error: 'Reply text is required.' });
      return;
    }
    const updated = await addCommentReply(commentKey, {
      id: `rep_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      authorTag: clampStr(req.body?.authorTag, 64, user.gamerTag),
      authorAvatar: clampStr(req.body?.authorAvatar, 48, user.avatar),
      authorLevel: Math.max(1, Math.floor(safeNum(req.body?.authorLevel, user.level))),
      text,
      createdAt: new Date().toISOString(),
    });
    if (!updated) {
      res.status(404).json({ error: 'Comment not found.' });
      return;
    }
    res.status(201).json({ comment: updated });
  } catch (error) {
    console.error('POST /api/sql/comments/:key/replies failed:', error);
    res.status(500).json({ error: 'Unable to add reply.' });
  }
});

app.delete('/api/sql/comments/:commentKey', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const commentKey = clampStr(req.params.commentKey, 100).trim();
    const removed = await deleteGameCommentByOwner(user.id, commentKey);
    if (!removed) {
      res.status(404).json({ error: 'Comment not found or not owned by you.' });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/sql/comments failed:', error);
    res.status(500).json({ error: 'Unable to delete comment.' });
  }
});

app.post('/api/sql/follows/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const targetTag = clampStr(req.body?.targetTag, 64).trim();
    if (!targetTag) {
      res.status(400).json({ error: 'Target gamer tag is required.' });
      return;
    }
    const result = await toggleFollowRecord(user.id, clampStr(req.body?.followerTag, 64, user.gamerTag), targetTag);
    res.json(result);
  } catch (error) {
    console.error('POST /api/sql/follows/toggle failed:', error);
    res.status(500).json({ error: 'Unable to update follow status.' });
  }
});

app.get('/api/sql/custom-games', async (req, res) => {
  try {
    const games = await listAllCustomGames(100);
    res.json({ games });
  } catch (error) {
    console.error('GET /api/sql/custom-games failed:', error);
    res.status(500).json({ error: 'Unable to load custom games.' });
  }
});

app.post('/api/sql/custom-games', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const body = req.body || {};
    const gameKey = clampStr(body.id || body.gameKey, 100).trim();
    const title = clampStr(body.title, 100).trim();
    if (!gameKey || !title) {
      res.status(400).json({ error: 'Game ID and title are required.' });
      return;
    }
    const saved = await upsertCustomGame(user.id, {
      gameKey,
      title,
      subtitle: clampStr(body.subtitle, 160),
      category: clampStr(body.category, 48, 'Arcade'),
      creatorTag: clampStr(body.creatorTag, 64, user.gamerTag),
      payload: typeof body === 'object' ? body : {},
      playsCount: Math.max(0, Math.floor(safeNum(body.playsCount, 0))),
    });
    if (!saved) {
      res.status(403).json({ error: 'You do not have permission to edit this game.' });
      return;
    }
    res.status(201).json({ game: saved });
  } catch (error) {
    console.error('POST /api/sql/custom-games failed:', error);
    res.status(500).json({ error: 'Unable to save custom game.' });
  }
});

app.delete('/api/sql/custom-games/:gameKey', requireAuth, async (req: AuthRequest, res) => {
  try {
    const uid = req.user!.uid;
    const user = await getOrCreateUser(uid, req.user!.email ?? '');
    const gameKey = clampStr(req.params.gameKey, 100).trim();
    const removed = await deleteCustomGameByOwner(user.id, gameKey);
    if (!removed) {
      res.status(404).json({ error: 'Game not found or not owned by you.' });
      return;
    }
    res.json({ success: true });
  } catch (error) {
    console.error('DELETE /api/sql/custom-games failed:', error);
    res.status(500).json({ error: 'Unable to delete custom game.' });
  }
});

// API health endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    timestamp: new Date().toISOString(),
  });
});

// Vite middleware setup
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
