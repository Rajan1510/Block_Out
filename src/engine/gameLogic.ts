import type {
  BlockDef,
  BlockShape,
  BlockState,
  GateDef,
  GateSide,
  LevelDef,
} from '../types/game';

export const SHAPE_OFFSETS: Record<BlockShape, readonly [number, number][]> = {
  '1x1': [[0, 0]],
  '1x2': [
    [0, 0],
    [1, 0],
  ],
  '2x1': [
    [0, 0],
    [0, 1],
  ],
  '1x3': [
    [0, 0],
    [1, 0],
    [2, 0],
  ],
  '3x1': [
    [0, 0],
    [0, 1],
    [0, 2],
  ],
  '2x2': [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  L1: [
    [0, 0],
    [0, 1],
    [1, 1],
  ],
  L2: [
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  L3: [
    [0, 0],
    [1, 0],
    [0, 1],
  ],
  L4: [
    [0, 0],
    [1, 0],
    [1, 1],
  ],
  T1: [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
  T2: [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ],
  T3: [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
  ],
  T4: [
    [1, 0],
    [1, 1],
    [1, 2],
    [0, 1],
  ],
  plus: [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [1, 2],
  ],
};

export function getShapeBounds(shape: BlockShape): { w: number; h: number } {
  const cells = SHAPE_OFFSETS[shape];
  let maxX = 0;
  let maxY = 0;
  for (const [dx, dy] of cells) {
    if (dx > maxX) maxX = dx;
    if (dy > maxY) maxY = dy;
  }
  return { w: maxX + 1, h: maxY + 1 };
}

export function getBlockCells(
  block: Pick<BlockDef, 'shape' | 'x' | 'y'>
): [number, number][] {
  return SHAPE_OFFSETS[block.shape].map(([dx, dy]) => [
    block.x + dx,
    block.y + dy,
  ]);
}

export function makeVoidSet(voidCells: [number, number][]): Set<string> {
  const s = new Set<string>();
  for (const [vx, vy] of voidCells) {
    s.add(`${vx},${vy}`);
  }
  return s;
}

export function canPlaceBlockAt(
  block: Pick<BlockDef, 'id' | 'shape'>,
  x: number,
  y: number,
  cols: number,
  rows: number,
  voidSet: Set<string>,
  blocks: readonly Pick<BlockDef, 'id' | 'shape' | 'x' | 'y'>[]
): boolean {
  const cells = SHAPE_OFFSETS[block.shape];
  const occupied = new Set<string>();
  for (const other of blocks) {
    if (other.id === block.id) continue;
    for (const [ox, oy] of getBlockCells(other)) {
      occupied.add(`${ox},${oy}`);
    }
  }
  for (const [dx, dy] of cells) {
    const cx = x + dx;
    const cy = y + dy;
    if (cx < 0 || cx >= cols || cy < 0 || cy >= rows) return false;
    const key = `${cx},${cy}`;
    if (voidSet.has(key) || occupied.has(key)) return false;
  }
  return true;
}

export function getMaxSlideInDirection(
  block: Pick<BlockDef, 'id' | 'shape' | 'x' | 'y'>,
  dx: number,
  dy: number,
  cols: number,
  rows: number,
  voidSet: Set<string>,
  blocks: readonly Pick<BlockDef, 'id' | 'shape' | 'x' | 'y'>[]
): number {
  let steps = 0;
  let nx = block.x;
  let ny = block.y;
  while (steps < Math.max(cols, rows)) {
    nx += dx;
    ny += dy;
    if (!canPlaceBlockAt(block, nx, ny, cols, rows, voidSet, blocks)) {
      break;
    }
    steps++;
  }
  return steps;
}

export function getMatchingExitGate(
  block: Pick<BlockState, 'id' | 'shape' | 'color' | 'x' | 'y' | 'iceRemaining'>,
  side: GateSide,
  level: Pick<LevelDef, 'cols' | 'rows' | 'gates'>,
  voidSet: Set<string>,
  blocks: readonly BlockState[],
  clearedCount: number,
  requireTouchingEdge = false
): GateDef | null {
  if (block.iceRemaining > 0) return null;

  const cells = getBlockCells(block);
  if (requireTouchingEdge) {
    let touchesEdge = false;
    for (const [cx, cy] of cells) {
      if (side === 'top' && cy === 0) touchesEdge = true;
      if (side === 'bottom' && cy === level.rows - 1) touchesEdge = true;
      if (side === 'left' && cx === 0) touchesEdge = true;
      if (side === 'right' && cx === level.cols - 1) touchesEdge = true;
    }
    if (!touchesEdge) return null;
  }

  const occupied = new Set<string>();
  for (const other of blocks) {
    if (other.id === block.id) continue;
    for (const [ox, oy] of getBlockCells(other)) {
      occupied.add(`${ox},${oy}`);
    }
  }

  // Must be touching the target edge or have completely clear corridor straight out through that edge
  const dir: Record<GateSide, [number, number]> = {
    top: [0, -1],
    right: [1, 0],
    bottom: [0, 1],
    left: [-1, 0],
  };
  const [vx, vy] = dir[side];

  // Ensure block can sweep all the way off the board along `side` without hitting voids or other blocks
  const maxSweep = Math.max(level.cols, level.rows) + 1;
  for (let step = 1; step <= maxSweep; step++) {
    let anyInBounds = false;
    for (const [cx, cy] of cells) {
      const sx = cx + vx * step;
      const sy = cy + vy * step;
      if (sx >= 0 && sx < level.cols && sy >= 0 && sy < level.rows) {
        anyInBounds = true;
        const key = `${sx},${sy}`;
        if (voidSet.has(key) || occupied.has(key)) {
          return null;
        }
      }
    }
    if (!anyInBounds) break;
  }

  // Check each gate on that side
  for (const gate of level.gates) {
    if (gate.side !== side) continue;
    if (gate.color !== block.color) continue;
    if ((gate.unlockAfter ?? 0) > clearedCount) continue;

    let fits = true;
    for (const [cx, cy] of cells) {
      const coord = side === 'top' || side === 'bottom' ? cx : cy;
      if (coord < gate.offset || coord >= gate.offset + gate.width) {
        fits = false;
        break;
      }
    }
    if (fits) return gate;
  }

  return null;
}

export function initBlockStates(level: LevelDef): BlockState[] {
  return level.blocks.map((b) => ({
    ...b,
    iceRemaining: b.iceCount ?? 0,
    bombRemaining: b.bombMoves ?? null,
  }));
}

export function applyClearEffects(
  remainingBlocks: BlockState[],
  clearedBlockId: string,
  decrementBombs: boolean
): { blocks: BlockState[]; iceThawedCount: number; bombExploded: boolean } {
  let iceThawedCount = 0;
  let bombExploded = false;

  const next = remainingBlocks
    .filter((b) => b.id !== clearedBlockId)
    .map((b) => {
      let ice = b.iceRemaining;
      if (ice > 0) {
        ice = Math.max(0, ice - 1);
        if (ice === 0) iceThawedCount++;
      }
      let bomb = b.bombRemaining;
      if (decrementBombs && bomb !== null) {
        bomb = bomb - 1;
        if (bomb <= 0) {
          bombExploded = true;
        }
      }
      return {
        ...b,
        iceRemaining: ice,
        bombRemaining: bomb,
      };
    });

  return { blocks: next, iceThawedCount, bombExploded };
}

export function applyMoveBombTick(blocks: BlockState[]): {
  blocks: BlockState[];
  bombExploded: boolean;
} {
  let bombExploded = false;
  const next = blocks.map((b) => {
    if (b.bombRemaining === null) return b;
    const bomb = b.bombRemaining - 1;
    if (bomb <= 0) bombExploded = true;
    return { ...b, bombRemaining: bomb };
  });
  return { blocks: next, bombExploded };
}

export function computeStars(moves: number, par: number): number {
  if (moves <= par) return 3;
  if (moves <= Math.ceil(par * 1.45) + 1) return 2;
  return 1;
}

/**
 * Finds all reachable grid coordinates for a block in 1 continuous slide move
 * (orthogonal steps without moving any other block).
 */
export function findReachablePositions(
  block: BlockState,
  level: Pick<LevelDef, 'cols' | 'rows'>,
  voidSet: Set<string>,
  blocks: readonly BlockState[]
): [number, number][] {
  if (block.iceRemaining > 0) return [[block.x, block.y]];

  const visited = new Set<string>();
  const queue: [number, number][] = [[block.x, block.y]];
  visited.add(`${block.x},${block.y}`);
  const result: [number, number][] = [];

  const dirs: readonly [number, number][] = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];

  while (queue.length > 0) {
    const [cx, cy] = queue.shift()!;
    result.push([cx, cy]);
    for (const [dx, dy] of dirs) {
      const nx = cx + dx;
      const ny = cy + dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      if (canPlaceBlockAt(block, nx, ny, level.cols, level.rows, voidSet, blocks)) {
        visited.add(key);
        queue.push([nx, ny]);
      }
    }
  }

  return result;
}
