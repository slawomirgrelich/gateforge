export type BiomeId = 'forest' | 'ruins' | 'volcano';

export interface Biome {
  id: BiomeId;
  name: string;
  /** mnożnik HP wrogów */
  enemyHp: number;
  /** mnożnik złota */
  gold: number;
  /** mnożnik ataku oddziału */
  atk: number;
  enemies: string[];
  boss: string;
  sky: string;
  ground: string;
  accent: string;
}

export interface Gate {
  id: number;
  title: string;
  desc: string;
  biome: BiomeId;
  knights: number;
  gold: number;
  boss: boolean;
  upgraders: number;
}

export type FortKey = 'blood' | 'vault' | 'smith' | 'morale';
export type BonusKind = 'boss' | 'crit' | 'gold' | 'speed';
export type Rarity = 'gray' | 'blue' | 'purple' | 'gold';
export interface Bonus { kind: BonusKind; value: number; rarity: Rarity }

export interface Enemy {
  name: string;
  hp: number;
  maxHp: number;
  boss: boolean;
}

export interface GameState {
  gold: number;
  upgraders: number;
  scrolls: number;
  knights: number;
  wave: number;
  kills: number;
  biome: BiomeId;
  enemy: Enemy;
  /** Nagroda w Ulepszaczach za pokonanie bossa z bramy */
  bossChest: number;
  swordLevel: number;
  gateTimer: number;
  gates: [Gate, Gate];
  skillCooldown: number;
  chargeLeft: number;
  /** HP/morale oddziału */
  squadHp: number;
  /** Bramy odblokowane (wróg pokonany) */
  gatesOpen: boolean;
  /** Dusze Bossów (waluta prestiżu) */
  souls: number;
  fort: Record<FortKey, number>;
  /** Zaczarowane bonusy miecza (2 sloty) */
  bonuses: [Bonus | null, Bonus | null];
  /** Liczba tapnięć gracza (do ukrycia podpowiedzi) */
  taps: number;
  /** Sklep: posiadane produkty jednorazowe (np. 'noads') */
  owned: string[];
  /** Cooldowny reklam: id -> znacznik czasu gotowości (ms) */
  adReadyAt: Record<string, number>;
  /** Koniec mnożnika x2 złota (ms) */
  goldBoostUntil: number;
}

export interface FloatText {
  id: number;
  value: string;
  x: number;
  kind: 'hit' | 'crit' | 'gold' | 'hurt';
}
