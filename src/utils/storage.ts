import type { LevelProgress, PlayerSave } from '../types/game';

const STORAGE_KEY = 'block_out_save_v1';

export function createDefaultSave(): PlayerSave {
  const levels: Record<number, LevelProgress> = {};
  for (let i = 1; i <= 50; i++) {
    levels[i] = {
      stars: 0,
      bestMoves: null,
      unlocked: i === 1,
    };
  }
  return {
    coins: 1200,
    currentLevel: 1,
    musicEnabled: true,
    soundEnabled: true,
    tilt3D: false,
    levels,
  };
}

export function loadSave(): PlayerSave {
  const fallback = createDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerSave>;
    const mergedLevels: Record<number, LevelProgress> = { ...fallback.levels };
    if (parsed.levels) {
      for (let i = 1; i <= 50; i++) {
        const entry = parsed.levels[i];
        if (entry) {
          mergedLevels[i] = {
            stars: typeof entry.stars === 'number' ? entry.stars : 0,
            bestMoves: typeof entry.bestMoves === 'number' ? entry.bestMoves : null,
            unlocked: i === 1 ? true : Boolean(entry.unlocked),
          };
        }
      }
    }
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : fallback.coins,
      currentLevel:
        typeof parsed.currentLevel === 'number'
          ? Math.max(1, Math.min(50, parsed.currentLevel))
          : 1,
      musicEnabled:
        typeof parsed.musicEnabled === 'boolean' ? parsed.musicEnabled : true,
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      tilt3D: typeof parsed.tilt3D === 'boolean' ? parsed.tilt3D : false,
      levels: mergedLevels,
    };
  } catch {
    return fallback;
  }
}

export function persistSave(save: PlayerSave): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
