import React from 'react';
import {
  Box,
  Coins,
  Map as MapIcon,
  Music,
  Play,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlayerSave } from '../types/game';
import { AppLogo } from './AppLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface HomeScreenProps {
  save: PlayerSave;
  onPlayContinue: () => void;
  onOpenMap: () => void;
  onToggleMusic: () => void;
  onToggleSound: () => void;
  onToggle3D: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  save,
  onPlayContinue,
  onOpenMap,
  onToggleMusic,
  onToggleSound,
  onToggle3D,
}) => {
  const totalStars = Object.values(save.levels).reduce(
    (sum, lvl) => sum + lvl.stars,
    0
  );
  const completedCount = Object.values(save.levels).filter(
    (lvl) => lvl.stars > 0
  ).length;

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-sky-400 via-sky-300 to-cyan-100 px-4 pb-4 pt-3 text-slate-900 sm:px-5 sm:pb-6 sm:pt-5">
      {/* Animated sky clouds */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -right-12 -top-12 h-48 w-48 rounded-full bg-yellow-200/70 blur-2xl" />
        <div className="absolute right-6 top-6 h-14 w-14 rounded-full bg-gradient-to-br from-yellow-200 to-amber-300 shadow-[0_0_40px_rgba(253,224,71,0.85)] sm:h-16 sm:w-16" />

        <svg
          className="animate-cloud-slow absolute left-[-10%] top-[10%] w-40 opacity-90 sm:w-44"
          viewBox="0 0 180 80"
          fill="white"
        >
          <circle cx="45" cy="48" r="24" />
          <circle cx="82" cy="34" r="30" />
          <circle cx="122" cy="46" r="24" />
          <rect x="40" y="46" width="88" height="26" rx="13" />
        </svg>

        <svg
          className="animate-cloud-fast absolute right-[-8%] top-[24%] w-32 opacity-85 sm:w-36"
          viewBox="0 0 180 80"
          fill="white"
        >
          <circle cx="45" cy="48" r="24" />
          <circle cx="82" cy="34" r="30" />
          <circle cx="122" cy="46" r="24" />
          <rect x="40" y="46" width="88" height="26" rx="13" />
        </svg>

        <svg
          className="animate-cloud-slow absolute left-[10%] top-[44%] w-28 opacity-70 sm:w-32"
          viewBox="0 0 180 80"
          fill="white"
        >
          <circle cx="45" cy="48" r="24" />
          <circle cx="82" cy="34" r="30" />
          <circle cx="122" cy="46" r="24" />
          <rect x="40" y="46" width="88" height="26" rx="13" />
        </svg>

        <div className="absolute -bottom-16 -left-16 h-40 w-[130%] rounded-[100%] bg-gradient-to-b from-emerald-400 to-emerald-600 shadow-inner sm:h-44" />
        <div className="absolute -bottom-24 -right-16 h-36 w-[110%] rounded-[100%] bg-gradient-to-b from-green-500 to-emerald-700 sm:h-40" />
      </div>

      {/* Top stats bar */}
      <header className="relative z-10 flex w-full shrink-0 items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 rounded-2xl border-2 border-white/80 bg-white/85 px-3 py-1.5 shadow-[0_3px_0_rgba(14,116,144,0.25)] backdrop-blur-sm">
          <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
          <span className="font-mono text-xs font-extrabold tabular-nums text-indigo-950 sm:text-sm">
            {totalStars}/150
          </span>
        </div>

        <div className="flex items-center gap-1.5 rounded-2xl border-2 border-white/80 bg-white/85 px-3 py-1.5 shadow-[0_3px_0_rgba(14,116,144,0.25)] backdrop-blur-sm">
          <Coins className="h-4 w-4 text-amber-500" />
          <span className="font-mono text-xs font-extrabold tabular-nums text-indigo-950 sm:text-sm">
            {save.coins.toLocaleString()}
          </span>
        </div>
      </header>

      {/* Center Logo & Chunky 3D Title */}
      <main className="relative z-10 flex w-full flex-1 flex-col items-center justify-center text-center">
        <div className="animate-float-gentle mb-2 rounded-[24px] border-4 border-white/80 bg-white/30 p-1.5 shadow-xl backdrop-blur-sm sm:mb-3 sm:rounded-[28px] sm:p-2">
          <AppLogo size={80} className="h-16 w-16 sm:h-24 sm:w-24" />
        </div>

        <h1
          className="font-display select-none text-4xl font-bold tracking-tight text-white sm:text-6xl"
          style={{
            WebkitTextStroke: '2.5px #1e1b4b',
            textShadow:
              '0 4px 0 #1e1b4b, 0 7px 0 #ea580c, 0 12px 20px rgba(30,27,75,0.45)',
          }}
        >
          BLOCK OUT!
        </h1>
        <p className="mt-1.5 text-xs font-bold text-indigo-950/85 sm:mt-2 sm:text-sm">
          Slide studded bricks through matching gates · 50 Levels
        </p>

        {/* Primary Play / Continue CTA */}
        <div className="mt-4 flex w-full flex-col gap-2.5 sm:mt-7 sm:gap-3">
          <button
            onClick={onPlayContinue}
            className="group relative flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-amber-200 bg-gradient-to-b from-orange-400 via-orange-500 to-orange-600 px-5 py-3 font-display text-xl font-bold text-white shadow-[0_6px_0_#9a3412,0_12px_20px_rgba(154,52,18,0.38)] transition active:translate-y-1 active:shadow-[0_2px_0_#9a3412] sm:min-h-[58px] sm:text-2xl"
          >
            <Play className="h-6 w-6 fill-white text-white transition-transform group-hover:scale-110 sm:h-7 sm:w-7" />
            <span className="whitespace-nowrap">
              {completedCount > 0 ? `Continue · Lv ${save.currentLevel}` : 'Play · Level 1'}
            </span>
          </button>

          <button
            onClick={onOpenMap}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-indigo-200 bg-gradient-to-b from-indigo-500 to-indigo-700 px-5 py-2.5 font-display text-base font-bold text-white shadow-[0_5px_0_#312e81,0_10px_18px_rgba(49,46,129,0.28)] transition active:translate-y-1 active:shadow-[0_2px_0_#312e81] sm:min-h-[50px] sm:text-lg"
          >
            <MapIcon className="h-5 w-5" />
            <span className="whitespace-nowrap">Level Map (50)</span>
          </button>
        </div>

        {/* Audio & 3D Toggle Controls */}
        <div className="mt-3.5 grid w-full grid-cols-3 gap-2 sm:mt-5 sm:gap-2.5">
          <button
            onClick={onToggleMusic}
            aria-pressed={save.musicEnabled}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-1.5 py-1.5 text-[11px] font-extrabold transition active:translate-y-0.5 sm:text-xs ${
              save.musicEnabled
                ? 'border-white bg-white/90 text-indigo-950 shadow-[0_4px_0_rgba(30,27,75,0.2)]'
                : 'border-white/50 bg-white/45 text-slate-600'
            }`}
          >
            <Music className={`h-4 w-4 ${save.musicEnabled ? 'text-orange-500' : 'text-slate-500'}`} />
            <span className="whitespace-nowrap">Music: {save.musicEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            onClick={onToggleSound}
            aria-pressed={save.soundEnabled}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-1.5 py-1.5 text-[11px] font-extrabold transition active:translate-y-0.5 sm:text-xs ${
              save.soundEnabled
                ? 'border-white bg-white/90 text-indigo-950 shadow-[0_4px_0_rgba(30,27,75,0.2)]'
                : 'border-white/50 bg-white/45 text-slate-600'
            }`}
          >
            {save.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-500" />
            )}
            <span className="whitespace-nowrap">Sound: {save.soundEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            onClick={onToggle3D}
            aria-pressed={save.tilt3D}
            className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-2xl border-2 px-1.5 py-1.5 text-[11px] font-extrabold transition active:translate-y-0.5 sm:text-xs ${
              save.tilt3D
                ? 'border-purple-200 bg-purple-600 text-white shadow-[0_4px_0_#4c1d95]'
                : 'border-white bg-white/90 text-indigo-950 shadow-[0_4px_0_rgba(30,27,75,0.2)]'
            }`}
          >
            <Box className="h-4 w-4" />
            <span className="whitespace-nowrap">3D View: {save.tilt3D ? 'On' : 'Off'}</span>
          </button>
        </div>

        <div className="mt-3">
          <PWAInstallButton />
        </div>
      </main>

      <footer className="relative z-10 flex w-full shrink-0 items-center justify-center pt-1">
        <div className="flex items-center gap-1.5 rounded-xl bg-indigo-950/35 px-3 py-1 text-xs font-bold text-white backdrop-blur-xs">
          <span>{completedCount} / 50 Cleared</span>
        </div>
      </footer>
    </div>
  );
};
