import {
  ATTACK_MS, BIOMES, BOSS_ATTACK_MS, ENEMY_ATTACK_MS, GATE_INTERVAL_MS, KILLS_PER_WAVE, MAX_SWORD,
  SKILL_COOLDOWN_MS, SKILL_DURATION_MS, SKILL_MULT, TAP_DAMAGE, TAP_GAP_MS, TICK_MS, WINDUP_MS, rollGates,
} from './data';
import { playCoin, playHit, playCrit } from '../utils/soundManager';
import { AD_COOLDOWN_MS, GOLD_BOOST_MS, type AdId } from '../utils/ads';
import { PRODUCTS, type ProductId } from '../utils/payments';
import { PRESTIGE_MIN_WAVE, fortCost, REROLL_COST, TAP_HINT_LIMIT, bonusOf, rollBonus, soulsForWave } from './meta';
import {
  COUNTER_DMG_PCT, COUNTER_MAX_MS, COUNTER_MIN_MS, COUNTER_PENALTY, COUNTER_STUN_MS, COUNTER_WINDOW_MS,
  equipStats, hasRelic, rollItem, rollRelicOffer, SLOTS,
} from './roguelite';
import type { Enemy, FortKey, FloatText, GameState, Gate, Item, RelicId } from './types';

export const SAVE_KEY = 'gateforge-save-v1';

export const swordAtkBonus = (level: number) => 1 + level * 0.25;

/** Maksymalne HP/morale oddziału zależy od liczby rycerzy. */
export const squadMaxHp = (knights: number, moraleLvl = 0) =>
  Math.round((100 + Math.max(0, knights) * 15) * (1 + 0.2 * moraleLvl));
export const maxHpOf = (s: GameState) => Math.round(squadMaxHp(s.knights, s.fort.morale) * (1 + equipStats(s).hp));

/** Szansa sukcesu ulepszenia z poziomu `level` na `level + 1`. */
export function forgeChance(level: number, smithLvl = 0): number {
  const target = level + 1;
  if (target <= 4) return 1;
  const base = [0.6, 0.5, 0.4, 0.3, 0.2][target - 5] ?? 0.2;
  return Math.min(1, base + 0.03 * smithLvl);
}

export const forgeCost = (level: number) => ({
  gold: Math.round(50 * Math.pow(level + 1, 1.7)),
  upgraders: level + 1,
});

/**
 * Mnożnik złota ze sklepu, stosowany MNOŻĄCO do łupu z potworów (po Skarbcu Króla i bonusie miecza):
 * No-Ads = x1.15, aktywna reklama = x2, razem x2.3.
 */
export function shopGoldMult(s: GameState, now = Date.now()): number {
  return (s.owned.includes('noads') ? 1.15 : 1) * (s.goldBoostUntil > now ? 2 : 1);
}

export function squadDamage(s: GameState): number {
  const base = s.knights * 3 * swordAtkBonus(s.swordLevel) * BIOMES[s.biome].atk * (1 + 0.25 * s.fort.blood)
    * (1 + equipStats(s).atk) * (hasRelic(s, 'blood_pact') ? 1.8 : 1);
  return base * (s.chargeLeft > 0 ? SKILL_MULT : 1);
}

/** Obrażenia zadawane oddziałowi przez aktualnego wroga (boss bije 2x mocniej i częściej). */
export function enemyDamage(s: GameState): number {
  const b = BIOMES[s.biome];
  const base = (3 + s.wave * 2) * (1 + (b.enemyHp - 1) * 0.5);
  return Math.max(1, Math.round(base * (s.enemy.boss ? 2 : 1) * (hasRelic(s, 'blood_pact') ? 1.5 : 1)));
}

function spawnEnemy(s: Pick<GameState, 'biome' | 'wave'> & { relics?: RelicId[] }, boss: boolean): Enemy {
  const b = BIOMES[s.biome];
  const base = 30 * Math.pow(1.22, s.wave - 1) * b.enemyHp;
  const maxHp = Math.round(base * (boss ? 6 : 1) * (s.relics?.includes('gold_curse') ? 1.5 : 1));
  const name = boss ? b.boss : b.enemies[Math.floor(Math.random() * b.enemies.length)];
  return { name, hp: maxHp, maxHp, boss };
}

