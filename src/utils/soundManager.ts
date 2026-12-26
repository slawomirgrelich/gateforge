import { asset } from './asset';
import { getSettings, subscribeSettings, updateSettings } from './settings';
/**
 * Proceduralne SFX (Web Audio API) – krótkie, niskie, stłumione dźwięki oparte na
 * szumie (biały/różowy) przepuszczonym przez filtr dolnoprzepustowy. Bez pisków.
 * Opcjonalnie: plik public/assets/sfx/<nazwa>.mp3 (lub .ogg/.wav) zastępuje dźwięk
 * syntetyzowany. Brak plików nie powoduje błędów.
 */
type SfxName = 'hit' | 'crit' | 'charge' | 'gate' | 'coin' | 'anvil' | 'forgeSuccess' | 'forgeFail' | 'hurt';

const MASTER_BASE = 0.6;
const EXTS = ['mp3', 'ogg', 'wav'];

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: { white: AudioBuffer; pink: AudioBuffer } | null = null;
const files = new Map<SfxName, AudioBuffer | null>();
const lastPlay = new Map<SfxName, number>();

function makeNoise(c: AudioContext) {
  const len = c.sampleRate * 2;
  const white = c.createBuffer(1, len, c.sampleRate);
  const pink = c.createBuffer(1, len, c.sampleRate);
  const w = white.getChannelData(0);
  const p = pink.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < len; i++) {
    const x = Math.random() * 2 - 1;
    w[i] = x;
    b0 = 0.99886 * b0 + x * 0.0555179;
    b1 = 0.99332 * b1 + x * 0.0750759;
    b2 = 0.969 * b2 + x * 0.153852;
    b3 = 0.8665 * b3 + x * 0.3104856;
    b4 = 0.55 * b4 + x * 0.5329522;
    b5 = -0.7616 * b5 - x * 0.016898;
    p[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11;
    b6 = x * 0.115926;
  }
  return { white, pink };
}

function getCtx(): AudioContext | null {
  if (ctx) return ctx;
  try {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new C();
    master = ctx.createGain();
    master.gain.value = MASTER_BASE * getSettings().volume;
    master.connect(ctx.destination);
    noiseBuf = makeNoise(ctx);
    void preloadFiles();
  } catch { ctx = null; }
  return ctx;
}

async function preloadFiles() {
  const names: SfxName[] = ['hit', 'crit', 'charge', 'gate', 'coin', 'anvil', 'forgeSuccess', 'forgeFail', 'hurt'];
  await Promise.all(names.map(async (n) => {
    for (const ext of EXTS) {
      try {
        const r = await fetch(asset(`assets/sfx/${n}.${ext}`));
        const type = r.headers.get('content-type') ?? '';
        if (!r.ok || !(type.startsWith('audio') || type.includes('ogg') || type.includes('octet'))) continue;
        files.set(n, await ctx!.decodeAudioData(await r.arrayBuffer()));
        return;
      } catch { /* następne rozszerzenie */ }
    }
    files.set(n, null);
  }));
}

