/**
 * Nagradzane reklamy – PLACEHOLDER (bez prawdziwego SDK reklamowego).
 * `showRewardedAd` można podmienić na wywołanie SDK; UI rejestruje modal przez `registerAdUi`.
 */
export const AD_DURATION_MS = 3000;
export const AD_COOLDOWN_MS = 5 * 60_000;
export const GOLD_BOOST_MS = 10 * 60_000;

export type AdId = 'gold2' | 'scroll' | 'upgraders';

export const AD_REWARDS: { id: AdId; name: string; desc: string }[] = [
  { id: 'gold2', name: 'Podwójne Złoto (10 min)', desc: 'x2 złota z potworów' },
  { id: 'scroll', name: 'Darmowy Zwój Ochrony (+1)', desc: 'Chroni miecz przed spadkiem' },
  { id: 'upgraders', name: 'Skrzynia Ulepszaczy (+5)', desc: '5 Ulepszaczy do Kuźni' },
];

let adUi: (() => Promise<boolean>) | null = null;
export function registerAdUi(fn: (() => Promise<boolean>) | null) {
  adUi = fn;
}

/** Zwraca true, gdy reklama obejrzana do końca. */
export async function showRewardedAd(): Promise<boolean> {
  return adUi ? adUi() : false;
}
