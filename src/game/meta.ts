import type { Bonus, BonusKind, FortKey, GameState, Rarity } from './types';

export const PRESTIGE_MIN_WAVE = 10;
export const REROLL_COST = 2;
export const TAP_HINT_LIMIT = 3;

/** Dusze Bossów za prestiż – rosną z falą (Fala 10 = 5 Dusz). */
export const soulsForWave = (wave: number) => Math.floor(wave / 2);

export const FORT_UPGRADES: { key: FortKey; name: string; desc: string; max: number }[] = [
  { key: 'blood', name: 'Krew Wojownika', desc: '+25% obrażeń oddziału za poziom', max: 20 },
  { key: 'vault', name: 'Skarbiec Króla', desc: '+30% złota z potworów za poziom', max: 20 },
  { key: 'smith', name: 'Mistrz Kowalstwa', desc: '+3% szansy ulepszenia (poz. +5…+9) za poziom', max: 20 },
  { key: 'morale', name: 'Żelazne Morale', desc: '+20% HP oddziału za poziom', max: 20 },
];

export const fortCost = (level: number) => 2 + level * 2;

export const BONUS_DEFS: Record<BonusKind, { label: string }> = {
  boss: { label: 'Silny przeciwko Bossom' },
  crit: { label: 'Szansa na Krytyk' },
  gold: { label: 'Dodatkowe Złoto' },
  speed: { label: 'Szybkość Ataku' },
};

export function rarityOf(value: number): Rarity {
  if (value >= 20) return 'gold';
  if (value >= 15) return 'purple';
  if (value >= 10) return 'blue';
  return 'gray';
}

export const RARITY_STYLE: Record<Rarity, { name: string; color: string }> = {
  gray: { name: 'Zwykły', color: '#9ca3af' },
  blue: { name: 'Rzadki', color: '#60a5fa' },
  purple: { name: 'Epicki', color: '#c084fc' },
  gold: { name: 'Legendarny', color: '#fbbf24' },
};

export function rollBonus(): Bonus {
  const kinds = Object.keys(BONUS_DEFS) as BonusKind[];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const value = 5 + Math.floor(Math.random() * 21);
  return { kind, value, rarity: rarityOf(value) };
}

/** Suma bonusu danego typu jako ułamek (0.15 = +15%). */
export function bonusOf(s: Pick<GameState, 'bonuses'>, kind: BonusKind): number {
  return s.bonuses.reduce((a, b) => (b && b.kind === kind ? a + b.value / 100 : a), 0);
}
