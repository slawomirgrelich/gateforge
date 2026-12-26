import { useEffect, useSyncExternalStore } from 'react';
import { TICK_MS } from './data';
import { GameStore } from './store';

export const store = new GameStore();
if (import.meta.env.DEV) (window as unknown as { __gf: GameStore }).__gf = store;

export function useGameLoop() {
  useEffect(() => {
    const tick = setInterval(() => store.tick(), TICK_MS);
    const save = setInterval(() => store.save(), 5000);
    const onHide = () => store.save();
    window.addEventListener('beforeunload', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      clearInterval(tick);
      clearInterval(save);
      window.removeEventListener('beforeunload', onHide);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, []);
}

/** Subskrybuje store; komponent renderuje się przy każdej zmianie stanu. */
export function useGame() {
  useSyncExternalStore(store.subscribe, store.getVersion);
  return store;
}

export const vibrate = (pattern: number | number[]) => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
};
