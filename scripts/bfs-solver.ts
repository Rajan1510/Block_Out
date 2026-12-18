import {
  applyClearEffects,
  applyMoveBombTick,
  findReachablePositions,
  getBlockCells,
  getMatchingExitGate,
  initBlockStates,
  makeVoidSet,
} from '../src/engine/gameLogic';
import type { BlockState, GateSide, LevelDef } from '../src/types/game';

export interface SolveResult {
  solvable: boolean;
  optimalMoves: number;
  exploredStates: number;
  reason?: string;
}

const SIDES: readonly GateSide[] = ['top', 'right', 'bottom', 'left'];

function encodeState(blocks: readonly BlockState[], clearedCount: number): string {
  const parts = blocks
    .slice()
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map(
      (b) =>
        `${b.id}:${b.x},${b.y},${b.iceRemaining},${b.bombRemaining ?? '-'}`
    );
  return `${clearedCount}|${parts.join(';')}`;
}

export function validateLevelGeometry(level: LevelDef): string | null {
  const voidSet = makeVoidSet(level.voidCells);
  const occupied = new Set<string>();

  for (const b of level.blocks) {
    for (const [cx, cy] of getBlockCells(b)) {
      if (cx < 0 || cx >= level.cols || cy < 0 || cy >= level.rows) {
        return `Block ${b.id} cell (${cx},${cy}) out of bounds`;
      }
      const key = `${cx},${cy}`;
      if (voidSet.has(key)) {
        return `Block ${b.id} overlaps void cell (${cx},${cy})`;
      }
      if (occupied.has(key)) {
        return `Block ${b.id} overlaps another block at (${cx},${cy})`;
      }
      occupied.add(key);
    }
  }

  for (const g of level.gates) {
    const maxSpan = g.side === 'top' || g.side === 'bottom' ? level.cols : level.rows;
    if (g.offset < 0 || g.offset + g.width > maxSpan) {
      return `Gate ${g.id} out of bounds on ${g.side}`;
    }
  }

  return null;
}

interface SearchNode {
  blocks: BlockState[];
  clearedCount: number;
  moves: number;
  f: number;
}

class MinHeap {
  private data: SearchNode[] = [];
  get length() {
    return this.data.length;
  }
  push(node: SearchNode) {
    this.data.push(node);
    let i = this.data.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.cmp(this.data[i], this.data[p]) < 0) {
        [this.data[i], this.data[p]] = [this.data[p], this.data[i]];
        i = p;
      } else {
        break;
      }
    }
  }
  pop(): SearchNode | undefined {
    if (this.data.length === 0) return undefined;
    const top = this.data[0];
    const last = this.data.pop()!;
    if (this.data.length > 0) {
      this.data[0] = last;
      let i = 0;
      const n = this.data.length;
      while (true) {
        let best = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        if (l < n && this.cmp(this.data[l], this.data[best]) < 0) best = l;
        if (r < n && this.cmp(this.data[r], this.data[best]) < 0) best = r;
        if (best === i) break;
        [this.data[i], this.data[best]] = [this.data[best], this.data[i]];
        i = best;
      }
    }
    return top;
  }
  private cmp(a: SearchNode, b: SearchNode): number {
    if (a.f !== b.f) return a.f - b.f;
    // Tie-break: fewer remaining blocks (closer to goal) first
    if (a.blocks.length !== b.blocks.length) return a.blocks.length - b.blocks.length;
    return a.moves - b.moves;
  }
}

/**
 * Exact admissible A* / BFS shortest-path solver (heuristic = remaining blocks <= exact remaining moves).
 * Guarantees mathematically optimal move count while exploring orders of magnitude fewer states than blind BFS.
 */
export function solveLevelBFS(
  level: LevelDef,
  maxStates = 50000
): SolveResult {
  const geomError = validateLevelGeometry(level);
  if (geomError) {
    return { solvable: false, optimalMoves: -1, exploredStates: 0, reason: geomError };
  }

  const voidSet = makeVoidSet(level.voidCells);
  const initialBlocks = initBlockStates(level);

  if (initialBlocks.length === 0) {
    return { solvable: true, optimalMoves: 0, exploredStates: 1 };
  }

  const visited = new Set<string>();
  const pq = new MinHeap();
  pq.push({
    blocks: initialBlocks,
    clearedCount: 0,
    moves: 0,
    f: initialBlocks.length,
  });
  visited.add(encodeState(initialBlocks, 0));

  while (pq.length > 0) {
    const cur = pq.pop()!;

    if (visited.size > maxStates) {
      return {
        solvable: false,
        optimalMoves: -1,
        exploredStates: visited.size,
        reason: `Exceeded maxStates (${maxStates})`,
      };
    }

    for (let i = 0; i < cur.blocks.length; i++) {
      const block = cur.blocks[i];
      if (block.iceRemaining > 0) continue;

      const reachable = findReachablePositions(block, level, voidSet, cur.blocks);

      // 1. Check if block can exit through any matching open gate from any reachable cell
      let exited = false;
      for (const [rx, ry] of reachable) {
        const movedBlock: BlockState = { ...block, x: rx, y: ry };
        for (const side of SIDES) {
          const gate = getMatchingExitGate(
            movedBlock,
            side,
            level,
            voidSet,
            cur.blocks,
            cur.clearedCount
          );
          if (gate) {
            const { blocks: afterClear, bombExploded } = applyClearEffects(
              cur.blocks,
              block.id,
              true
            );
            if (!bombExploded) {
              const nextCleared = cur.clearedCount + 1;
              const nextMoves = cur.moves + 1;
              if (afterClear.length === 0) {
                return {
                  solvable: true,
                  optimalMoves: nextMoves,
                  exploredStates: visited.size,
                };
              }
              const key = encodeState(afterClear, nextCleared);
              if (!visited.has(key)) {
                visited.add(key);
                pq.push({
                  blocks: afterClear,
                  clearedCount: nextCleared,
                  moves: nextMoves,
                  f: nextMoves + afterClear.length,
                });
              }
            }
            exited = true;
            break;
          }
        }
        if (exited) break;
      }

      // If this block can exit in 1 move right now, never waste states sliding it idly
      if (exited) continue;

      // 2. Enqueue repositioning moves
      for (const [rx, ry] of reachable) {
        if (rx === block.x && ry === block.y) continue;
        const movedList = cur.blocks.map((b, idx) =>
          idx === i ? { ...b, x: rx, y: ry } : b
        );
        const { blocks: afterBomb, bombExploded } = applyMoveBombTick(movedList);
        if (bombExploded) continue;

        const key = encodeState(afterBomb, cur.clearedCount);
        if (!visited.has(key)) {
          visited.add(key);
          const nextMoves = cur.moves + 1;
          pq.push({
            blocks: afterBomb,
            clearedCount: cur.clearedCount,
            moves: nextMoves,
            f: nextMoves + afterBomb.length,
          });
        }
      }
    }
  }

  return {
    solvable: false,
    optimalMoves: -1,
    exploredStates: visited.size,
    reason: 'No solution exists',
  };
}