function gateText(g: Gate): string {
  if (g.boss) return 'BOSS + SKRZYNIA!';
  if (g.knights > 0) return `+${g.knights} RYCERZY!`;
  if (g.gold > 0) return `+${g.gold} ZŁOTA!`;
  return 'PORTAL!';
}

export function initialState(): GameState {
  const base = { biome: 'forest' as const, wave: 1 };
  return {
    gold: 0, upgraders: 0, scrolls: 2, knights: 5, wave: 1, kills: 0,
    biome: 'forest', enemy: spawnEnemy(base, false), bossChest: 0,
    swordLevel: 0, gateTimer: GATE_INTERVAL_MS, gates: rollGates(),
    skillCooldown: 0, chargeLeft: 0, squadHp: squadMaxHp(5), gatesOpen: false,
    souls: 0, fort: { blood: 0, vault: 0, smith: 0, morale: 0 }, bonuses: [null, null], taps: 0, owned: [], adReadyAt: {}, goldBoostUntil: 0,
    relics: [], relicOffer: null, equipment: { helm: null, armor: null, ring: null }, chests: 0, pendingItem: null,
  };
}

const NUM_FIELDS: [keyof GameState, number, number][] = [
  ['gold', 0, 1e15], ['upgraders', 0, 1e9], ['scrolls', 0, 1e9], ['knights', 1, 1e9], ['wave', 1, 1e6],
  ['kills', 0, 1e9], ['swordLevel', 0, MAX_SWORD], ['souls', 0, 1e9], ['taps', 0, 1e9],
];

