import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Box,
  Coins,
  Lock,
  Pause,
  Rocket,
  Snowflake,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  applyClearEffects,
  applyMoveBombTick,
  canPlaceBlockAt,
  computeStars,
  getBlockCells,
  getMatchingExitGate,
  initBlockStates,
  makeVoidSet,
} from '../engine/gameLogic';
import type {
  BlockState,
  BoosterType,
  GameSnapshot,
  GateDef,
  GateSide,
  LevelDef,
} from '../types/game';
import { BRICK_PALETTE } from '../utils/colors';
import {
  hapticClear,
  hapticError,
  hapticLight,
  hapticSuccess,
} from '../utils/haptics';
import { LoseModal, PauseModal, WinModal } from './GameModals';
import { LegoBlock } from './LegoBlock';
import type { ParticleCanvasHandle } from './ParticleCanvas';

interface GameplayScreenProps {
  level: LevelDef;
  hasNextLevel: boolean;
  coins: number;
  musicEnabled: boolean;
  soundEnabled: boolean;
  tilt3D: boolean;
  particleRef: React.RefObject<ParticleCanvasHandle | null>;
  onSpendCoins: (amount: number) => void;
  onWinLevel: (stars: number, moves: number, gemCoins: number) => void;
  onNextLevel: () => void;
  onQuitToMap: () => void;
  onToggleMusic: () => void;
  onToggleSound: () => void;
  onToggle3D: () => void;
}

interface ExitingBlockVisual {
  key: string;
  block: BlockState;
  side: GateSide;
  active: boolean;
}

