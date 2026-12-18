import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        onClick={() => void install()}
        className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 border-white/60 bg-white/85 px-4 py-2 text-sm font-extrabold text-sky-900 shadow-[0_4px_0_rgba(14,116,144,0.3)] backdrop-blur-sm transition active:translate-y-0.5"
      >
        <Download className="h-4 w-4" />
        <span className="whitespace-nowrap">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border-2 border-white/60 bg-white/85 px-4 py-2 text-sm font-extrabold text-sky-900 shadow-[0_4px_0_rgba(14,116,144,0.3)] backdrop-blur-sm transition active:translate-y-0.5"
        >
          <Smartphone className="h-4 w-4" />
          <span className="whitespace-nowrap">Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-indigo-950/70 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl border-4 border-sky-300 bg-white p-6 text-slate-900 shadow-2xl">
              <h3 className="font-display text-xl font-bold text-indigo-950">
                Install BLOCK OUT! on iOS
              </h3>
              <p className="mt-2 text-sm font-medium leading-relaxed text-slate-600">
                1. Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-2xl bg-orange-500 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#c2410c] active:translate-y-0.5"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-amber-500 px-3.5 py-1.5 text-xs font-bold text-slate-950 shadow-lg">
      <WifiOff className="h-3.5 w-3.5" />
      <span>Offline Mode — Playing Cached Levels</span>
    </div>
  );
};
