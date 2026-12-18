import React from 'react';
import {
  ArrowRight,
  Bomb,
  Box,
  Clock,
  Coins,
  Map as MapIcon,
  Music,
  Play,
  RotateCcw,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { LevelDef } from '../types/game';

interface PauseModalProps {
  level: LevelDef;
  musicEnabled: boolean;
  soundEnabled: boolean;
  tilt3D: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuitToMap: () => void;
  onToggleMusic: () => void;
  onToggleSound: () => void;
  onToggle3D: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  level,
  musicEnabled,
  soundEnabled,
  tilt3D,
  onResume,
  onRestart,
  onQuitToMap,
  onToggleMusic,
  onToggleSound,
  onToggle3D,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/75 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border-4 border-purple-400 bg-gradient-to-b from-indigo-900 to-indigo-950 p-6 text-white shadow-2xl">
        <h2 className="text-center font-display text-3xl font-bold text-white">
          Paused
        </h2>
        <p className="mt-1 text-center text-xs font-bold text-indigo-200">
          Level {level.id} · {level.name}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2">
          <button
            onClick={onToggleMusic}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border-2 text-xs font-bold ${
              musicEnabled
                ? 'border-amber-300 bg-indigo-800 text-white'
                : 'border-indigo-700 bg-indigo-950/60 text-indigo-400'
            }`}
          >
            <Music className="h-4 w-4" />
            <span>Music</span>
          </button>

          <button
            onClick={onToggleSound}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border-2 text-xs font-bold ${
              soundEnabled
                ? 'border-amber-300 bg-indigo-800 text-white'
                : 'border-indigo-700 bg-indigo-950/60 text-indigo-400'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
            <span>Sound</span>
          </button>

          <button
            onClick={onToggle3D}
            className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl border-2 text-xs font-bold ${
              tilt3D
                ? 'border-purple-300 bg-purple-700 text-white'
                : 'border-indigo-700 bg-indigo-950/60 text-indigo-300'
            }`}
          >
            <Box className="h-4 w-4" />
            <span>3D Tilt</span>
          </button>
        </div>

        <div className="mt-5 flex flex-col gap-3">
          <button
            onClick={onResume}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 font-display text-lg font-bold text-white shadow-[0_5px_0_#065f46] active:translate-y-0.5"
          >
            <Play className="h-5 w-5 fill-white" />
            <span>Resume</span>
          </button>

          <button
            onClick={onRestart}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-600 font-display text-base font-bold text-white shadow-[0_4px_0_#9a3412] active:translate-y-0.5"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Restart Level</span>
          </button>

          <button
            onClick={onQuitToMap}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-indigo-600 bg-indigo-900/90 font-display text-base font-bold text-indigo-100 active:translate-y-0.5"
          >
            <MapIcon className="h-4 w-4" />
            <span>Level Map</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface WinModalProps {
  level: LevelDef;
  stars: number;
  moves: number;
  gemCoins: number;
  hasNextLevel: boolean;
  onNextLevel: () => void;
  onReplay: () => void;
  onQuitToMap: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  level,
  stars,
  moves,
  gemCoins,
  hasNextLevel,
  onNextLevel,
  onReplay,
  onQuitToMap,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/75 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border-4 border-amber-300 bg-gradient-to-b from-purple-800 via-indigo-900 to-indigo-950 p-6 text-center text-white shadow-2xl">
        <div className="mx-auto -mt-11 mb-2 inline-block rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-amber-400 to-orange-500 px-5 py-1.5 font-display text-lg font-bold text-indigo-950 shadow-lg">
          LEVEL {level.id} CLEARED!
        </div>

        {/* 3 Stars */}
        <div className="my-4 flex items-center justify-center gap-3">
          {[1, 2, 3].map((idx) => (
            <Star
              key={idx}
              className={`transition-all duration-300 ${
                idx === 2 ? '-translate-y-2 h-12 w-12' : 'h-10 w-10'
              } ${
                idx <= stars
                  ? 'fill-amber-300 text-amber-400 drop-shadow-[0_0_12px_rgba(252,211,77,0.85)]'
                  : 'fill-indigo-950/60 text-indigo-700'
              }`}
            />
          ))}
        </div>

        {/* Moves & Par */}
        <p className="text-sm font-bold text-indigo-200">
          Moves: <span className="font-mono text-white tabular-nums">{moves}</span>{' '}
          <span className="text-indigo-400">/ Par {level.par}</span>
        </p>

        {/* Coins Reward */}
        <div className="mt-4 flex flex-col items-center gap-1 rounded-2xl border border-amber-400/40 bg-indigo-950/70 py-3">
          <div className="flex items-center gap-2 font-display text-2xl font-bold text-amber-300">
            <Coins className="h-6 w-6 text-amber-400" />
            <span>+150 coins</span>
          </div>
          {gemCoins > 0 && (
            <span className="text-xs font-extrabold text-emerald-300">
              +{gemCoins} Gem Bonus Coins!
            </span>
          )}
        </div>

        <div className="mt-5 flex flex-col gap-3">
          {hasNextLevel && (
            <button
              onClick={onNextLevel}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 font-display text-xl font-bold text-white shadow-[0_5px_0_#065f46] active:translate-y-0.5"
            >
              <span>Next Level</span>
              <ArrowRight className="h-5 w-5" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onReplay}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-indigo-600 bg-indigo-800/90 font-display text-sm font-bold text-white active:translate-y-0.5"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Replay</span>
            </button>
            <button
              onClick={onQuitToMap}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl border-2 border-indigo-600 bg-indigo-800/90 font-display text-sm font-bold text-white active:translate-y-0.5"
            >
              <MapIcon className="h-4 w-4" />
              <span>Map</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface LoseModalProps {
  reason: 'time' | 'bomb';
  onRetry: () => void;
  onQuitToMap: () => void;
}

export const LoseModal: React.FC<LoseModalProps> = ({
  reason,
  onRetry,
  onQuitToMap,
}) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-indigo-950/75 p-4 backdrop-blur-sm">
      <div className="animate-pop-in w-full max-w-sm rounded-3xl border-4 border-red-400 bg-gradient-to-b from-rose-950 via-indigo-950 to-slate-950 p-6 text-center text-white shadow-2xl">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-600/90 shadow-lg">
          {reason === 'bomb' ? (
            <Bomb className="h-8 w-8 text-amber-300" />
          ) : (
            <Clock className="h-8 w-8 text-white" />
          )}
        </div>

        <h2 className="font-display text-3xl font-bold text-white">
          {reason === 'bomb' ? 'Bomb Exploded!' : "Time's Up!"}
        </h2>
        <p className="mt-1.5 text-sm font-semibold text-rose-200">
          {reason === 'bomb'
            ? 'Clear the bomb block before its move counter hits zero!'
            : 'Use Freeze or clear gates faster on your next run!'}
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <button
            onClick={onRetry}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-b from-orange-400 to-orange-600 font-display text-xl font-bold text-white shadow-[0_5px_0_#9a3412] active:translate-y-0.5"
          >
            <RotateCcw className="h-5 w-5" />
            <span>Try Again</span>
          </button>
          <button
            onClick={onQuitToMap}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-indigo-600 bg-indigo-900/80 font-display text-base font-bold text-indigo-100 active:translate-y-0.5"
          >
            <MapIcon className="h-4 w-4" />
            <span>Level Map</span>
          </button>
        </div>
      </div>
    </div>
  );
};