/** Odblokowanie AudioContext przy pierwszym dotknięciu (iOS/Android). */
export function initSound() {
  const unlock = () => {
    const c = getCtx();
    if (c && c.state !== 'running') void c.resume();
    if (c && c.state === 'running') {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchend', unlock, true);
      window.removeEventListener('keydown', unlock, true);
    }
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('touchend', unlock, true);
  window.addEventListener('keydown', unlock, true);
}

export const isMuted = () => getSettings().muted;
export const setMuted = (m: boolean) => updateSettings({ muted: m });
export const subscribeMute = subscribeSettings;
/** Głośność SFX 0..1 (master gain). */
export function setVolume(v: number) {
  const vol = Math.min(1, Math.max(0, v));
  updateSettings({ volume: vol });
  if (master) master.gain.value = MASTER_BASE * vol;
}

function ready(name: SfxName, minGapMs = 0): AudioContext | null {
  if (getSettings().muted || getSettings().volume <= 0) return null;
  const c = getCtx();
  if (!c || c.state !== 'running') return null;
  const now = performance.now();
  if (minGapMs && now - (lastPlay.get(name) ?? 0) < minGapMs) return null;
  lastPlay.set(name, now);
  return c;
}

function playFile(name: SfxName, c: AudioContext, rate = 1): boolean {
  const buf = files.get(name);
  if (!buf || !master) return false;
  const src = c.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = rate;
  src.connect(master);
  src.start();
  return true;
}

interface Puff { at?: number; dur: number; vol: number; from: number; to?: number; pink?: boolean }

/** Stłumiony „puff” szumu: filtr dolnoprzepustowy z opadającym/narastającym cutoffem. */
function puff(c: AudioContext, o: Puff) {
  if (!master || !noiseBuf) return;
  const t0 = c.currentTime + (o.at ?? 0);
  const src = c.createBufferSource();
  src.buffer = o.pink === false ? noiseBuf.white : noiseBuf.pink;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.Q.value = 0.5;
  f.frequency.setValueAtTime(o.from, t0);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t0 + o.dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(o.vol, t0 + Math.min(0.012, o.dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + o.dur);
  src.connect(f).connect(g).connect(master);
  src.start(t0, Math.random() * 1.5);
  src.stop(t0 + o.dur + 0.02);
}

/** Niski, miękki ton – tylko dla fanfary/porażki w Kuźni. */
function low(c: AudioContext, f: number, at: number, dur: number, vol: number) {
  if (!master) return;
  const t0 = c.currentTime + at;
  const osc = c.createOscillator();
  const lp = c.createBiquadFilter();
  const g = c.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(f, t0);
  lp.type = 'lowpass';
  lp.frequency.value = 500;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(lp).connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const jitter = () => 0.9 + Math.random() * 0.2;

export function playHit() {
  const c = ready('hit', 90);
  if (!c) return;
  const p = jitter();
  if (playFile('hit', c, p)) return;
  puff(c, { dur: 0.09, vol: 0.4, from: 1100 * p, to: 260 });
  puff(c, { dur: 0.07, vol: 0.3, from: 320 * p, to: 120 });
}

export function playCrit() {
  const c = ready('crit', 90);
  if (!c) return;
  const p = jitter();
  if (playFile('crit', c, p)) return;
  puff(c, { dur: 0.13, vol: 0.5, from: 1500 * p, to: 280 });
  puff(c, { dur: 0.12, vol: 0.4, from: 260 * p, to: 90 });
}

export function playCharge() {
  const c = ready('charge', 200);
  if (!c) return;
  if (playFile('charge', c)) return;
  puff(c, { dur: 0.4, vol: 0.2, from: 180, to: 800 });
  puff(c, { at: 0.12, dur: 0.3, vol: 0.18, from: 600, to: 150 });
}

export function playGate() {
  const c = ready('gate', 150);
  if (!c) return;
  if (playFile('gate', c)) return;
  puff(c, { dur: 0.45, vol: 0.22, from: 250, to: 1000 });
  puff(c, { at: 0.2, dur: 0.3, vol: 0.15, from: 900, to: 200 });
}

export function playCoin() {
  const c = ready('coin', 70);
  if (!c) return;
  if (playFile('coin', c)) return;
  puff(c, { dur: 0.05, vol: 0.16, from: 1400, to: 700, pink: false });
  puff(c, { at: 0.06, dur: 0.07, vol: 0.14, from: 1700, to: 800, pink: false });
}

export function playAnvil() {
  const c = ready('anvil', 60);
  if (!c) return;
  if (playFile('anvil', c)) return;
  puff(c, { dur: 0.06, vol: 0.6, from: 1800, to: 500 });
  puff(c, { dur: 0.3, vol: 0.6, from: 380, to: 70 });
  puff(c, { at: 0.02, dur: 0.35, vol: 0.2, from: 900, to: 300 });
}

export function playHurt() {
  const c = ready('hurt', 150);
  if (!c) return;
  if (playFile('hurt', c)) return;
  puff(c, { dur: 0.28, vol: 0.6, from: 600, to: 90 });
  puff(c, { dur: 0.2, vol: 0.35, from: 200, to: 60 });
}

export function playForgeSuccess() {
  const c = ready('forgeSuccess');
  if (!c) return;
  if (playFile('forgeSuccess', c)) return;
  [196, 247, 294].forEach((f, i) => low(c, f, i * 0.1, 0.6, 0.18));
  puff(c, { dur: 0.25, vol: 0.2, from: 900, to: 300 });
}

export function playForgeFail() {
  const c = ready('forgeFail');
  if (!c) return;
  if (playFile('forgeFail', c)) return;
  puff(c, { dur: 0.5, vol: 0.5, from: 700, to: 70 });
  low(c, 65, 0, 0.9, 0.3);
}