const BOOSTER_COST: Record<BoosterType, number> = {
  freeze: 300,
  rocket: 500,
  ufo: 900,
};

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export const GameplayScreen: React.FC<GameplayScreenProps> = ({
  level,
  hasNextLevel,
  coins,
  musicEnabled,
  soundEnabled,
  tilt3D,
  particleRef,
  onSpendCoins,
  onWinLevel,
  onNextLevel,
  onQuitToMap,
  onToggleMusic,
  onToggleSound,
  onToggle3D,
}) => {
  const voidSet = useMemo(() => makeVoidSet(level.voidCells), [level.voidCells]);

  const [blocks, setBlocks] = useState<BlockState[]>(() => initBlockStates(level));
  const [exitingBlocks, setExitingBlocks] = useState<ExitingBlockVisual[]>([]);
  const [moves, setMoves] = useState(0);
  const [clearedCount, setClearedCount] = useState(0);
  const [gemCoinsEarned, setGemCoinsEarned] = useState(0);
  const [history, setHistory] = useState<GameSnapshot[]>([]);

  const [timeLeft, setTimeLeft] = useState(level.timeLimit);
  const [freezeLeft, setFreezeLeft] = useState(0);
  const [armedBooster, setArmedBooster] = useState<'rocket' | 'ufo' | null>(null);

  const [paused, setPaused] = useState(false);
  const [outcome, setOutcome] = useState<
    | { type: 'win'; stars: number }
    | { type: 'lose'; reason: 'time' | 'bomb' }
    | null
  >(null);
  const [shaking, setShaking] = useState(false);

  // Measure actual board container via ResizeObserver for 100% fit on every screen ratio
  const boardOuterRef = useRef<HTMLDivElement | null>(null);
  const gridAreaRef = useRef<HTMLDivElement | null>(null);
  const [boardPx, setBoardPx] = useState(280);
  const [framePad, setFramePad] = useState(20);

  useEffect(() => {
    const el = boardOuterRef.current;
    if (!el) return;

    const computeSize = () => {
      const rect = el.getBoundingClientRect();
      const pad = rect.width < 340 ? 16 : 22;
      setFramePad(pad);
      // Reserve space for purple frame padding + gate lip + 3D tilt margin
      const availW = Math.max(180, rect.width - pad * 2 - 20);
      const availH = Math.max(180, rect.height - pad * 2 - 28);
      const size = Math.floor(Math.min(availW, availH, 410));
      setBoardPx(size);
    };

    computeSize();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(computeSize);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', computeSize);
    return () => window.removeEventListener('resize', computeSize);
  }, []);

  const gridDim = Math.max(level.cols, level.rows);
  const cellSize = boardPx / gridDim;
  const gridWidthPx = level.cols * cellSize;
  const gridHeightPx = level.rows * cellSize;

  // Reset state whenever level changes
  const resetLevel = useCallback(() => {
    setBlocks(initBlockStates(level));
    setExitingBlocks([]);
    setMoves(0);
    setClearedCount(0);
    setGemCoinsEarned(0);
    setHistory([]);
    setTimeLeft(level.timeLimit);
    setFreezeLeft(0);
    setArmedBooster(null);
    setPaused(false);
    setOutcome(null);
  }, [level]);

  useEffect(() => {
    resetLevel();
  }, [resetLevel]);

  // Countdown timer loop
  useEffect(() => {
    if (paused || outcome !== null) return;
    const id = window.setInterval(() => {
      setFreezeLeft((prevFreeze) => {
        if (prevFreeze > 0) {
          return prevFreeze - 1;
        }
        setTimeLeft((prev) => {
          if (prev <= 1) {
            soundEngine.playLose();
            void hapticError();
            setOutcome({ type: 'lose', reason: 'time' });
            return 0;
          }
          return prev - 1;
        });
        return 0;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [paused, outcome]);

  const triggerShake = useCallback(() => {
    setShaking(true);
    window.setTimeout(() => setShaking(false), 240);
  }, []);

  const emitBlockBurst = useCallback(
    (blockList: BlockState[], kind: 'cube' | 'ice' | 'spark' = 'cube') => {
      const gridEl = gridAreaRef.current;
      if (!gridEl || !particleRef.current) return;
      const rect = gridEl.getBoundingClientRect();
      for (const b of blockList) {
        const cells = getBlockCells(b);
        let cx = 0;
        let cy = 0;
        for (const [x, y] of cells) {
          cx += x + 0.5;
          cy += y + 0.5;
        }
        cx /= cells.length;
        cy /= cells.length;
        const px = rect.left + (cx / level.cols) * rect.width;
        const py = rect.top + (cy / level.rows) * rect.height;
        particleRef.current.emit({
          x: px,
          y: py,
          color: kind === 'ice' ? '#BAE6FD' : BRICK_PALETTE[b.color].particle,
          count: kind === 'ice' ? 14 : kind === 'spark' ? 12 : 24,
          kind,
        });
      }
    },
    [level.cols, level.rows, particleRef]
  );

  // Trigger smooth gate slide-out visual (no blast/explosion on normal gate clear)
  const triggerGateSlideOut = useCallback(
    (block: BlockState, side: GateSide) => {
      const key = `${block.id}-${Date.now()}-${Math.random()}`;
      setExitingBlocks((prev) => [...prev, { key, block, side, active: false }]);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setExitingBlocks((prev) =>
            prev.map((item) => (item.key === key ? { ...item, active: true } : item))
          );
        });
      });
      window.setTimeout(() => {
        setExitingBlocks((prev) => prev.filter((item) => item.key !== key));
      }, 240);
    },
    []
  );

  const finalizeWin = useCallback(
    (finalMoves: number, finalGemCoins: number) => {
      const stars = computeStars(finalMoves, level.par);
      soundEngine.playWin();
      void hapticSuccess();
      particleRef.current?.emitConfetti();
      onWinLevel(stars, finalMoves, finalGemCoins);
      setOutcome({ type: 'win', stars });
    },
    [level.par, onWinLevel, particleRef]
  );

  const dragRef = useRef<{
    blockId: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    curX: number;
    curY: number;
    snapshot: GameSnapshot;
  } | null>(null);

  const [dragVisual, setDragVisual] = useState<{
    blockId: string;
    subX: number;
    subY: number;
  } | null>(null);

  const handleClearBlock = useCallback(
    (
      targetBlock: BlockState,
      currentBlocks: BlockState[],
      snapshotBeforeMove: GameSnapshot,
      nextMoves: number,
      decrementBombs: boolean,
      exitGateSide?: GateSide
    ) => {
      const { blocks: afterClear, iceThawedCount, bombExploded } =
        applyClearEffects(currentBlocks, targetBlock.id, decrementBombs);

      if (exitGateSide) {
        // Normal gate clear: smoothly slide block out through matching gate (no blast)
        triggerGateSlideOut(targetBlock, exitGateSide);
        emitBlockBurst([targetBlock], 'spark');
      } else {
        // Rocket / Booster clear: blast particles + screen shake
        emitBlockBurst([targetBlock], 'cube');
        triggerShake();
      }

      soundEngine.playPop();
      void hapticClear();

      if (iceThawedCount > 0) {
        soundEngine.playIceCrack();
        const thawed = afterClear.filter((b) => b.iceRemaining === 0);
        if (thawed.length > 0) emitBlockBurst([thawed[0]], 'ice');
      }

      const nextCleared = clearedCount + 1;
      const newlyOpenedGate = level.gates.some(
        (g) => g.unlockAfter !== undefined && g.unlockAfter === nextCleared
      );
      if (newlyOpenedGate) {
        soundEngine.playGateUnlock();
      }

      const addedGem = targetBlock.hasGem ? 50 : 0;
      const nextGemTotal = gemCoinsEarned + addedGem;

      setHistory((h) => [...h, snapshotBeforeMove]);
      setBlocks(afterClear);
      setMoves(nextMoves);
      setClearedCount(nextCleared);
      setGemCoinsEarned(nextGemTotal);
      dragRef.current = null;
      setDragVisual(null);

      if (bombExploded) {
        soundEngine.playLose();
        void hapticError();
        setOutcome({ type: 'lose', reason: 'bomb' });
        return;
      }

      if (afterClear.length === 0) {
        window.setTimeout(
          () => finalizeWin(nextMoves, nextGemTotal),
          exitGateSide ? 180 : 40
        );
      }
    },
    [
      clearedCount,
      emitBlockBurst,
      finalizeWin,
      gemCoinsEarned,
      level.gates,
      triggerGateSlideOut,
      triggerShake,
    ]
  );

  const handleBlockPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    block: BlockState
  ) => {
    e.stopPropagation();
    soundEngine.unlock();
    if (paused || outcome !== null) return;

    // Booster targeting mode!
    if (armedBooster === 'rocket') {
      const cost = BOOSTER_COST.rocket;
      if (coins < cost) {
        setArmedBooster(null);
        return;
      }
      onSpendCoins(cost);
      soundEngine.playBooster('rocket');
      setArmedBooster(null);
      const snap: GameSnapshot = {
        blocks: blocks.map((b) => ({ ...b })),
        moves,
        clearedCount,
        gemCoinsEarned,
      };
      handleClearBlock(block, blocks, snap, moves + 1, false);
      return;
    }

    if (armedBooster === 'ufo') {
      const cost = BOOSTER_COST.ufo;
      if (coins < cost) {
        setArmedBooster(null);
        return;
      }
      onSpendCoins(cost);
      soundEngine.playBooster('ufo');
      setArmedBooster(null);

      const snap: GameSnapshot = {
        blocks: blocks.map((b) => ({ ...b })),
        moves,
        clearedCount,
        gemCoinsEarned,
      };
      const matching = blocks.filter((b) => b.color === block.color);
      emitBlockBurst(matching, 'spark');
      void hapticClear();

      const remaining = blocks
        .filter((b) => b.color !== block.color)
        .map((b) => ({
          ...b,
          iceRemaining: Math.max(0, b.iceRemaining - matching.length),
        }));

      const addedGems = matching.reduce((acc, m) => acc + (m.hasGem ? 50 : 0), 0);
      const nextMoves = moves + 1;
      const nextCleared = clearedCount + matching.length;
      const nextGemTotal = gemCoinsEarned + addedGems;

      setHistory((h) => [...h, snap]);
      setBlocks(remaining);
      setMoves(nextMoves);
      setClearedCount(nextCleared);
      setGemCoinsEarned(nextGemTotal);

      if (remaining.length === 0) {
        finalizeWin(nextMoves, nextGemTotal);
      }
      return;
    }

    // Normal block drag
    if (block.iceRemaining > 0) {
      soundEngine.playIceCrack();
      void hapticLight();
      triggerShake();
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    void hapticLight();

    dragRef.current = {
      blockId: block.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: block.x,
      origY: block.y,
      curX: block.x,
      curY: block.y,
      snapshot: {
        blocks: blocks.map((b) => ({ ...b })),
        moves,
        clearedCount,
        gemCoinsEarned,
      },
    };
    setDragVisual({ blockId: block.id, subX: 0, subY: 0 });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || paused || outcome !== null) return;

    const currentBlock = blocks.find((b) => b.id === drag.blockId);
    if (!currentBlock) return;

    const yScale = tilt3D ? 0.92 : 1;
    const rawDeltaCellsX = (e.clientX - drag.startClientX) / cellSize;
    const rawDeltaCellsY = (e.clientY - drag.startClientY) / (cellSize * yScale);

    const targetFloatX = drag.origX + rawDeltaCellsX;
    const targetFloatY = drag.origY + rawDeltaCellsY;

    let gx = drag.curX;
    let gy = drag.curY;
    let stepped = false;

    // Step cell-by-cell along valid free cells (blocks cannot pass walls or other blocks)
    for (let iter = 0; iter < 12; iter++) {
      const diffX = targetFloatX - gx;
      const diffY = targetFloatY - gy;
      const tryXFirst = Math.abs(diffX) >= Math.abs(diffY);

      let movedThisStep = false;
      const attempts: [number, number][] = tryXFirst
        ? [
            [Math.abs(diffX) >= 0.45 ? Math.sign(diffX) : 0, 0],
            [0, Math.abs(diffY) >= 0.45 ? Math.sign(diffY) : 0],
          ]
        : [
            [0, Math.abs(diffY) >= 0.45 ? Math.sign(diffY) : 0],
            [Math.abs(diffX) >= 0.45 ? Math.sign(diffX) : 0, 0],
          ];

      for (const [dx, dy] of attempts) {
        if (dx === 0 && dy === 0) continue;
        if (
          canPlaceBlockAt(
            currentBlock,
            gx + dx,
            gy + dy,
            level.cols,
            level.rows,
            voidSet,
            blocks
          )
        ) {
          gx += dx;
          gy += dy;
          movedThisStep = true;
          stepped = true;
          break;
        }
      }
      if (!movedThisStep) break;
    }

    if (stepped) {
      drag.curX = gx;
      drag.curY = gy;
      soundEngine.playSlide();
      void hapticLight();
      setBlocks((prev) =>
        prev.map((b) => (b.id === drag.blockId ? { ...b, x: gx, y: gy } : b))
      );
    }

    // Block must actually touch the edge at the exact matching gate AND be pushed out through it
    const updatedBlock: BlockState = { ...currentBlock, x: gx, y: gy };
    const remX = targetFloatX - gx;
    const remY = targetFloatY - gy;

    const exitChecks: { side: GateSide; push: number }[] = [
      { side: 'left', push: -remX },
      { side: 'right', push: remX },
      { side: 'top', push: -remY },
      { side: 'bottom', push: remY },
    ];

    for (const check of exitChecks) {
      if (check.push >= 0.35) {
        const gate = getMatchingExitGate(
          updatedBlock,
          check.side,
          level,
          voidSet,
          blocks,
          clearedCount,
          true
        );
        if (gate) {
          handleClearBlock(
            updatedBlock,
            blocks,
            drag.snapshot,
            moves + 1,
            true,
            check.side
          );
          return;
        }
      }
    }

    // Smooth clamped sub-cell pixel offset against walls/other blocks or toward open matching gate
    const canRight = canPlaceBlockAt(
      updatedBlock,
      gx + 1,
      gy,
      level.cols,
      level.rows,
      voidSet,
      blocks
    );
    const canLeft = canPlaceBlockAt(
      updatedBlock,
      gx - 1,
      gy,
      level.cols,
      level.rows,
      voidSet,
      blocks
    );
    const canDown = canPlaceBlockAt(
      updatedBlock,
      gx,
      gy + 1,
      level.cols,
      level.rows,
      voidSet,
      blocks
    );
    const canUp = canPlaceBlockAt(
      updatedBlock,
      gx,
      gy - 1,
      level.cols,
      level.rows,
      voidSet,
      blocks
    );

    const openLeft = Boolean(
      getMatchingExitGate(updatedBlock, 'left', level, voidSet, blocks, clearedCount, true)
    );
    const openRight = Boolean(
      getMatchingExitGate(updatedBlock, 'right', level, voidSet, blocks, clearedCount, true)
    );
    const openUp = Boolean(
      getMatchingExitGate(updatedBlock, 'top', level, voidSet, blocks, clearedCount, true)
    );
    const openDown = Boolean(
      getMatchingExitGate(updatedBlock, 'bottom', level, voidSet, blocks, clearedCount, true)
    );

    const clampSub = (v: number, canNeg: boolean, canPos: boolean) => {
      const lo = canNeg ? -0.45 : -0.06;
      const hi = canPos ? 0.45 : 0.06;
      return Math.max(lo, Math.min(hi, v)) * cellSize;
    };

    const subX = clampSub(remX, canLeft || openLeft, canRight || openRight);
    const subY = clampSub(remY, canUp || openUp, canDown || openDown);
    setDragVisual({ blockId: drag.blockId, subX, subY });
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (!drag) return;

    const didMove = drag.curX !== drag.origX || drag.curY !== drag.origY;
    if (didMove) {
      const { blocks: afterBomb, bombExploded } = applyMoveBombTick(blocks);
      setHistory((h) => [...h, drag.snapshot]);
      setBlocks(afterBomb);
      setMoves((m) => m + 1);
      if (bombExploded) {
        soundEngine.playLose();
        void hapticError();
        setOutcome({ type: 'lose', reason: 'bomb' });
      }
    }

    dragRef.current = null;
    setDragVisual(null);
  };

  const handleUndo = () => {
    if (history.length === 0 || paused || outcome !== null) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBlocks(prev.blocks);
    setMoves(prev.moves);
    setClearedCount(prev.clearedCount);
    setGemCoinsEarned(prev.gemCoinsEarned);
    setArmedBooster(null);
    soundEngine.playSlide();
    void hapticLight();
  };

  const handleBoosterClick = (kind: BoosterType) => {
    soundEngine.unlock();
    if (paused || outcome !== null) return;
    const cost = BOOSTER_COST[kind];
    if (coins < cost) return;

    if (kind === 'freeze') {
      if (freezeLeft > 0) return;
      onSpendCoins(cost);
      setFreezeLeft(20);
      soundEngine.playBooster('freeze');
      void hapticClear();
      return;
    }

    setArmedBooster((cur) => (cur === kind ? null : kind));
    void hapticLight();
  };

  const difficultyPillClass =
    level.difficultyLabel === 'Super Hard'
      ? 'bg-gradient-to-r from-red-600 to-rose-700 border-red-300 text-white shadow-[0_0_12px_rgba(239,68,68,0.6)]'
      : level.difficultyLabel === 'Hard Level'
      ? 'bg-gradient-to-r from-orange-600 to-red-600 border-orange-300 text-white'
      : 'bg-gradient-to-r from-emerald-500 to-teal-600 border-emerald-200 text-white';

  const bannerMessage = armedBooster
    ? armedBooster === 'rocket'
      ? 'ROCKET ARMED — TAP ANY BLOCK TO BLAST IT!'
      : 'COLOR UFO ARMED — TAP A BLOCK TO CLEAR ITS COLOR!'
    : freezeLeft > 0
    ? `TIMER FROZEN FOR ${freezeLeft}s — KEEP SLIDING!`
    : level.caption;

  const renderGate = (gate: GateDef) => {
    const pal = BRICK_PALETTE[gate.color];
    const lockedBy = Math.max(0, (gate.unlockAfter ?? 0) - clearedCount);
    const isLocked = lockedBy > 0;
    const thickness = Math.max(13, Math.round(cellSize * 0.3));

    let style: React.CSSProperties = {};
    let ArrowIcon = ArrowUp;
    if (gate.side === 'top') {
      ArrowIcon = ArrowUp;
      style = {
        left: gate.offset * cellSize + 3,
        top: -thickness - 2,
        width: gate.width * cellSize - 6,
        height: thickness,
      };
    } else if (gate.side === 'bottom') {
      ArrowIcon = ArrowDown;
      style = {
        left: gate.offset * cellSize + 3,
        bottom: -thickness - 2,
        width: gate.width * cellSize - 6,
        height: thickness,
      };
    } else if (gate.side === 'left') {
      ArrowIcon = ArrowLeft;
      style = {
        top: gate.offset * cellSize + 3,
        left: -thickness - 2,
        width: thickness,
        height: gate.width * cellSize - 6,
      };
    } else {
      ArrowIcon = ArrowRight;
      style = {
        top: gate.offset * cellSize + 3,
        right: -thickness - 2,
        width: thickness,
        height: gate.width * cellSize - 6,
      };
    }

    return (
      <div
        key={gate.id}
        style={{
          ...style,
          backgroundColor: isLocked ? '#475569' : pal.gateBg,
          boxShadow: isLocked
            ? 'inset 0 0 0 2px #94a3b8'
            : `0 0 12px ${pal.gateBg}bb, inset 0 1px 2px rgba(255,255,255,0.6)`,
        }}
        className="absolute z-20 flex items-center justify-center rounded-md border border-white/60 transition-colors"
      >
        {isLocked ? (
          <div className="flex items-center gap-0.5 text-[10px] font-extrabold text-white">
            <Lock className="h-2.5 w-2.5" />
            <span>+{lockedBy}</span>
          </div>
        ) : (
          <ArrowIcon
            className="h-3 w-3 sm:h-3.5 sm:w-3.5"
            style={{ color: pal.gateArrow }}
            strokeWidth={3}
          />
        )}
      </div>
    );
  };

  return (
    <div
      className={`relative flex h-full min-h-0 w-full flex-1 flex-col items-center justify-between overflow-hidden bg-gradient-to-b from-indigo-950 via-[#211a63] to-indigo-950 px-2.5 pb-2.5 pt-2 text-white sm:px-3.5 sm:pb-3.5 sm:pt-3 ${
        shaking ? 'animate-board-shake' : ''
      }`}
    >
      {/* Freeze screen rim glow */}
      {freezeLeft > 0 && (
        <div className="pointer-events-none fixed inset-0 z-30 border-4 border-cyan-300/60 shadow-[inset_0_0_40px_rgba(34,211,238,0.35)]" />
      )}

      {/* TOP HUD */}
      <header className="z-20 flex w-full shrink-0 items-start justify-between gap-1.5">
        <div className="flex items-center gap-1 sm:gap-1.5">
          <div className="flex min-h-[40px] items-center gap-1 rounded-xl border-2 border-indigo-700/80 bg-indigo-900/90 px-2 shadow-md sm:min-h-[42px] sm:px-2.5">
            <Coins className="h-3.5 w-3.5 text-amber-400 sm:h-4 sm:w-4" />
            <span className="font-mono text-xs font-extrabold tabular-nums text-white">
              {coins}
            </span>
          </div>

          <button
            onClick={handleUndo}
            disabled={history.length === 0}
            aria-label="Undo last move"
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 shadow-md transition active:translate-y-0.5 sm:min-h-[42px] sm:min-w-[42px] ${
              history.length > 0
                ? 'border-sky-300 bg-sky-500 text-white shadow-[0_3px_0_#0369a1]'
                : 'border-indigo-800 bg-indigo-950/60 text-indigo-500'
            }`}
          >
            <Undo2 className="h-4 w-4" />
          </button>
        </div>

        {/* Center: Timer + Difficulty Pill */}
        <div className="flex flex-col items-center">
          <div
            className={`flex min-w-[82px] items-center justify-center gap-1 rounded-xl border-2 px-2.5 py-0.5 font-mono text-base font-extrabold tabular-nums shadow-md sm:min-w-[92px] sm:px-3 sm:py-1 sm:text-lg ${
              freezeLeft > 0
                ? 'border-cyan-300 bg-cyan-900/90 text-cyan-200'
                : timeLeft <= 15
                ? 'animate-pulse border-red-300 bg-red-600 text-white'
                : 'border-indigo-500 bg-indigo-900/95 text-white'
            }`}
          >
            {freezeLeft > 0 && <Snowflake className="h-3.5 w-3.5 text-cyan-300" />}
            <span>{formatClock(timeLeft)}</span>
          </div>
          <span
            className={`-mt-1 rounded-full border px-2 py-0.5 text-[9px] font-extrabold tracking-wide shadow sm:px-2.5 sm:text-[10px] ${difficultyPillClass}`}
          >
            {level.difficultyLabel}
          </span>
        </div>

        {/* Right: Level Badge + 3D Toggle + Pause */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          <div className="flex min-h-[40px] flex-col items-center justify-center rounded-xl border-2 border-purple-400/70 bg-purple-800/90 px-2 shadow-md sm:min-h-[42px] sm:px-2.5">
            <span className="font-display text-[11px] font-bold leading-none text-white sm:text-xs">
              Lv {level.id}
            </span>
            <span className="font-mono text-[9px] font-bold tabular-nums text-purple-200 sm:text-[10px]">
              {moves}m
            </span>
          </div>

          <button
            onClick={onToggle3D}
            aria-label="Toggle 3D tilt"
            aria-pressed={tilt3D}
            className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 shadow-md transition active:translate-y-0.5 sm:min-h-[42px] sm:min-w-[42px] ${
              tilt3D
                ? 'border-purple-200 bg-purple-500 text-white shadow-[0_3px_0_#581c87]'
                : 'border-indigo-700 bg-indigo-900/90 text-indigo-200'
            }`}
          >
            <Box className="h-4 w-4" />
          </button>

          <button
            onClick={() => setPaused(true)}
            aria-label="Pause game"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border-2 border-indigo-600 bg-indigo-800/90 text-white shadow-[0_3px_0_#1e1b4b] active:translate-y-0.5 sm:min-h-[42px] sm:min-w-[42px]"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* BOLD CAPTION BANNER */}
      <div className="z-20 my-1 w-full shrink-0 px-0.5">
        <div
          className={`rounded-xl border-2 px-2.5 py-1 text-center text-[11px] font-extrabold tracking-wide shadow-md transition-colors sm:rounded-2xl sm:px-3 sm:py-1.5 sm:text-xs ${
            armedBooster
              ? 'border-amber-300 bg-amber-500 text-indigo-950'
              : freezeLeft > 0
              ? 'border-cyan-300 bg-cyan-600 text-white'
              : 'border-purple-400/50 bg-indigo-900/80 text-amber-200'
          }`}
        >
          {bannerMessage}
        </div>
      </div>

      {/* BEVELED PURPLE BOARD FRAME (auto-fitted to available space) */}
      <main
        ref={boardOuterRef}
        className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <div
          style={{
            padding: framePad,
            transform: tilt3D
              ? 'perspective(900px) rotateX(18deg) scale(0.94)'
              : 'perspective(900px) rotateX(0deg) scale(1)',
            transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className="relative rounded-[24px] border-4 border-purple-400/80 bg-gradient-to-b from-purple-700 via-purple-800 to-purple-950 shadow-[0_12px_0_#3b0764,0_22px_40px_rgba(10,5,35,0.65)] sm:rounded-[28px]"
        >
          <div className="pointer-events-none absolute left-2 top-2 h-2 w-2 rounded-full bg-purple-300/60 shadow-inner sm:left-2.5 sm:top-2.5 sm:h-2.5 sm:w-2.5" />
          <div className="pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full bg-purple-300/60 shadow-inner sm:right-2.5 sm:top-2.5 sm:h-2.5 sm:w-2.5" />
          <div className="pointer-events-none absolute bottom-2 left-2 h-2 w-2 rounded-full bg-purple-300/60 shadow-inner sm:bottom-2.5 sm:left-2.5 sm:h-2.5 sm:w-2.5" />
          <div className="pointer-events-none absolute bottom-2 right-2 h-2 w-2 rounded-full bg-purple-300/60 shadow-inner sm:bottom-2.5 sm:right-2.5 sm:h-2.5 sm:w-2.5" />

          {/* Grid Interior */}
          <div
            ref={gridAreaRef}
            style={{ width: gridWidthPx, height: gridHeightPx }}
            className="relative rounded-xl bg-indigo-950/90 shadow-[inset_0_4px_12px_rgba(0,0,0,0.65)]"
          >
            {level.gates.map(renderGate)}

            {Array.from({ length: level.rows }).map((_, r) =>
              Array.from({ length: level.cols }).map((__, c) => {
                const isVoid = voidSet.has(`${c},${r}`);
                const isLightChecker = (r + c) % 2 === 0;
                return (
                  <div
                    key={`${c}-${r}`}
                    style={{
                      left: c * cellSize,
                      top: r * cellSize,
                      width: cellSize,
                      height: cellSize,
                    }}
                    className={`absolute ${
                      isVoid
                        ? 'z-10 rounded-md border-2 border-purple-400/50 bg-gradient-to-b from-purple-700 to-purple-950 shadow-[inset_0_2px_4px_rgba(255,255,255,0.25)]'
                        : level.checkerboard
                        ? isLightChecker
                          ? 'border border-slate-300/20 bg-slate-200/20'
                          : 'border border-slate-900/40 bg-slate-950/75'
                        : 'border border-indigo-400/10 bg-indigo-900/25'
                    }`}
                  />
                );
              })
            )}

            {/* Exiting Blocks (smooth slide out through matching gate) */}
            {exitingBlocks.map((item) => (
              <LegoBlock
                key={item.key}
                block={item.block}
                cellSize={cellSize}
                offsetPxX={0}
                offsetPxY={0}
                isDragging={false}
                exitSide={item.active ? item.side : undefined}
                onPointerDown={() => {}}
              />
            ))}

            {/* Active Studded LEGO Blocks */}
            {blocks.map((block) => {
              const isDragging = dragVisual?.blockId === block.id;
              return (
                <LegoBlock
                  key={block.id}
                  block={block}
                  cellSize={cellSize}
                  offsetPxX={isDragging ? dragVisual.subX : 0}
                  offsetPxY={isDragging ? dragVisual.subY : 0}
                  isDragging={isDragging}
                  isTargeted={armedBooster !== null}
                  onPointerDown={handleBlockPointerDown}
                />
              );
            })}
          </div>
        </div>
      </main>

      {/* BOTTOM BOOSTER BAR */}
      <footer className="z-20 mt-1.5 grid w-full shrink-0 grid-cols-3 gap-2">
        <button
          onClick={() => handleBoosterClick('freeze')}
          disabled={coins < BOOSTER_COST.freeze || freezeLeft > 0}
          className={`flex min-h-[50px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1 transition active:translate-y-0.5 sm:min-h-[54px] ${
            freezeLeft > 0
              ? 'border-cyan-200 bg-cyan-500 text-white shadow-[0_4px_0_#0e7490]'
              : coins < BOOSTER_COST.freeze
              ? 'cursor-not-allowed border-slate-700 bg-slate-800/70 text-slate-500 grayscale'
              : 'border-sky-300 bg-gradient-to-b from-sky-400 to-blue-600 text-white shadow-[0_4px_0_#1e40af]'
          }`}
        >
          <div className="flex items-center gap-1 font-display text-xs font-bold">
            <Snowflake className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{freezeLeft > 0 ? `${freezeLeft}s` : 'Freeze'}</span>
          </div>
          <span className="font-mono text-[10px] font-extrabold tabular-nums text-amber-200 sm:text-[11px]">
            {BOOSTER_COST.freeze}
          </span>
        </button>

        <button
          onClick={() => handleBoosterClick('rocket')}
          disabled={coins < BOOSTER_COST.rocket}
          className={`flex min-h-[50px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1 transition active:translate-y-0.5 sm:min-h-[54px] ${
            armedBooster === 'rocket'
              ? 'border-yellow-200 bg-orange-500 text-white ring-2 ring-yellow-300 shadow-[0_4px_0_#9a3412]'
              : coins < BOOSTER_COST.rocket
              ? 'cursor-not-allowed border-slate-700 bg-slate-800/70 text-slate-500 grayscale'
              : 'border-orange-300 bg-gradient-to-b from-orange-400 to-red-600 text-white shadow-[0_4px_0_#991b1b]'
          }`}
        >
          <div className="flex items-center gap-1 font-display text-xs font-bold">
            <Rocket className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{armedBooster === 'rocket' ? 'Cancel' : 'Rocket'}</span>
          </div>
          <span className="font-mono text-[10px] font-extrabold tabular-nums text-amber-200 sm:text-[11px]">
            {BOOSTER_COST.rocket}
          </span>
        </button>

        <button
          onClick={() => handleBoosterClick('ufo')}
          disabled={coins < BOOSTER_COST.ufo}
          className={`flex min-h-[50px] flex-col items-center justify-center rounded-2xl border-2 px-2 py-1 transition active:translate-y-0.5 sm:min-h-[54px] ${
            armedBooster === 'ufo'
              ? 'border-yellow-200 bg-fuchsia-500 text-white ring-2 ring-yellow-300 shadow-[0_4px_0_#86198f]'
              : coins < BOOSTER_COST.ufo
              ? 'cursor-not-allowed border-slate-700 bg-slate-800/70 text-slate-500 grayscale'
              : 'border-fuchsia-300 bg-gradient-to-b from-fuchsia-500 to-purple-700 text-white shadow-[0_4px_0_#581c87]'
          }`}
        >
          <div className="flex items-center gap-1 font-display text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>{armedBooster === 'ufo' ? 'Cancel' : 'Color UFO'}</span>
          </div>
          <span className="font-mono text-[10px] font-extrabold tabular-nums text-amber-200 sm:text-[11px]">
            {BOOSTER_COST.ufo}
          </span>
        </button>
      </footer>

      {paused && (
        <PauseModal
          level={level}
          musicEnabled={musicEnabled}
          soundEnabled={soundEnabled}
          tilt3D={tilt3D}
          onResume={() => setPaused(false)}
          onRestart={resetLevel}
          onQuitToMap={onQuitToMap}
          onToggleMusic={onToggleMusic}
          onToggleSound={onToggleSound}
          onToggle3D={onToggle3D}
        />
      )}

      {outcome?.type === 'win' && (
        <WinModal
          level={level}
          stars={outcome.stars}
          moves={moves}
          gemCoins={gemCoinsEarned}
          hasNextLevel={hasNextLevel}
          onNextLevel={onNextLevel}
          onReplay={resetLevel}
          onQuitToMap={onQuitToMap}
        />
      )}

      {outcome?.type === 'lose' && (
        <LoseModal
          reason={outcome.reason}
          onRetry={resetLevel}
          onQuitToMap={onQuitToMap}
        />
      )}
    </div>
  );
};
