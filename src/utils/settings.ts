import { useSyncExternalStore } from 'react';

/**
 * Ustawienia UI/rozgrywki – osobny klucz localStorage (zapis gry zostaje w gateforge-save-v1).
 * `muted` jest tu jedynym źródłem prawdy; stary klucz gateforge-muted jest jednorazowo migrowany.
 * Eksport/import w panelu dotyczy wyłącznie zapisu gry, nie tych ustawień.
 */
export interface Settings {
  volume: number; // 0..1
  muted: boolean;
  haptics: boolean;
  fx: boolean; // trzęsienie ekranu i mocne błyski (shake, damage vignette, hit-flash)
  damageNumbers: boolean;
}

const KEY = 'gateforge-settings';
const OLD_MUTE_KEY = 'gateforge-muted';
const DEFAULTS: Settings = { volume: 1, muted: false, haptics: true, fx: true, damageNumbers: true };

function load(): Settings {
  const s = { ...DEFAULTS };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Settings>;
      if (typeof p.volume === 'number' && Number.isFinite(p.volume)) s.volume = Math.min(1, Math.max(0, p.volume));
      for (const k of ['muted', 'haptics', 'fx', 'damageNumbers'] as const) if (typeof p[k] === 'boolean') s[k] = p[k];
    } else if (localStorage.getItem(OLD_MUTE_KEY) === '1') {
      s.muted = true;
    }
  } catch { /* domyślne */ }
  return s;
}

let current = load();
let snapshot = current;
const listeners = new Set<() => void>();

export const getSettings = () => snapshot;
export const subscribeSettings = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

export function updateSettings(patch: Partial<Settings>) {
  current = { ...current, ...patch };
  snapshot = current;
  try { localStorage.setItem(KEY, JSON.stringify(current)); } catch { /* brak miejsca */ }
  listeners.forEach((l) => l());
}

export const useSettings = () => useSyncExternalStore(subscribeSettings, getSettings);

/** Jedyne miejsce wywołujące navigator.vibrate. */
export const vibrate = (pattern: number | number[]) => {
  if (!snapshot.haptics) return;
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(pattern);
};
