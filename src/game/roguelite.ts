import type { EquipSlot, GameState, Item, Rarity, RelicId } from './types';

// ---------- Relikty (roguelite, do Prestiżu) ----------
export interface RelicDef { id: RelicId; name: string; icon: string; pros: string; cons?: string }
export const RELICS: Record<RelicId, RelicDef> = {
  blood_pact: { id: 'blood_pact', name: 'Krwawy Pakt', icon: '🩸', pros: '+80% obrażeń', cons: 'Wrogowie biją 50% mocniej' },
  vampire: { id: 'vampire', name: 'Ostrze Wampira', icon: '🦇', pros: 'Każdy zabity wróg: +2 Rycerzy' },
  double: { id: 'double', name: 'Podwójne Cięcie', icon: '⚔️', pros: '25% szans na podwójny atak przy tapnięciu' },
  gold_curse: { id: 'gold_curse', name: 'Złota Klątwa', icon: '👑', pros: '+100% złota', cons: 'Wrogowie mają +50% HP' },
};
export const RELIC_IDS = Object.keys(RELICS) as RelicId[];
export const RELIC_OFFER_CHANCE = 0.35;
export const hasRelic = (s: Pick<GameState, 'relics'>, id: RelicId) => s.relics.includes(id);

/** Losuje relikt, którego gracz jeszcze nie ma (null: wszystkie aktywne lub brak szczęścia). */
export function rollRelicOffer(owned: RelicId[]): RelicId | null {
  const pool = RELIC_IDS.filter((r) => !owned.includes(r));
  if (!pool.length || Math.random() > RELIC_OFFER_CHANCE) return null;
  return pool[Math.floor(Math.random() * pool.length)];
}

// ---------- Ekwipunek ----------
export const SLOTS: EquipSlot[] = ['helm', 'armor', 'ring'];
export const SLOT_INFO: Record<EquipSlot, { name: string; icon: string }> = {
  helm: { name: 'Hełm', icon: '⛑️' },
  armor: { name: 'Zbroja', icon: '🛡️' },
  ring: { name: 'Pierścień', icon: '💍' },
};
export const RARITY_NAME: Record<Rarity, string> = { gray: 'Zwykły', blue: 'Rzadki', purple: 'Epicki', gold: 'Legendarny' };
export const RARITY_MULT: Record<Rarity, number> = { gray: 1, blue: 1.6, purple: 2.4, gold: 3.5 };
/** Statystyki bazowe (rzadkość Zwykły): hp = +% maks. HP/morale, atk = +% ataku, crit = +pp szansy krytyka. */
const SLOT_BASE: Record<EquipSlot, { hp: number; atk: number; crit: number }> = {
  helm: { hp: 0.1, atk: 0, crit: 0 },
  armor: { hp: 0.12, atk: 0.03, crit: 0 },
  ring: { hp: 0, atk: 0.04, crit: 0.02 },
};
export interface Stats { hp: number; atk: number; crit: number }

export function itemStats(it: Item): Stats {
  const k = RARITY_MULT[it.rarity] * it.roll;
  const b = SLOT_BASE[it.slot];
  return { hp: b.hp * k, atk: b.atk * k, crit: b.crit * k };
}
/** „Moc” przedmiotu do porównań (ważone statystyki). */
export const itemPower = (it: Item) => {
  const st = itemStats(it);
  return Math.round((st.hp + st.atk * 2 + st.crit * 5) * 100);
};
export function equipStats(s: Pick<GameState, 'equipment'>): Stats {
  const t: Stats = { hp: 0, atk: 0, crit: 0 };
  for (const it of Object.values(s.equipment)) {
    if (!it) continue;
    const st = itemStats(it);
    t.hp += st.hp; t.atk += st.atk; t.crit += st.crit;
  }
  return t;
}
export function statLines(it: Item): string[] {
  const st = itemStats(it);
  const l: string[] = [];
  if (st.hp) l.push(`+${(st.hp * 100).toFixed(1)}% HP/Morale`);
  if (st.atk) l.push(`+${(st.atk * 100).toFixed(1)}% Ataku`);
  if (st.crit) l.push(`+${(st.crit * 100).toFixed(1)}% Krytyka`);
  return l;
}

const RARITY_ROLL: [Rarity, number][] = [['gray', 0.55], ['blue', 0.3], ['purple', 0.12], ['gold', 0.03]];
export function rollItem(): Item {
  let r = Math.random();
  let rarity: Rarity = 'gray';
  for (const [k, p] of RARITY_ROLL) { if (r < p) { rarity = k; break; } r -= p; }
  return { slot: SLOTS[Math.floor(Math.random() * SLOTS.length)], rarity, roll: Math.round((0.9 + Math.random() * 0.2) * 100) / 100 };
}

// ---------- Kontra na bossie ----------
export const COUNTER_MIN_MS = 6000;
export const COUNTER_MAX_MS = 8000;
export const COUNTER_WINDOW_MS = 1200;
export const COUNTER_STUN_MS = 2500;
/** Trafiona kontra: krytyk za 15% maks. HP bossa. */
export const COUNTER_DMG_PCT = 0.15;
/** Spóźniona kontra: boss zabiera 30% rycerzy (min. 1, zostaje przynajmniej 1). */
export const COUNTER_PENALTY = 0.3;
