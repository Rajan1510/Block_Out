import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameplayScreen } from './components/GameplayScreen';
import { HomeScreen } from './components/HomeScreen';
import { LevelMapScreen } from './components/LevelMapScreen';
import { ParticleCanvas, type ParticleCanvasHandle } from './components/ParticleCanvas';
import { OfflineIndicator } from './components/PWAInstallButton';
import levelsData from './data/levels.json';
import type { AppScreen, LevelDef, PlayerSave } from './types/game';
import { loadSave, persistSave } from './utils/storage';

const LEVELS = levelsData as LevelDef[];

export default function App() {
  const [save, setSave] = useState<PlayerSave>(() => loadSave());
  const [screen, setScreen] = useState<AppScreen>('home');
  const [activeLevelId, setActiveLevelId] = useState<number>(save.currentLevel);

  const particleRef = useRef<ParticleCanvasHandle | null>(null);

  // Sync exact --app-height for iOS 11+ Safari/WebKit and Android 9+ WebViews
  useEffect(() => {
    const syncViewportHeight = () => {
      document.documentElement.style.setProperty(
        '--app-height',
        `${window.innerHeight}px`
      );
    };
    syncViewportHeight();
    window.addEventListener('resize', syncViewportHeight);
    window.addEventListener('orientationchange', syncViewportHeight);
    return () => {
      window.removeEventListener('resize', syncViewportHeight);
      window.removeEventListener('orientationchange', syncViewportHeight);
    };
  }, []);

  // Sync audio toggles and save state
  useEffect(() => {
    soundEngine.setMusicEnabled(save.musicEnabled);
    soundEngine.setSoundEnabled(save.soundEnabled);
    persistSave(save);
  }, [save]);

  const activeLevel = useMemo(
    () => LEVELS.find((l) => l.id === activeLevelId) ?? LEVELS[0],
    [activeLevelId]
  );

  const handleToggleMusic = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => ({ ...prev, musicEnabled: !prev.musicEnabled }));
  }, []);

  const handleToggleSound = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, []);

  const handleToggle3D = useCallback(() => {
    soundEngine.unlock();
    setSave((prev) => ({ ...prev, tilt3D: !prev.tilt3D }));
  }, []);

  const handlePlayContinue = useCallback(() => {
    soundEngine.unlock();
    setActiveLevelId(save.currentLevel);
    setScreen('play');
  }, [save.currentLevel]);

  const handleSelectLevel = useCallback((levelId: number) => {
    soundEngine.unlock();
    setActiveLevelId(levelId);
    setSave((prev) => ({ ...prev, currentLevel: levelId }));
    setScreen('play');
  }, []);

  const handleSpendCoins = useCallback((amount: number) => {
    setSave((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - amount),
    }));
  }, []);

  const handleWinLevel = useCallback(
    (stars: number, moves: number, gemCoins: number) => {
      setSave((prev) => {
        const curProg = prev.levels[activeLevelId] ?? {
          stars: 0,
          bestMoves: null,
          unlocked: true,
        };
        const nextLevels = {
          ...prev.levels,
          [activeLevelId]: {
            unlocked: true,
            stars: Math.max(curProg.stars, stars),
            bestMoves:
              curProg.bestMoves === null
                ? moves
                : Math.min(curProg.bestMoves, moves),
          },
        };
        const nextId = activeLevelId + 1;
        if (nextId <= LEVELS.length) {
          const nxt = nextLevels[nextId] ?? {
            stars: 0,
            bestMoves: null,
            unlocked: false,
          };
          nextLevels[nextId] = { ...nxt, unlocked: true };
        }
        return {
          ...prev,
          coins: prev.coins + 150 + gemCoins,
          currentLevel: Math.min(LEVELS.length, Math.max(prev.currentLevel, nextId)),
          levels: nextLevels,
        };
      });
    },
    [activeLevelId]
  );

  const handleNextLevel = useCallback(() => {
    const nextId = activeLevelId + 1;
    if (nextId <= LEVELS.length) {
      setActiveLevelId(nextId);
      setSave((prev) => ({ ...prev, currentLevel: nextId }));
    } else {
      setScreen('map');
    }
  }, [activeLevelId]);

  return (
    <div className="app-viewport relative flex w-full justify-center overflow-hidden bg-slate-950">
      {/* Responsive portrait container scaling cleanly across phones & tablets */}
      <div className="app-viewport safe-area-inset relative flex w-full max-w-[500px] flex-col overflow-hidden shadow-[0_0_60px_rgba(15,23,42,0.85)]">
        {screen === 'home' && (
          <HomeScreen
            save={save}
            onPlayContinue={handlePlayContinue}
            onOpenMap={() => {
              soundEngine.unlock();
              setScreen('map');
            }}
            onToggleMusic={handleToggleMusic}
            onToggleSound={handleToggleSound}
            onToggle3D={handleToggle3D}
          />
        )}

        {screen === 'map' && (
          <LevelMapScreen
            levels={LEVELS}
            save={save}
            onSelectLevel={handleSelectLevel}
            onBackHome={() => setScreen('home')}
          />
        )}

        {screen === 'play' && (
          <GameplayScreen
            level={activeLevel}
            hasNextLevel={activeLevel.id < LEVELS.length}
            coins={save.coins}
            musicEnabled={save.musicEnabled}
            soundEnabled={save.soundEnabled}
            tilt3D={save.tilt3D}
            particleRef={particleRef}
            onSpendCoins={handleSpendCoins}
            onWinLevel={handleWinLevel}
            onNextLevel={handleNextLevel}
            onQuitToMap={() => setScreen('map')}
            onToggleMusic={handleToggleMusic}
            onToggleSound={handleToggleSound}
            onToggle3D={handleToggle3D}
          />
        )}
      </div>

      <ParticleCanvas ref={particleRef} />
      <OfflineIndicator />
    </div>
  );
}
