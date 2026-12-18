import React from 'react';
import { X, Volume2, VolumeX, Trophy, Info, Maximize2, Banknote, Coins } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { SnakeGame } from './games/SnakeGame';
import { OrbitTapGame } from './games/OrbitTapGame';
import { Game2048 } from './games/Game2048';
import { MinesweeperGame } from './games/MinesweeperGame';
import { BrickBreakerGame } from './games/BrickBreakerGame';
import { ChessGame } from './games/ChessGame';
import { WordleGame } from './games/WordleGame';
import { FlappyBirdGame } from './games/FlappyBirdGame';
import { GalaxyDefenderGame } from './games/GalaxyDefenderGame';
import { GenericArcadeGame } from './games/GenericArcadeGame';
import { DressUpGame } from './games/DressUpGame';
import { SpeedMathGame } from './games/SpeedMathGame';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { WhackAMoleGame } from './games/WhackAMoleGame';
import { SimonPatternGame } from './games/SimonPatternGame';
import { KnifeThrowGame } from './games/KnifeThrowGame';
import { FruitSliceGame } from './games/FruitSliceGame';
import { NeonTicTacToeGame } from './games/NeonTicTacToeGame';
import { PopItGame } from './games/PopItGame';
import { ConnectFourGame } from './games/ConnectFourGame';
import { TriviaQuizGame } from './games/TriviaQuizGame';
import { ActionMiniGame } from './games/ActionMiniGame';
import { CustomGamePlayer } from './games/CustomGamePlayer';
import { SubwaySurfersGame } from './games/SubwaySurfersGame';
import { CandyCrushGame } from './games/CandyCrushGame';
import { HelixJumpGame } from './games/HelixJumpGame';
import { StackTowerGame } from './games/StackTowerGame';
import { HillClimbGame } from './games/HillClimbGame';
import { AngrySlingshotGame } from './games/AngrySlingshotGame';
import { GameArtworkIcon } from './games/GameSprites';

