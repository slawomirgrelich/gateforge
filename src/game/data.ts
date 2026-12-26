import type { Biome, BiomeId, Gate } from './types';

export const BIOMES: Record<BiomeId, Biome> = {
  forest: {
    id: 'forest',
    name: 'Mroczny Las',
    enemyHp: 1,
    gold: 1,
    atk: 1,
    enemies: ['Leśny Goblin'],
    boss: 'Smok Żaru',
    sky: 'linear-gradient(180deg,#07140d 0%,#0f2a1a 60%,#143321 100%)',
    ground: '#0a1b11',
    accent: '#4ade80',
  },
  ruins: {
    id: 'ruins',
    name: 'Przeklęte Ruiny',
    enemyHp: 1.4,
    gold: 1.5,
    atk: 1.15,
    enemies: ['Szkielet Wojownik'],
    boss: 'Smok Żaru',
    sky: 'linear-gradient(180deg,#120d1f 0%,#231a3d 60%,#2c2150 100%)',
    ground: '#17112a',
    accent: '#a78bfa',
  },
  volcano: {
    id: 'volcano',
    name: 'Wulkan',
    enemyHp: 2,
    gold: 2.2,
    atk: 1.3,
    enemies: ['Imp Ognia'],
    boss: 'Smok Żaru',
    sky: 'linear-gradient(180deg,#1f0903 0%,#4a1507 60%,#7a2208 100%)',
    ground: '#2a0d05',
    accent: '#fb923c',
  },
};

export const BIOME_ORDER: BiomeId[] = ['forest', 'ruins', 'volcano'];

export const GATE_INTERVAL_MS = 10_000; // okno wyboru bramy po pokonaniu wroga
export const SKILL_COOLDOWN_MS = 20_000;
export const SKILL_DURATION_MS = 5_000;
export const SKILL_MULT = 3;
export const TICK_MS = 100;
export const ATTACK_MS = 800;
export const KILLS_PER_WAVE = 3;
export const MAX_SWORD = 9;
export const ENEMY_ATTACK_MS = 2500;
export const BOSS_ATTACK_MS = 2500;
export const WINDUP_MS = 400;
export const TAP_DAMAGE = 0.6;
export const TAP_GAP_MS = 120;

type GateTemplate = Omit<Gate, 'id' | 'biome'>;

const TEMPLATES: Record<BiomeId, GateTemplate[]> = {
  forest: [
    { title: '+15 Rycerzy', desc: 'Leśni obrońcy dołączają do oddziału', knights: 15, gold: 0, boss: false, upgraders: 0 },
    { title: '+8 Rycerzy', desc: 'Zwiadowcy i 50 złota', knights: 8, gold: 50, boss: false, upgraders: 0 },
  ],
  ruins: [
    { title: '+10 Rycerzy', desc: 'Duchy poległych i 100 złota', knights: 10, gold: 100, boss: false, upgraders: 0 },
    { title: 'Skarb Ruin', desc: '+300 złota i +1 Ulepszacz', knights: 0, gold: 300, boss: false, upgraders: 1 },
  ],
  volcano: [
    { title: 'Boss + Skrzynia', desc: 'Pokonaj bossa: 3 Ulepszacze', knights: 0, gold: 0, boss: true, upgraders: 3 },
    { title: 'Boss + Skrzynia', desc: '+3 Rycerzy, boss daje 4 Ulepszacze', knights: 3, gold: 0, boss: true, upgraders: 4 },
  ],
};

let gateId = 1;

export function rollGates(): [Gate, Gate] {
  const pool = BIOME_ORDER.slice();
  const first = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
  const second = pool[Math.floor(Math.random() * pool.length)];
  const make = (biome: BiomeId): Gate => {
    const t = TEMPLATES[biome];
    return { ...t[Math.floor(Math.random() * t.length)], id: gateId++, biome };
  };
  return [make(first), make(second)];
}