/** Walidacja zapisu z importu: zły typ/zakres → null (stan gry zostaje nietknięty). */
export function parseSave(code: string): GameState | null {
  try {
    const bin = atob(code.trim());
    const json = decodeURIComponent(Array.from(bin, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    const raw = JSON.parse(json) as Record<string, unknown>;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
    for (const [k, lo, hi] of NUM_FIELDS) {
      const v = raw[k];
      if (v === undefined) continue;
      if (typeof v !== 'number' || !Number.isFinite(v) || v < lo || v > hi) return null;
    }
    if (typeof raw.swordLevel !== 'number' || typeof raw.wave !== 'number') return null;
    if (raw.biome !== undefined && !(typeof raw.biome === 'string' && raw.biome in BIOMES)) return null;
    const e = raw.enemy as Record<string, unknown> | undefined;
    if (e !== undefined && !(e && typeof e.hp === 'number' && typeof e.maxHp === 'number' && typeof e.name === 'string' && typeof e.boss === 'boolean' && e.maxHp > 0)) return null;
    if (raw.owned !== undefined && !(Array.isArray(raw.owned) && raw.owned.every((x) => typeof x === 'string'))) return null;
    return sanitizeState(raw);
  } catch {
    return null;
  }
}

export function encodeSave(s: GameState): string {
  const bytes = encodeURIComponent(JSON.stringify(s)).replace(/%([0-9A-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
  return btoa(bytes);
}

export function loadState(): GameState {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch {
    /* uszkodzony zapis – start od zera */
  }
  return initialState();
}

function sanitizeState(parsed: unknown): GameState {
  // stare zapisy nie mają nowych pól – domyślne wartości z initialState()
  const s: GameState = { ...initialState(), ...(parsed as object) };
  s.fort = { ...initialState().fort, ...(s.fort ?? {}) };
  if (!Array.isArray(s.owned)) s.owned = [];
  if (!s.adReadyAt || typeof s.adReadyAt !== 'object') s.adReadyAt = {};
  if (!Number.isFinite(s.goldBoostUntil)) s.goldBoostUntil = 0;
  if (!Array.isArray(s.bonuses) || s.bonuses.length !== 2) s.bonuses = [null, null];
  const validRelics: RelicId[] = ['blood_pact', 'vampire', 'double', 'gold_curse'];
  s.relics = Array.isArray(s.relics) ? validRelics.filter((r) => s.relics.includes(r)) : [];
  if (!validRelics.includes(s.relicOffer as RelicId) || s.relics.includes(s.relicOffer as RelicId)) s.relicOffer = null;
  const okItem = (it: unknown): it is Item => {
    const i = it as Item | null;
    return !!i && SLOTS.includes(i.slot) && ['gray', 'blue', 'purple', 'gold'].includes(i.rarity) && Number.isFinite(i.roll) && i.roll > 0 && i.roll < 2;
  };
  const eq = (s.equipment ?? {}) as Partial<Record<string, unknown>>;
  s.equipment = { helm: null, armor: null, ring: null };
  for (const k of SLOTS) { const it = eq[k]; s.equipment[k] = okItem(it) && it.slot === k ? it : null; }
  if (!Number.isFinite(s.chests) || s.chests < 0) s.chests = 0;
  s.chests = Math.floor(s.chests);
  if (!okItem(s.pendingItem)) s.pendingItem = null;
  const max = maxHpOf(s);
  if (!Number.isFinite(s.squadHp) || s.squadHp <= 0 || s.squadHp > max) s.squadHp = max;
  if (typeof s.gatesOpen !== 'boolean') s.gatesOpen = false;
  if (s.gatesOpen) s.gateTimer = GATE_INTERVAL_MS;
  return s;
}
type Listener = () => void;

export class GameStore {
  private state: GameState = loadState();
  private floats: FloatText[] = [];
  private listeners = new Set<Listener>();
  private attackTimer = 0;
  private enemyTimer = 0;
  private lastTap = 0;
  private floatId = 1;
  private version = 0;
  /** Poniższe liczniki/flagi służą tylko do efektów wizualnych (nie są zapisywane). */
  hits = 0;
  lastCrit = false;
  lastSource: 'auto' | 'tap' = 'auto';
  enemyHits = 0;
  spawns = 0;
  lastGate: { n: number; text: string } = { n: 0, text: '' };
  retreat: { n: number; wave: number } = { n: 0, wave: 1 };
  /** Kontra na bossie (stan tylko w pamięci): idle → charging (okno reakcji) → idle/stunned. */
  counter: { phase: 'idle' | 'charging' | 'stunned'; left: number } = { phase: 'idle', left: 0 };
  private counterIn = 0;
  /** Liczniki zdarzeń kontry do efektów wizualnych. */
  counterHits = 0;
  counterMisses = 0;

  subscribe = (l: Listener) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };
  getVersion = () => this.version;
  get s() { return this.state; }
  get floatTexts() { return this.floats; }
  /** Wróg szykuje cios (ostatnie WINDUP_MS przed uderzeniem) – tylko do efektów. */
  get windup() {
    const s = this.state;
    return !s.gatesOpen && this.counter.phase === 'idle' && this.enemyTimer >= (s.enemy.boss ? BOSS_ATTACK_MS : ENEMY_ATTACK_MS) - WINDUP_MS;
  }

  private emit() {
    this.version++;
    this.listeners.forEach((l) => l());
  }

  /** Podmienia stan w pamięci (import/reset) i zapisuje – auto-save nie nadpisze go starym stanem. */
  replaceState(next: GameState) {
    this.state = next;
    this.floats = [];
    this.attackTimer = 0;
    this.enemyTimer = 0;
    this.save();
    this.emit();
  }

  resetGame() {
    this.replaceState(initialState());
  }

  save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.state)); } catch { /* brak miejsca */ }
  }

  private addFloat(value: string, kind: FloatText['kind']) {
    const id = this.floatId++;
    this.floats = [...this.floats.slice(-10), { id, value, kind, x: 20 + Math.random() * 60 }];
    setTimeout(() => {
      this.floats = this.floats.filter((f) => f.id !== id);
      this.emit();
    }, 900);
  }

  private nextEnemy(boss: boolean) {
    const s = this.state;
    s.enemy = spawnEnemy(s, boss);
    s.gatesOpen = false;
    s.gateTimer = GATE_INTERVAL_MS;
    s.gates = rollGates();
    this.attackTimer = 0;
    this.enemyTimer = 0;
    this.spawns++;
    s.relicOffer = rollRelicOffer(s.relics);
    this.resetCounter();
  }

  private resetCounter() {
    this.counter = { phase: 'idle', left: 0 };
    this.counterIn = COUNTER_MIN_MS + Math.random() * (COUNTER_MAX_MS - COUNTER_MIN_MS);
  }

  tick() {
    const s = this.state;
    s.skillCooldown = Math.max(0, s.skillCooldown - TICK_MS);
    s.chargeLeft = Math.max(0, s.chargeLeft - TICK_MS);

    if (s.gatesOpen) {
      // wróg pokonany – okno wyboru bramy; po czasie oddział idzie dalej sam
      s.gateTimer -= TICK_MS;
      if (s.gateTimer <= 0) this.nextEnemy(false);
      this.emit();
      return;
    }

    this.attackTimer += TICK_MS;
    if (this.attackTimer >= ATTACK_MS / (1 + bonusOf(s, 'speed'))) {
      this.attackTimer = 0;
      this.strike(1, 'auto');
    }

    if (!s.gatesOpen) this.tickEnemy();
    this.emit();
  }

  /**
   * Atak wroga. Boss dodatkowo co 6–8 s ładuje cios (okno kontry); ładowanie zastępuje zwykły cykl ataku
   * (enemyTimer jest zerowany i zamrożony), więc nigdy nie ma dwóch ciosów naraz.
   */
  private tickEnemy() {
    const s = this.state;
    const c = this.counter;
    if (s.enemy.boss) {
      if (c.phase === 'stunned') {
        c.left -= TICK_MS;
        if (c.left <= 0) { this.resetCounter(); this.enemyTimer = 0; }
        return;
      }
      if (c.phase === 'charging') {
        c.left -= TICK_MS;
        if (c.left <= 0) this.counterFail();
        return;
      }
      this.counterIn -= TICK_MS;
      if (this.counterIn <= 0) {
        this.counter = { phase: 'charging', left: COUNTER_WINDOW_MS };
        this.enemyTimer = 0;
        return;
      }
    }
    this.enemyTimer += TICK_MS;
    if (this.enemyTimer >= (s.enemy.boss ? BOSS_ATTACK_MS : ENEMY_ATTACK_MS)) {
      this.enemyTimer = 0;
      this.enemyStrike();
    }
  }

  /** Kontra: trafiona w oknie = ogłuszenie 2.5 s + krytyk 15% maks. HP bossa, bez strat morale. */
  counterAttack(): boolean {
    const s = this.state;
    if (this.counter.phase !== 'charging' || s.gatesOpen || !s.enemy.boss) return false;
    this.counter = { phase: 'stunned', left: COUNTER_STUN_MS };
    this.enemyTimer = 0;
    const dmg = Math.max(1, Math.round(s.enemy.maxHp * COUNTER_DMG_PCT));
    s.enemy.hp -= dmg;
    this.hits++;
    this.counterHits++;
    this.lastSource = 'tap';
    this.lastCrit = true;
    this.addFloat(`-${dmg}`, 'crit');
    playCrit();
    if (s.enemy.hp <= 0) this.onKill();
    this.emit();
    return true;
  }

  /** Spóźniona kontra: boss zabiera 30% rycerzy (min. 1, zostaje ≥1). */
  private counterFail() {
    const s = this.state;
    const lost = Math.min(s.knights - 1, Math.max(1, Math.round(s.knights * COUNTER_PENALTY)));
    if (lost > 0) s.knights -= lost;
    s.squadHp = Math.min(s.squadHp, maxHpOf(s));
    this.counterMisses++;
    this.enemyHits++;
    this.addFloat(`-${Math.max(0, lost)} RYCERZY`, 'hurt');
    this.resetCounter();
    this.enemyTimer = 0;
  }

  /** Cios oddziału (auto) lub ręczne cięcie (tap). */
  private strike(mult: number, source: 'auto' | 'tap') {
    const s = this.state;
    const crit = Math.random() < (source === 'tap' ? 0.2 : 0.15) + bonusOf(s, 'crit') + equipStats(s).crit;
    const bossMult = s.enemy.boss ? 1 + bonusOf(s, 'boss') : 1;
    const dmg = Math.max(1, Math.round(squadDamage(s) * mult * bossMult * (crit ? 1.5 : 1)));
    s.enemy.hp -= dmg;
    this.hits++;
    this.lastSource = source;
    this.lastCrit = crit || s.chargeLeft > 0;
    this.addFloat(`-${dmg}`, this.lastCrit ? 'crit' : 'hit');
    if (this.lastCrit) playCrit(); else playHit();
    if (s.enemy.hp <= 0) this.onKill();
  }

  /** Ręczne cięcie po tapnięciu w potwora. Zwraca false, gdy nie ma w co uderzyć. */
  tap(): boolean {
    const s = this.state;
    const now = performance.now();
    if (s.gatesOpen || now - this.lastTap < TAP_GAP_MS) return false;
    this.lastTap = now;
    if (s.taps < TAP_HINT_LIMIT) s.taps++;
    this.strike(TAP_DAMAGE, 'tap');
    // Podwójne Cięcie: 25% szans na drugi atak (jeśli wróg przeżył)
    if (hasRelic(s, 'double') && Math.random() < 0.25 && !s.gatesOpen) this.strike(TAP_DAMAGE, 'tap');
    this.emit();
    return true;
  }

  private enemyStrike() {
    const s = this.state;
    const dmg = enemyDamage(s);
    s.squadHp -= dmg;
    this.enemyHits++;
    this.addFloat(`-${dmg}`, 'hurt');
    if (s.squadHp <= 0) this.wipe();
  }

  /** Oddział poległ: cofnięcie o 1 falę (UI przełącza na Kuźnię). */
  private wipe() {
    const s = this.state;
    s.wave = Math.max(1, s.wave - 1);
    s.kills = 0;
    s.chargeLeft = 0;
    s.squadHp = maxHpOf(s);
    this.nextEnemy(false);
    this.retreat = { n: this.retreat.n + 1, wave: s.wave };
    this.save();
  }

  private onKill() {
    const s = this.state;
    const b = BIOMES[s.biome];
    const gold = Math.round((8 + s.wave * 3) * b.gold * (s.enemy.boss ? 5 : 1) * (1 + 0.3 * s.fort.vault) * (1 + bonusOf(s, 'gold')) * shopGoldMult(s) * (hasRelic(s, 'gold_curse') ? 2 : 1));
    s.gold += gold;
    this.addFloat(`+${gold}`, 'gold');
    playCoin();
    if (s.enemy.boss) {
      s.upgraders += s.bossChest;
      s.bossChest = 0;
      if (Math.random() < 0.5) s.scrolls += 1;
    } else if (Math.random() < 0.12) {
      s.upgraders += 1;
    }
    if (s.enemy.boss) s.chests++;
    if (hasRelic(s, 'vampire')) s.knights += 2;
    s.kills++;
    if (s.kills >= KILLS_PER_WAVE) { s.kills = 0; s.wave++; }
    s.squadHp = Math.min(maxHpOf(s), s.squadHp + maxHpOf(s) * 0.3);
    s.gatesOpen = true;
    s.gateTimer = GATE_INTERVAL_MS;
    this.attackTimer = 0;
    this.enemyTimer = 0;
  }

  chooseGate(gate: Gate) {
    const s = this.state;
    if (!s.gatesOpen) return;
    this.lastGate = { n: this.lastGate.n + 1, text: gateText(gate) };
    s.biome = gate.biome;
    s.knights += gate.knights;
    s.gold += gate.gold;
    s.upgraders += gate.boss ? 0 : gate.upgraders;
    s.bossChest = gate.boss ? gate.upgraders : 0;
    s.squadHp = Math.min(maxHpOf(s), s.squadHp + maxHpOf(s) * 0.2);
    this.nextEnemy(gate.boss);
    if (gate.boss) s.enemy.maxHp = s.enemy.hp = Math.round(s.enemy.maxHp * (gate.knights ? 1.3 : 1));
    this.emit();
    this.save();
  }

  /** Wybór reliktu zamiast zwykłej bramy – nadal prowadzi do następnego wroga. */
  chooseRelic(): boolean {
    const s = this.state;
    if (!s.gatesOpen || !s.relicOffer) return false;
    s.relics = [...s.relics, s.relicOffer];
    s.relicOffer = null;
    this.lastGate = { n: this.lastGate.n + 1, text: 'RELIKT!' };
    this.nextEnemy(false);
    this.emit();
    this.save();
    return true;
  }

  /** Otwiera Skrzynię Łupów: losuje przedmiot do rozstrzygnięcia (zapisany w stanie – nie ginie przy odświeżeniu). */
  openChest(): Item | null {
    const s = this.state;
    if (!s.pendingItem && s.chests > 0) {
      s.chests--;
      s.pendingItem = rollItem();
      this.save();
      this.emit();
    }
    return s.pendingItem;
  }

  equipPending(): boolean {
    const s = this.state;
    const it = s.pendingItem;
    if (!it) return false;
    const before = maxHpOf(s);
    s.equipment = { ...s.equipment, [it.slot]: it };
    s.pendingItem = null;
    s.squadHp = Math.min(maxHpOf(s), s.squadHp + Math.max(0, maxHpOf(s) - before));
    this.emit();
    this.save();
    return true;
  }

  salvagePending(): boolean {
    const s = this.state;
    if (!s.pendingItem) return false;
    s.pendingItem = null;
    s.upgraders += 1;
    this.emit();
    this.save();
    return true;
  }

  useSkill() {
    const s = this.state;
    if (s.skillCooldown > 0) return false;
    s.chargeLeft = SKILL_DURATION_MS;
    s.skillCooldown = SKILL_COOLDOWN_MS;
    this.emit();
    return true;
  }

  /** Zwraca wynik próby ulepszenia lub null, gdy nie stać gracza. */
  upgrade(useScroll: boolean): 'success' | 'fail' | 'protected' | null {
    const s = this.state;
    if (s.swordLevel >= MAX_SWORD) return null;
    const cost = forgeCost(s.swordLevel);
    if (s.gold < cost.gold || s.upgraders < cost.upgraders) return null;
    s.gold -= cost.gold;
    s.upgraders -= cost.upgraders;
    let result: 'success' | 'fail' | 'protected';
    if (Math.random() < forgeChance(s.swordLevel, s.fort.smith)) {
      s.swordLevel++;
      result = 'success';
    } else if (useScroll && s.scrolls > 0) {
      s.scrolls--;
      result = 'protected';
    } else {
      s.swordLevel = Math.max(0, s.swordLevel - 1);
      result = 'fail';
    }
    this.emit();
    this.save();
    return result;
  }

  /** Przelosowanie obu zaczarowanych bonusów za Ulepszacze. */
  rerollBonuses(): boolean {
    const s = this.state;
    if (s.upgraders < REROLL_COST) return false;
    s.upgraders -= REROLL_COST;
    s.bonuses = [rollBonus(), rollBonus()];
    this.emit();
    this.save();
    return true;
  }

  get canPrestige() { return this.state.wave >= PRESTIGE_MIN_WAVE; }

  /** Powrót do Twierdzy: reset fali, złota i przebiegu; zostaje miecz, Ulepszacze, Zwoje, bonusy. */
  prestige(): number {
    const s = this.state;
    if (s.wave < PRESTIGE_MIN_WAVE) return 0;
    const gained = soulsForWave(s.wave);
    s.souls += gained;
    const fresh = initialState();
    s.wave = 1; s.kills = 0; s.gold = 0; s.knights = fresh.knights; s.biome = 'forest';
    s.bossChest = 0; s.skillCooldown = 0; s.chargeLeft = 0;
    s.relics = []; s.relicOffer = null;
    s.squadHp = maxHpOf(s);
    this.nextEnemy(false);
    this.emit();
    this.save();
    return gained;
  }

  buyFort(key: FortKey, max: number): boolean {
    const s = this.state;
    const lvl = s.fort[key];
    const cost = fortCost(lvl);
    if (lvl >= max || s.souls < cost) return false;
    s.souls -= cost;
    s.fort[key] = lvl + 1;
    if (key === 'morale') s.squadHp = Math.min(maxHpOf(s), s.squadHp + squadMaxHp(s.knights) * 0.2);
    this.emit();
    this.save();
    return true;
  }

  /** Ile ms do ponownej dostępności nagrody reklamowej. */
  adCooldownLeft(id: AdId): number {
    return Math.max(0, (this.state.adReadyAt[id] ?? 0) - Date.now());
  }

  /** Przyznaje nagrodę reklamową (po obejrzeniu reklamy lub od razu z No-Ads). */
  grantAd(id: AdId): boolean {
    const s = this.state;
    if (this.adCooldownLeft(id) > 0) return false;
    const now = Date.now();
    s.adReadyAt = { ...s.adReadyAt, [id]: now + AD_COOLDOWN_MS };
    if (id === 'gold2') s.goldBoostUntil = Math.max(now, s.goldBoostUntil) + GOLD_BOOST_MS;
    else if (id === 'scroll') s.scrolls += 1;
    else s.upgraders += 5;
    this.emit();
    this.save();
    return true;
  }

  /** Przyznaje zawartość produktu (wywoływane po udanym – testowym – zakupie). */
  applyPurchase(id: ProductId): boolean {
    const s = this.state;
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product || (product.oneTime && s.owned.includes(id))) return false;
    if (id === 'smith_pack') { s.scrolls += 5; s.upgraders += 20; s.gold += 5000; }
    if (id === 'archmage_chest') { s.scrolls += 15; s.upgraders += 50; s.souls += 10; }
    if (product.oneTime) s.owned = [...s.owned, id];
    this.emit();
    this.save();
    return true;
  }
}