export const GameModal: React.FC = () => {
  const { activeGame, closeGame, soundEnabled, toggleSound, viewGameDetails, stats, wallet, setActiveTab } = useGame();

  if (!activeGame) return null;

  const gameStats = stats[activeGame.id] || { highScore: 0, timesPlayed: 0 };

  const renderGameContent = () => {
    if (activeGame.isCustom || activeGame.customConfig || activeGame.id.startsWith('custom-')) {
      return <CustomGamePlayer game={activeGame} />;
    }

    switch (activeGame.id) {
      case 'sone-snake':
        return <SnakeGame />;
      case 'orbit-tap':
        return <OrbitTapGame />;
      case 'sone-2048':
        return <Game2048 />;
      case 'minesweeper':
        return <MinesweeperGame />;
      case 'brick-breaker':
        return <BrickBreakerGame />;
      case 'sone-chess':
        return <ChessGame />;
      case 'sone-wordle':
        return <WordleGame />;
      case 'sone-flappy':
        return <FlappyBirdGame />;
      case 'galaxy-defender':
        return <GalaxyDefenderGame />;
      case 'dress-up-star':
        return <DressUpGame />;
      case 'speed-math':
        return <SpeedMathGame />;
      case 'memory-match':
        return <MemoryMatchGame />;
      case 'whack-a-mole':
        return <WhackAMoleGame />;
      case 'simon-pattern':
        return <SimonPatternGame />;
      case 'knife-throw':
        return <KnifeThrowGame />;
      case 'fruit-ninja':
        return <FruitSliceGame />;
      case 'neon-tictactoe':
        return <NeonTicTacToeGame />;
      case 'bubble-popit':
        return <PopItGame />;
      case 'connect-four':
        return <ConnectFourGame />;
      case 'quiz-trivia':
        return <TriviaQuizGame />;
      case 'rhythm-tiles':
        return (
          <ActionMiniGame
            gameId="rhythm-tiles"
            gameTitle="Neon Rhythm Maestro"
            category="Arcade"
            primaryColor="#06b6d4"
            description="Tap falling neon music keys in sync with the beat."
            mechanic="rhythm"
          />
        );
      case 'speed-typer':
        return (
          <ActionMiniGame
            gameId="speed-typer"
            gameTitle="Typing Speed Racer"
            category="Arcade"
            primaryColor="#10b981"
            description="Type the target words quickly before time expires."
            mechanic="typing"
          />
        );
      case 'penalty-kick':
        return (
          <ActionMiniGame
            gameId="penalty-kick"
            gameTitle="Soccer Penalty Striker"
            category="Sports"
            primaryColor="#16a34a"
            description="Strike past the diving goalkeeper into the corners."
            mechanic="penalty"
          />
        );
      case 'burger-stack':
        return (
          <ActionMiniGame
            gameId="burger-stack"
            gameTitle="Burger Chef Rush"
            category="Casual"
            primaryColor="#ca8a04"
            description="Stack customer burger tickets in the exact requested sequence."
            mechanic="burger"
          />
        );
      case 'darts-bullseye':
        return (
          <ActionMiniGame
            gameId="darts-bullseye"
            gameTitle="Darts 501 Bullseye Pro"
            category="Sports"
            primaryColor="#e11d48"
            description="Time your throw to strike the 50-point bullseye."
            mechanic="darts"
          />
        );
      case 'pixel-crosser':
        return (
          <ActionMiniGame
            gameId="pixel-crosser"
            gameTitle="Pixel Crossy Road"
            category="Retro"
            primaryColor="#059669"
            description="Hop through busy traffic lanes and across rivers."
            mechanic="hopper"
          />
        );
      case 'color-bounce':
        return (
          <ActionMiniGame
            gameId="color-bounce"
            gameTitle="Chromatic Color Switch"
            category="Arcade"
            primaryColor="#9333ea"
            description="Bounce upward and match rotating colored rings."
            mechanic="hopper"
          />
        );
      case 'gravity-lander':
        return (
          <ActionMiniGame
            gameId="gravity-lander"
            gameTitle="Lunar Gravity Lander"
            category="Retro"
            primaryColor="#475569"
            description="Throttle thrusters for a soft touchdown on lunar pad."
            mechanic="hopper"
          />
        );
      case 'pinball-arcade':
        return (
          <ActionMiniGame
            gameId="pinball-arcade"
            gameTitle="Neon Pinball Wizard"
            category="Retro"
            primaryColor="#f59e0b"
            description="Launch ball and hit bumpers for multiplier combos."
            mechanic="hopper"
          />
        );
      case 'sliding-puzzle':
        return (
          <ActionMiniGame
            gameId="sliding-puzzle"
            gameTitle="Number Slide 15"
            category="Puzzle"
            primaryColor="#3b82f6"
            description="Slide tiles into ascending numerical order 1 to 15."
            mechanic="sliding15"
          />
        );
      case 'bubble-shooter':
        return <GenericArcadeGame gameId="bubble-shooter" gameTitle="Bubble Pop Party" actionVerb="Pop Bubble" scoreLabel="Points" />;
      case 'tower-defense':
        return <GenericArcadeGame gameId="tower-defense" gameTitle="Castle Defense TD" actionVerb="Cast Spell" scoreLabel="Gold" />;
      case 'match-3':
        return <GenericArcadeGame gameId="match-3" gameTitle="Crystal Gem Match" actionVerb="Swap Gem" scoreLabel="Gems" />;
      case 'solitaire':
        return <GenericArcadeGame gameId="solitaire" gameTitle="Classic Solitaire Pro" actionVerb="Draw Card" scoreLabel="Score" />;
      case 'basketball-hoops':
        return <GenericArcadeGame gameId="basketball-hoops" gameTitle="Hoop Legend" actionVerb="Shoot Hoop" scoreLabel="Points" />;
      case 'jetpack-runner':
        return <GenericArcadeGame gameId="jetpack-runner" gameTitle="Jetpack Sky Rush" actionVerb="Boost Ion" scoreLabel="Meters" />;
      case 'subway-surfers':
        return <SubwaySurfersGame />;
      case 'candy-crush':
        return <CandyCrushGame />;
      case 'helix-jump':
        return <HelixJumpGame />;
      case 'stack-tower':
        return <StackTowerGame />;
      case 'hill-climb':
        return <HillClimbGame />;
      case 'angry-slingshot':
        return <AngrySlingshotGame />;
      case 'temple-run':
        return (
          <ActionMiniGame
            gameId="temple-run"
            gameTitle="Temple Relic Escape"
            category="Action"
            primaryColor="#d97706"
            description="Sprint down ancient temple ruins and dodge cursed obstacles."
            mechanic="hopper"
          />
        );
      case 'cut-rope':
        return (
          <ActionMiniGame
            gameId="cut-rope"
            gameTitle="Cut Candy Monster"
            category="Puzzle"
            primaryColor="#16a34a"
            description="Slice dangling ropes to feed the cute green candy monster."
            mechanic="burger"
          />
        );
      case 'bottle-flip':
        return (
          <ActionMiniGame
            gameId="bottle-flip"
            gameTitle="Bottle Flip 3D Master"
            category="Casual"
            primaryColor="#0284c7"
            description="Time the rotation flip to land the bottle upright on tables."
            mechanic="darts"
          />
        );
      case 'plants-zombies':
        return <GenericArcadeGame gameId="plants-zombies" gameTitle="Plants Garden Defense" actionVerb="Plant Peashooter" scoreLabel="Sun Energy" />;
      case 'clash-royale':
        return <GenericArcadeGame gameId="clash-royale" gameTitle="Clash Kingdom Towers" actionVerb="Deploy Troop" scoreLabel="Trophies" />;
      case 'brawl-stars':
        return <GenericArcadeGame gameId="brawl-stars" gameTitle="Brawl Squad Arena" actionVerb="Super Blaster" scoreLabel="Gems" />;
      case 'asphalt-drift':
        return <GenericArcadeGame gameId="asphalt-drift" gameTitle="Asphalt Turbo Nitro" actionVerb="Nitro Boost" scoreLabel="Meters" />;
      case 'pubg-survival':
        return <GenericArcadeGame gameId="pubg-survival" gameTitle="Battleground Survival" actionVerb="Airdrop Loot" scoreLabel="Survival Score" />;
      case 'geometry-dash':
        return <GenericArcadeGame gameId="geometry-dash" gameTitle="Geometry Neon Jump" actionVerb="Rhythm Hop" scoreLabel="Attempts" />;
      case 'talking-tom':
        return <GenericArcadeGame gameId="talking-tom" gameTitle="Talking Pet Mimic Rush" actionVerb="Feed & Pet" scoreLabel="Friendship" />;
      default: {
        let hash = 2166136261;
        for (let i = 0; i < activeGame.id.length; i++) {
          hash ^= activeGame.id.charCodeAt(i);
          hash = Math.imul(hash, 16777619);
        }
        const pick = (hash >>> 0);

        type ModeSpec =
          | { kind: 'action'; mechanic: 'rhythm' | 'typing' | 'penalty' | 'burger' | 'darts' | 'hopper' | 'sliding15' }
          | { kind: 'generic'; verb: string; label: string };

        const pools: Record<string, ModeSpec[]> = {
          Racing: [
            { kind: 'action', mechanic: 'hopper' },
            { kind: 'generic', verb: 'Nitro Boost', label: 'Meters' },
            { kind: 'action', mechanic: 'rhythm' },
          ],
          Sports: [
            { kind: 'action', mechanic: 'penalty' },
            { kind: 'action', mechanic: 'darts' },
            { kind: 'generic', verb: 'Clutch Shot', label: 'Points' },
          ],
          Puzzle: [
            { kind: 'action', mechanic: 'sliding15' },
            { kind: 'action', mechanic: 'typing' },
            { kind: 'generic', verb: 'Solve Node', label: 'Gems' },
          ],
          Casual: [
            { kind: 'action', mechanic: 'burger' },
            { kind: 'action', mechanic: 'rhythm' },
            { kind: 'generic', verb: 'Pop Charm', label: 'Points' },
          ],
          'Fashion & Casual': [
            { kind: 'action', mechanic: 'rhythm' },
            { kind: 'action', mechanic: 'burger' },
            { kind: 'generic', verb: 'Style Look', label: 'Stars' },
          ],
          Strategy: [
            { kind: 'action', mechanic: 'typing' },
            { kind: 'action', mechanic: 'sliding15' },
            { kind: 'generic', verb: 'Deploy Squad', label: 'Trophies' },
          ],
          Retro: [
            { kind: 'action', mechanic: 'hopper' },
            { kind: 'action', mechanic: 'rhythm' },
            { kind: 'action', mechanic: 'darts' },
            { kind: 'generic', verb: 'Fire Laser', label: 'Score' },
          ],
          Arcade: [
            { kind: 'action', mechanic: 'rhythm' },
            { kind: 'action', mechanic: 'hopper' },
            { kind: 'action', mechanic: 'darts' },
            { kind: 'generic', verb: 'Tap Pulse', label: 'Combo' },
          ],
          Action: [
            { kind: 'action', mechanic: 'hopper' },
            { kind: 'action', mechanic: 'typing' },
            { kind: 'action', mechanic: 'darts' },
            { kind: 'generic', verb: 'Strike Combo', label: 'Points' },
          ],
        };

        const pool = pools[activeGame.category] || pools.Arcade;
        const spec = pool[pick % pool.length];

        if (spec.kind === 'action') {
          return (
            <ActionMiniGame
              gameId={activeGame.id}
              gameTitle={activeGame.title}
              category={activeGame.category}
              primaryColor={activeGame.themeColor}
              description={activeGame.description}
              mechanic={spec.mechanic}
            />
          );
        }

        return (
          <GenericArcadeGame
            gameId={activeGame.id}
            gameTitle={activeGame.title}
            actionVerb={spec.verb}
            scoreLabel={spec.label}
          />
        );
      }
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/95 animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl max-h-[96vh] flex flex-col bg-[#141414] border border-neutral-800 rounded-3xl shadow-2xl overflow-hidden">
        {/* Game Modal Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3 border-b border-neutral-800/80 bg-neutral-900/60">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-md p-1.5"
              style={{ background: activeGame.themeColor }}
            >
              <GameArtworkIcon
                gameId={activeGame.id}
                engine={activeGame.customConfig?.engine}
                customToken={
                  activeGame.customConfig?.catcherConfig?.playerEmoji ||
                  activeGame.customConfig?.flappyConfig?.characterEmoji ||
                  activeGame.customConfig?.whackConfig?.targetEmoji
                }
                className="w-7 h-7"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white font-display leading-tight">{activeGame.title}</h2>
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                  {activeGame.category}
                </span>
                {activeGame.rewardRate && (
                  <span className="hidden md:inline-flex items-center gap-1 text-[11px] font-bold font-mono px-2 py-0.5 rounded-full bg-emerald-950/90 text-emerald-300 border border-emerald-500/40">
                    <Banknote className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{activeGame.rewardRate}</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-neutral-400 hidden sm:block">{activeGame.subtitle}</p>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              id="game-sound-toggle-btn"
              onClick={toggleSound}
              className="w-9 h-9 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center border border-neutral-700/60 transition-colors"
              title={soundEnabled ? 'Mute Sound' : 'Enable Sound'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-red-400" />}
            </button>

            <button
              id="game-info-btn"
              onClick={() => viewGameDetails(activeGame)}
              className="w-9 h-9 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white flex items-center justify-center border border-neutral-700/60 transition-colors"
              title="View Achievements & Info"
            >
              <Info className="w-4 h-4" />
            </button>

            <button
              id="game-close-btn"
              onClick={closeGame}
              className="w-9 h-9 rounded-xl bg-neutral-800/80 hover:bg-red-900/40 text-neutral-300 hover:text-red-400 flex items-center justify-center border border-neutral-700/60 transition-colors"
              title="Exit Game"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Game Viewport Container */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 flex flex-col items-center justify-center min-h-[460px]">
          {renderGameContent()}
        </div>

        {/* Footer controls hint */}
        <div className="px-4 py-2.5 bg-neutral-950/90 border-t border-neutral-900 flex items-center justify-between text-xs text-neutral-400 gap-2">
          <div className="flex items-center gap-2 truncate">
            <span>High Score: <strong className="text-amber-400 font-mono">{gameStats.highScore}</strong></span>
            <span>•</span>
            <button
              onClick={() => {
                closeGame();
                setActiveTab('rewards');
              }}
              className="text-emerald-400 hover:text-emerald-300 font-mono font-bold flex items-center gap-1 hover:underline"
            >
              <Banknote className="w-3.5 h-3.5" />
              Wallet: ${wallet.cashBalance.toFixed(2)}
            </button>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={() => viewGameDetails(activeGame)}
              className="text-[#34a853] hover:underline font-semibold text-xs flex items-center gap-1"
            >
              <Trophy className="w-3.5 h-3.5" />
              Achievements
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
