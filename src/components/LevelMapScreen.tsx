import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Bomb,
  CheckSquare,
  Coins,
  Gem,
  Grid2X2,
  Lock,
  PlusSquare,
  Snowflake,
  Star,
} from 'lucide-react';
import type { LevelDef, PlayerSave } from '../types/game';

interface LevelMapScreenProps {
  levels: LevelDef[];
  save: PlayerSave;
  onSelectLevel: (levelId: number) => void;
  onBackHome: () => void;
}

export const LevelMapScreen: React.FC<LevelMapScreenProps> = ({
  levels,
  save,
  onSelectLevel,
  onBackHome,
}) => {
  const currentRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);

  const totalStars = Object.values(save.levels).reduce(
    (sum, l) => sum + l.stars,
    0
  );

  const getTierHeader = (tier: LevelDef['tier']) => {
    switch (tier) {
      case 'Easy':
        return { label: 'World 1 · Easy Warmup (1–10)', color: 'from-emerald-500 to-teal-600' };
      case 'Medium':
        return { label: 'World 2 · Shaped Arenas & Frost (11–20)', color: 'from-sky-500 to-indigo-600' };
      case 'Hard':
        return { label: 'World 3 · Gems & Checkerboard (21–30)', color: 'from-orange-500 to-red-600' };
      case 'Expert':
        return { label: 'World 4 · Plus-Gates & 7×7 Grids (31–40)', color: 'from-rose-600 to-purple-700' };
      case 'Master':
        return { label: 'World 5 · Bomb Countdown Master (41–50)', color: 'from-red-700 to-rose-950' };
    }
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden bg-gradient-to-b from-indigo-950 via-[#241c6b] to-indigo-950 text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-indigo-800/70 bg-indigo-950/90 px-3 py-2.5 backdrop-blur-md sm:px-4 sm:py-3">
        <button
          onClick={onBackHome}
          className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-indigo-700 bg-indigo-900/90 text-white transition active:scale-95 sm:min-h-[44px] sm:min-w-[44px]"
          aria-label="Back to Home"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <h1 className="font-display text-lg font-bold tracking-tight text-white sm:text-xl">
          Level Map
        </h1>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-indigo-900/90 px-2 py-1.5 text-xs font-extrabold tabular-nums sm:px-2.5">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{totalStars}</span>
          </div>
          <div className="flex items-center gap-1 rounded-xl bg-indigo-900/90 px-2 py-1.5 text-xs font-extrabold tabular-nums sm:px-2.5">
            <Coins className="h-3.5 w-3.5 text-amber-400" />
            <span>{save.coins}</span>
          </div>
        </div>
      </header>

      {/* Scrollable Winding Path */}
      <div className="mx-auto flex w-full flex-1 flex-col gap-3 px-3 pb-10 pt-3 sm:px-4 sm:pb-12 sm:pt-4">
        {levels.map((lvl, index) => {
          const prevTier = index > 0 ? levels[index - 1].tier : null;
          const showTierBanner = lvl.tier !== prevTier;
          const tierInfo = getTierHeader(lvl.tier);

          const prog = save.levels[lvl.id] ?? {
            stars: 0,
            bestMoves: null,
            unlocked: lvl.id === 1,
          };
          const isCurrent = lvl.id === save.currentLevel && prog.unlocked;

          // Compact winding offsets so nodes never clip on 320px-360px screens
          const offsets = [0, 20, 32, 20, 0, -20, -32, -20];
          const shiftX = offsets[index % offsets.length];

          const hasIce = lvl.blocks.some((b) => (b.iceCount ?? 0) > 0);
          const hasBomb = lvl.blocks.some((b) => (b.bombMoves ?? 0) > 0);
          const hasGem = lvl.blocks.some((b) => b.hasGem);
          const hasPlusGate = lvl.gates.some((g) => (g.unlockAfter ?? 0) > 0);

          const diffStyle =
            lvl.difficultyLabel === 'Super Hard'
              ? 'bg-red-600 text-white border-red-400'
              : lvl.difficultyLabel === 'Hard Level'
              ? 'bg-orange-600 text-white border-orange-400'
              : 'bg-emerald-600 text-white border-emerald-400';

          return (
            <React.Fragment key={lvl.id}>
              {showTierBanner && (
                <div
                  className={`mt-2 rounded-2xl bg-gradient-to-r ${tierInfo.color} px-3.5 py-2 text-center font-display text-xs font-bold text-white shadow-md sm:mt-3 sm:px-4 sm:py-2.5 sm:text-sm`}
                >
                  {tierInfo.label}
                </div>
              )}

              <div className="relative flex flex-col items-center py-0.5 sm:py-1">
                {index > 0 && !showTierBanner && (
                  <div className="mb-1 h-4 w-1 rounded-full bg-indigo-500/40" />
                )}

                <button
                  ref={isCurrent ? currentRef : undefined}
                  disabled={!prog.unlocked}
                  onClick={() => onSelectLevel(lvl.id)}
                  style={{ transform: `translateX(${shiftX}px)` }}
                  className={`relative flex w-52 items-center justify-between gap-2 rounded-2xl border-2 px-3 py-2 text-left transition active:scale-95 sm:w-60 sm:px-3.5 sm:py-2.5 ${
                    !prog.unlocked
                      ? 'cursor-not-allowed border-indigo-900 bg-indigo-950/75 opacity-60'
                      : isCurrent
                      ? 'border-amber-300 bg-gradient-to-b from-orange-500 to-orange-600 shadow-[0_6px_0_#9a3412,0_0_24px_rgba(251,146,60,0.5)]'
                      : 'border-purple-400/60 bg-gradient-to-b from-purple-700 to-indigo-800 shadow-[0_5px_0_#312e81]'
                  }`}
                >
                  {/* Level Number & Name */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-base font-bold text-white">
                        Lv {lvl.id}
                      </span>
                      <span
                        className={`rounded-md border px-1.5 py-0.2 text-[10px] font-extrabold ${diffStyle}`}
                      >
                        {lvl.difficultyLabel}
                      </span>
                    </div>
                    <p className="truncate text-xs font-semibold text-indigo-100">
                      {lvl.name}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[10px] font-bold text-indigo-200">
                      <span>
                        {lvl.cols}×{lvl.rows}
                      </span>
                      {prog.bestMoves !== null && (
                        <span className="tabular-nums text-amber-200">
                          Best: {prog.bestMoves} (Par {lvl.par})
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Right Status: Lock or Stars + Mechanic icons */}
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    {!prog.unlocked ? (
                      <Lock className="h-5 w-5 text-indigo-400" />
                    ) : (
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= prog.stars
                                ? 'fill-amber-300 text-amber-300'
                                : 'text-indigo-950/50 fill-indigo-950/40'
                            }`}
                          />
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-1 text-indigo-100/90">
                      {lvl.checkerboard && <Grid2X2 className="h-3 w-3" />}
                      {lvl.boardShape !== 'rect' && <CheckSquare className="h-3 w-3" />}
                      {hasIce && <Snowflake className="h-3 w-3 text-sky-200" />}
                      {hasGem && <Gem className="h-3 w-3 text-emerald-300" />}
                      {hasPlusGate && <PlusSquare className="h-3 w-3 text-amber-200" />}
                      {hasBomb && <Bomb className="h-3 w-3 text-red-200" />}
                    </div>
                  </div>
                </button>
              </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
