import React from 'react';
import { Bomb, Gem, Snowflake } from 'lucide-react';
import { getShapeBounds, SHAPE_OFFSETS } from '../engine/gameLogic';
import type { BlockState, GateSide } from '../types/game';
import { BRICK_PALETTE } from '../utils/colors';

interface LegoBlockProps {
  block: BlockState;
  cellSize: number;
  offsetPxX: number;
  offsetPxY: number;
  isDragging: boolean;
  isTargeted?: boolean;
  exitSide?: GateSide;
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>, block: BlockState) => void;
}

export const LegoBlock: React.FC<LegoBlockProps> = ({
  block,
  cellSize,
  offsetPxX,
  offsetPxY,
  isDragging,
  isTargeted,
  exitSide,
  onPointerDown,
}) => {
  const palette = BRICK_PALETTE[block.color];
  const cells = SHAPE_OFFSETS[block.shape];
  const bounds = getShapeBounds(block.shape);
  const cellSet = new Set(cells.map(([dx, dy]) => `${dx},${dy}`));

  const lipHeight = Math.max(4, Math.round(cellSize * 0.14));
  const pad = Math.max(1.5, cellSize * 0.035);
  const radius = Math.max(5, cellSize * 0.16);

  let exitShiftX = 0;
  let exitShiftY = 0;
  if (exitSide === 'left') exitShiftX = -cellSize * 1.45;
  if (exitSide === 'right') exitShiftX = cellSize * 1.45;
  if (exitSide === 'top') exitShiftY = -cellSize * 1.45;
  if (exitSide === 'bottom') exitShiftY = cellSize * 1.45;

  const leftPx = block.x * cellSize + offsetPxX + exitShiftX;
  const topPx = block.y * cellSize + offsetPxY + exitShiftY;

  // Compute centroid of cells for badges (ice / bomb / gem)
  let sumX = 0;
  let sumY = 0;
  for (const [dx, dy] of cells) {
    sumX += dx + 0.5;
    sumY += dy + 0.5;
  }
  const centerPxX = (sumX / cells.length) * cellSize;
  const centerPxY = (sumY / cells.length) * cellSize;

  const isFrozen = block.iceRemaining > 0;
  const hasBomb = block.bombRemaining !== null;
  const urgentBomb = hasBomb && (block.bombRemaining ?? 99) <= 3;

  return (
    <div
      onPointerDown={(e) => onPointerDown(e, block)}
      role="button"
      aria-label={`${palette.name} ${block.shape} block${isFrozen ? `, frozen ${block.iceRemaining}` : ''}${hasBomb ? `, bomb ${block.bombRemaining} moves` : ''}`}
      style={{
        width: bounds.w * cellSize,
        height: bounds.h * cellSize,
        transform: `translate3d(${leftPx}px, ${topPx - (isDragging ? 5 : 0)}px, 0) scale(${
          exitSide ? 0.88 : isDragging ? 1.04 : 1
        })`,
        opacity: exitSide ? 0 : 1,
        transition: exitSide
          ? 'transform 210ms cubic-bezier(0.22, 1, 0.36, 1), opacity 190ms ease-out'
          : isDragging
          ? 'transform 45ms linear'
          : 'transform 160ms cubic-bezier(0.22, 1, 0.36, 1)',
        zIndex: exitSide ? 5 : isDragging ? 35 : 15,
        touchAction: 'none',
        pointerEvents: exitSide ? 'none' : 'auto',
      }}
      className={`absolute left-0 top-0 select-none ${
        isFrozen ? 'cursor-not-allowed' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Target highlight pulse when Rocket/UFO booster is armed */}
      {isTargeted && (
        <div
          className="pointer-events-none absolute -inset-1 z-30 animate-pulse rounded-xl ring-3 ring-yellow-300"
          style={{ boxShadow: '0 0 18px rgba(253, 224, 71, 0.7)' }}
        />
      )}

      {/* Drop shadow & 3D bottom lip for each cell */}
      {cells.map(([dx, dy]) => {
        const hasTop = cellSet.has(`${dx},${dy - 1}`);
        const hasBot = cellSet.has(`${dx},${dy + 1}`);
        const hasLeft = cellSet.has(`${dx - 1},${dy}`);
        const hasRight = cellSet.has(`${dx + 1},${dy}`);

        const rTL = !hasTop && !hasLeft ? radius : 0;
        const rTR = !hasTop && !hasRight ? radius : 0;
        const rBL = !hasBot && !hasLeft ? radius : 0;
        const rBR = !hasBot && !hasRight ? radius : 0;

        const borderRadius = `${rTL}px ${rTR}px ${rBR}px ${rBL}px`;
        const x0 = dx * cellSize + (hasLeft ? 0 : pad);
        const y0 = dy * cellSize + (hasTop ? 0 : pad);
        const w = cellSize - (hasLeft ? 0 : pad) - (hasRight ? 0 : pad);
        const h = cellSize - (hasTop ? 0 : pad) - (hasBot ? 0 : pad);

        return (
          <React.Fragment key={`${dx}-${dy}`}>
            {/* 3D bottom lip extrusion */}
            <div
              style={{
                left: x0,
                top: y0 + lipHeight,
                width: w,
                height: h,
                borderRadius,
                background: `linear-gradient(180deg, ${palette.lip} 0%, ${palette.lipDark} 100%)`,
                boxShadow: isDragging
                  ? '0 10px 18px rgba(10, 8, 30, 0.55)'
                  : '0 4px 8px rgba(10, 8, 30, 0.42)',
              }}
              className="pointer-events-none absolute"
            />
          </React.Fragment>
        );
      })}

      {/* Top glossy plastic face + 2x2 LEGO studs per cell */}
      {cells.map(([dx, dy]) => {
        const hasTop = cellSet.has(`${dx},${dy - 1}`);
        const hasBot = cellSet.has(`${dx},${dy + 1}`);
        const hasLeft = cellSet.has(`${dx - 1},${dy}`);
        const hasRight = cellSet.has(`${dx + 1},${dy}`);

        const rTL = !hasTop && !hasLeft ? radius : 0;
        const rTR = !hasTop && !hasRight ? radius : 0;
        const rBL = !hasBot && !hasLeft ? radius : 0;
        const rBR = !hasBot && !hasRight ? radius : 0;

        const borderRadius = `${rTL}px ${rTR}px ${rBR}px ${rBL}px`;
        const x0 = dx * cellSize + (hasLeft ? 0 : pad);
        const y0 = dy * cellSize + (hasTop ? 0 : pad);
        const w = cellSize - (hasLeft ? 0 : pad) - (hasRight ? 0 : pad);
        const h = cellSize - (hasTop ? 0 : pad) - (hasBot ? 0 : pad);

        const studSize = Math.max(7, cellSize * 0.27);
        const studLip = Math.max(2, cellSize * 0.055);
        const studPositions = [
          [0.29, 0.29],
          [0.71, 0.29],
          [0.29, 0.71],
          [0.71, 0.71],
        ];

        return (
          <div
            key={`face-${dx}-${dy}`}
            style={{
              left: x0,
              top: y0,
              width: w + (hasRight ? 0.6 : 0),
              height: h + (hasBot ? 0.6 : 0),
              borderRadius,
              background: `linear-gradient(155deg, ${palette.faceGradTop} 0%, ${palette.face} 55%, ${palette.faceGradBottom} 100%)`,
              borderTop: !hasTop ? `1.5px solid ${palette.borderLight}` : 'none',
              borderLeft: !hasLeft ? `1px solid ${palette.borderLight}88` : 'none',
            }}
            className="pointer-events-none absolute overflow-visible"
          >
            {/* 2x2 Glossy LEGO studs */}
            {studPositions.map(([sx, sy], idx) => (
              <div
                key={idx}
                style={{
                  width: studSize,
                  height: studSize,
                  left: `${sx * 100}%`,
                  top: `${sy * 100}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute"
              >
                {/* Stud 3D cylindrical rim */}
                <div
                  style={{
                    width: studSize,
                    height: studSize,
                    transform: `translateY(${studLip}px)`,
                    backgroundColor: palette.studRim,
                  }}
                  className="absolute inset-0 rounded-full"
                />
                {/* Stud glossy top */}
                <div
                  style={{
                    width: studSize,
                    height: studSize,
                    background: `radial-gradient(circle at 35% 30%, #ffffff88 0%, ${palette.studTop} 35%, ${palette.face} 100%)`,
                    boxShadow: 'inset 0 1px 1.5px rgba(255,255,255,0.65)',
                  }}
                  className="absolute inset-0 rounded-full"
                />
              </div>
            ))}

            {/* Frost Ice overlay per cell */}
            {isFrozen && (
              <div
                style={{ borderRadius }}
                className="absolute inset-0 bg-sky-200/55 backdrop-blur-[1px] ring-1 ring-inset ring-white/80"
              >
                <div
                  style={{ borderRadius }}
                  className="absolute inset-0 bg-gradient-to-br from-white/60 via-cyan-100/20 to-sky-400/35"
                />
              </div>
            )}
          </div>
        );
      })}

      {/* Center Mechanic Badges (Ice / Bomb / Gem) */}
      {isFrozen && (
        <div
          style={{ left: centerPxX, top: centerPxY }}
          className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-lg border-2 border-white bg-sky-500/95 px-1.5 py-0.5 shadow-md"
        >
          <Snowflake className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
          <span className="font-mono text-xs font-extrabold tabular-nums text-white">
            {block.iceRemaining}
          </span>
        </div>
      )}

      {!isFrozen && hasBomb && (
        <div
          style={{ left: centerPxX, top: centerPxY }}
          className={`pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center gap-0.5 rounded-lg border-2 px-1.5 py-0.5 shadow-md ${
            urgentBomb
              ? 'animate-bounce border-yellow-300 bg-red-600'
              : 'border-slate-300 bg-slate-900/95'
          }`}
        >
          <Bomb className="h-3.5 w-3.5 text-amber-300" strokeWidth={2.5} />
          <span className="font-mono text-xs font-extrabold tabular-nums text-white">
            {block.bombRemaining}
          </span>
        </div>
      )}

      {!isFrozen && !hasBomb && block.hasGem && (
        <div
          style={{ left: centerPxX, top: centerPxY }}
          className="pointer-events-none absolute z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white/90 bg-emerald-500 p-1 shadow-md"
        >
          <Gem className="h-3.5 w-3.5 text-white" strokeWidth={2.5} />
        </div>
      )}
    </div>
  );
};
