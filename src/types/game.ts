export type BlockColor =
  | 'red'
  | 'blue'
  | 'green'
  | 'yellow'
  | 'orange'
  | 'purple'
  | 'cyan'
  | 'pink'
  | 'black'
  | 'white';

export type BlockShape =
  | '1x1'
  | '1x2'
  | '2x1'
  | '1x3'
  | '3x1'
  | '2x2'
  | 'L1'
  | 'L2'
  | 'L3'
  | 'L4'
  | 'T1'
  | 'T2'
  | 'T3'
  | 'T4'
  | 'plus';

export type GateSide = 'top' | 'right' | 'bottom' | 'left';

export type BoardShape = 'rect' | 'U' | 'cross' | 'H' | 'vault';

export type DifficultyTier = 'Easy' | 'Medium' | 'Hard' | 'Expert' | 'Master';
export type DifficultyBadge = 'Easy' | 'Hard Level' | 'Super Hard';

export interface GateDef {
  id: string;
  side: GateSide;
  offset: number;
  width: number;
  color: BlockColor;
  unlockAfter?: number;
}

export interface BlockDef {
  id: string;
  shape: BlockShape;
  color: BlockColor;
  x: number;
  y: number;
  iceCount?: number;
  bombMoves?: number;
  hasGem?: boolean;
}

export interface LevelDef {
  id: number;
  name: string;
  tier: DifficultyTier;
  difficultyLabel: DifficultyBadge;
  cols: number;
  rows: number;
  timeLimit: number;
  par: number;
  boardShape: BoardShape;
  voidCells: [number, number][];
  checkerboard?: boolean;
  caption: string;
  blocks: BlockDef[];
  gates: GateDef[];
}

export interface BlockState extends BlockDef {
  iceRemaining: number;
  bombRemaining: number | null;
}

export interface GameSnapshot {
  blocks: BlockState[];
  moves: number;
  clearedCount: number;
  gemCoinsEarned: number;
}

export interface LevelProgress {
  stars: number; // 0..3
  bestMoves: number | null;
  unlocked: boolean;
}

export interface PlayerSave {
  coins: number;
  currentLevel: number;
  musicEnabled: boolean;
  soundEnabled: boolean;
  tilt3D: boolean;
  levels: Record<number, LevelProgress>;
}

export type BoosterType = 'freeze' | 'rocket' | 'ufo';

export type AppScreen = 'home' | 'map' | 'play';
