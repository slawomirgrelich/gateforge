import { AnimatePresence, motion } from 'framer-motion';
import { Coins, Hammer, ScrollText, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MAX_SWORD } from '../game/data';
import { useSettings } from '../utils/settings';
import { EquipSlots } from './EquipUI';
import { RpgButton } from './ui/RpgButton';
import { ScrollAdButton } from './ScrollAdButton';
import { BonusPanel } from './BonusPanel';
import { forgeChance, forgeCost, swordAtkBonus } from '../game/store';
import { store, vibrate } from '../game/useGame';
import type { GameState } from '../game/types';
import { Asset, SwordArt } from './art/GameArt';
import { playAnvil, playForgeFail, playForgeSuccess } from '../utils/soundManager';

type Result = 'success' | 'fail' | 'protected';

const FORGE_MS = 500;
const RESULT_UI: Record<Result, { text: string; color: string }> = {
  success: { text: 'SUKCES!', color: '#4ade80' },
  fail: { text: 'PORAŻKA — poziom spada', color: '#f87171' },
  protected: { text: 'Zwój ochronił miecz', color: '#7dd3fc' },
};
const CONFETTI_COLORS = ['#fff3b0', '#fbbf24', '#fb923c', '#f4d98a', '#ffffff'];

const swordGlow = (lvl: number) => (lvl >= 8 ? '#ff4d2e' : lvl >= 5 ? '#fb923c' : lvl >= 3 ? '#7dd3fc' : '#f4d98a');

function EmberField() {
  const sparks = useMemo(
    () => Array.from({ length: 18 }, () => ({
      left: Math.random() * 100, size: 2 + Math.random() * 4,
      delay: -Math.random() * 3, dur: 1.8 + Math.random() * 2, dx: (Math.random() - 0.5) * 60,
    })),
    [],
  );
  return (
    <div className="absolute inset-x-0 bottom-0 h-full pointer-events-none overflow-hidden" aria-hidden>
      {sparks.map((p, i) => (
        <span
          key={i}
          className="absolute bottom-0 rounded-full spark-up bg-orange-300"
          style={{ left: `${p.left}%`, width: p.size, height: p.size, animationDelay: `${p.delay}s`, animationDuration: `${p.dur}s`, ['--dx' as string]: `${p.dx}px` }}
        />
      ))}
    </div>
  );
}

function Confetti({ burstKey }: { burstKey: number }) {
  const bits = useMemo(
    () => Array.from({ length: 36 }, (_, i) => {
      const a = (i / 36) * Math.PI * 2 + Math.random() * 0.4;
      const d = 90 + Math.random() * 120;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d - 30, c: CONFETTI_COLORS[i % 5], s: 4 + Math.random() * 6, r: Math.random() * 540 };
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [burstKey],
  );
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {bits.map((b, i) => (
        <motion.span
          key={`${burstKey}-${i}`}
          className="absolute rounded-sm"
          style={{ width: b.s, height: b.s * 1.6, background: b.c, boxShadow: `0 0 8px ${b.c}` }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1, rotate: 0 }}
          animate={{ x: b.x, y: b.y + 60, opacity: 0, scale: 0.4, rotate: b.r }}
          transition={{ duration: 0.9 + Math.random() * 0.4, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

function Smoke() {
  return (
    <div className="absolute inset-0 pointer-events-none">
      {Array.from({ length: 9 }, (_, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{ left: `${30 + (i % 5) * 10}%`, bottom: '30%', width: 50, height: 50, background: 'radial-gradient(circle,#7f1d1dcc,#2a0505aa 60%,transparent 70%)', filter: 'blur(4px)' }}
          initial={{ opacity: 0.9, y: 0, scale: 0.4 }}
          animate={{ opacity: 0, y: -110 - i * 8, x: (i - 4) * 10, scale: 2 }}
          transition={{ duration: 1.3, delay: i * 0.05, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}

export function Forge({ s, onShake }: { s: GameState; onShake: (strong?: boolean) => void }) {
  const [protect, setProtect] = useState(false);
  const [forging, setForging] = useState(false);
  const [result, setResult] = useState<{ type: Result; n: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const maxed = s.swordLevel >= MAX_SWORD;
  const cost = forgeCost(s.swordLevel);
  const chance = forgeChance(s.swordLevel, s.fort.smith);
  const canClick = !maxed && !forging && s.gold >= cost.gold && s.upgraders >= cost.upgraders;

  const upgrade = () => {
    if (!canClick) return;
    setForging(true);
    setResult(null);
    vibrate(20);
    playAnvil();
    window.setTimeout(playAnvil, 250);
    timer.current = window.setTimeout(() => {
      const r = store.upgrade(protect);
      setForging(false);
      if (!r) return;
      setResult({ type: r, n: Date.now() });
      if (r === 'fail') { vibrate([120, 50, 160]); onShake(true); playForgeFail(); }
      else if (r === 'protected') { vibrate(60); onShake(); playForgeFail(); }
      else { vibrate([30, 30, 60]); playForgeSuccess(); }
    }, FORGE_MS);
  };

  const glow = swordGlow(s.swordLevel);
  const { fx } = useSettings();
  const res = result?.type;

  return (
    <div className="relative h-full overflow-hidden bg-[#0d0705]">
      <div className="absolute inset-x-0 bottom-0 h-[55%] z-[1] hearth pointer-events-none" style={{ background: 'radial-gradient(ellipse 90% 100% at 50% 100%, #ff5a0fcc 0%, #b4310a77 40%, transparent 75%)' }} />
      {/* płonąca kuźnia w tle */}
      <div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(ellipse at 50% 38%, #7a2208 0%, #2a0d05 45%, #0a0504 80%)' }}
      />
      <div className="absolute left-1/2 top-[22%] w-72 h-72 -translate-x-1/2 rounded-full forge-glow" style={{ background: `radial-gradient(circle, ${glow}99 0%, #ff6a1a55 35%, transparent 70%)` }} />
      <EmberField />

      <div className="relative h-full overflow-y-auto px-4 flex flex-col items-center gap-1.5 [&>*]:shrink-0" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 84px)' }}>
        <h2 className="font-display font-extrabold text-xl text-gold-300 tracking-[0.25em] flex items-center gap-2" style={{ textShadow: '0 0 14px #fb923c, 0 2px 0 #000' }}>
          <Hammer size={20} /> KUŹNIA
        </h2>

        <div className="flex gap-2 text-sm">
          <span className="flex items-center gap-1.5 rounded-full border border-fuchsia-500/50 bg-black/55 px-3 py-0.5"><Sparkles size={14} className="text-fuchsia-400" /><span className="num">{s.upgraders}</span></span>
          <span className="flex items-center gap-1.5 rounded-full border border-sky-400/50 bg-black/55 px-3 py-0.5"><ScrollText size={14} className="text-sky-300" /><span className="num">{s.scrolls}</span></span>
          <span className="flex items-center gap-1.5 rounded-full border border-gold-600/60 bg-black/55 px-3 py-0.5"><Coins size={14} className="text-gold-400" /><span className="num text-gold-300">{Math.floor(s.gold).toLocaleString('pl-PL')}</span></span>
        </div>

        {/* miecz na postumencie */}
        <div className="relative w-52 h-[150px] flex items-center justify-center">
          <div className="absolute left-full top-1/2 z-10 ml-3 -translate-y-1/2"><EquipSlots s={s} /></div>
          <div className="absolute bottom-1 w-44 h-10 rounded-[50%] border-2 border-gold-500 bg-gradient-to-b from-gold-400 via-gold-600 to-[#3a2608]" style={{ boxShadow: `0 10px 18px #000, 0 0 30px ${glow}aa, inset 0 3px 4px #fff6` }} />
          <div className="absolute bottom-4 w-32 h-6 rounded-[50%] bg-gradient-to-b from-[#2b1a0a] to-[#0a0503] border border-gold-700" style={{ boxShadow: `inset 0 0 14px ${glow}` }} />
          <motion.div
            key={result?.n ?? 0}
            className="relative w-32 h-32 mb-4"
            animate={
              forging ? { y: [0, -6, 0], rotate: [0, -3, 3, 0], scale: [1, 1.04, 1] }
              : res === 'success' ? { scale: [1, 1.35, 1], rotate: [0, -8, 8, 0] }
              : res === 'fail' ? { x: [0, -14, 14, -10, 10, 0] }
              : { y: [0, -6, 0] }
            }
            transition={forging ? { repeat: Infinity, duration: 0.12 } : res ? { duration: 0.5 } : { repeat: Infinity, duration: 2.4 }}
            style={{ filter: `drop-shadow(0 0 18px ${glow}) drop-shadow(0 8px 8px #000)` }}
          >
            <Asset file="sword-icon.png" fallback={<SwordArt glow={glow} />} className="w-full h-full" />
          </motion.div>
          <span className="absolute bottom-0 px-3 rounded-full border-2 border-gold-500 bg-black num text-xl text-gold-300 gold-shimmer" style={{ boxShadow: `0 0 16px ${glow}` }}>
            +{s.swordLevel}
          </span>
          {forging && (
            <motion.div
              className="absolute top-2 right-2 text-gold-200"
              initial={{ rotate: -50, y: -10 }}
              animate={{ rotate: [-50, 25, -50], y: [-10, 24, -10] }}
              transition={{ duration: 0.25, repeat: 2 }}
              style={{ filter: 'drop-shadow(0 0 8px #fb923c)' }}
            >
              <Hammer size={56} strokeWidth={2.2} />
            </motion.div>
          )}
          <AnimatePresence>
            {forging && fx && (
              <motion.div key="hitflash" className="absolute inset-0 rounded-full pointer-events-none"
                initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0, 0.9, 0] }} exit={{ opacity: 0 }} transition={{ duration: FORGE_MS / 1000 }}
                style={{ background: 'radial-gradient(circle,#fff 0%,#ffb347 30%,transparent 65%)' }} />
            )}
            {res === 'success' && <Confetti key={result!.n} burstKey={result!.n} />}
            {res === 'success' && (
              <motion.div key={'g' + result!.n} className="absolute inset-0 rounded-full pointer-events-none"
                initial={{ opacity: 1, scale: 0.4 }} animate={{ opacity: 0, scale: 2 }} transition={{ duration: 0.8 }}
                style={{ background: 'radial-gradient(circle,#fff6c8 0%,#ffd23a88 35%,transparent 70%)' }} />
            )}
            {res === 'fail' && <Smoke key={'s' + result!.n} />}
          </AnimatePresence>
        </div>
        {/* pasek kucia / wynik */}
        <div className="w-full h-5 flex items-center justify-center">
          {forging ? (
            <div className="w-full h-3.5 rounded-full border-2 border-gold-600 bg-black overflow-hidden">
              <motion.div
                className="h-full bg-gradient-to-r from-orange-700 via-orange-400 to-yellow-200"
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: FORGE_MS / 1000, ease: 'linear' }}
              />
            </div>
          ) : (
            <AnimatePresence mode="wait">
              {res && (
                <motion.p
                  key={result!.n}
                  className="font-display font-extrabold text-lg tracking-wider"
                  style={{ color: RESULT_UI[res].color, textShadow: `0 0 12px ${RESULT_UI[res].color}, 0 2px 0 #000` }}
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                >
                  {RESULT_UI[res].text}
                </motion.p>
              )}
            </AnimatePresence>
          )}
        </div>

        <div className="w-full rounded-xl border-2 border-gold-600/70 bg-black/60 backdrop-blur-sm px-3 py-1.5 text-xs flex flex-col gap-0.5 shadow-[inset_0_0_14px_rgba(0,0,0,.8)]">
          <div className="flex justify-between"><span className="text-slate-300">Bonus do ataku</span><span className="num text-gold-300">×{swordAtkBonus(s.swordLevel).toFixed(2)}</span></div>
          {maxed ? (
            <p className="text-center text-gold-300 font-display font-bold">Miecz osiągnął maksymalny poziom +{MAX_SWORD}</p>
          ) : (
            <>
              <div className="flex justify-between"><span className="text-slate-300">Następny poziom</span><span className="num">+{s.swordLevel + 1} <span className="text-slate-400">({swordAtkBonus(s.swordLevel + 1).toFixed(2)}×)</span></span></div>
              <div className="flex justify-between"><span className="text-slate-300">Szansa sukcesu</span><span className={`num ${chance < 1 ? 'text-orange-400' : 'text-emerald-400'}`}>{Math.round(chance * 100)}%</span></div>
              <div className="flex justify-between">
                <span className="text-slate-300">Koszt</span>
                <span className="num flex gap-3">
                  <span className={`flex items-center gap-1 ${s.gold >= cost.gold ? 'text-gold-300' : 'text-red-400'}`}><Coins size={13} />{cost.gold}</span>
                  <span className={`flex items-center gap-1 ${s.upgraders >= cost.upgraders ? 'text-fuchsia-300' : 'text-red-400'}`}><Sparkles size={13} />{cost.upgraders}</span>
                </span>
              </div>
              {chance < 1 && <p className="text-[11px] text-red-400">Porażka obniża miecz o 1 poziom.</p>}
            </>
          )}
        </div>

<BonusPanel s={s} />

        <label className="w-full flex items-center gap-2 rounded-xl border-2 border-sky-400/40 bg-black/60 px-2.5 py-1.5 text-sm">
          <input type="checkbox" className="h-5 w-5 accent-sky-400" checked={protect} onChange={(e) => setProtect(e.target.checked)} />
          <ScrollText size={18} className="text-sky-300" />
          <span className="flex-1">Użyj Zwoju Ochrony</span>
          <span className="num text-xs text-slate-400">({s.scrolls})</span>
          {s.scrolls === 0 && <ScrollAdButton noAds={s.owned.includes('noads')} />}
        </label>

        <RpgButton disabled={!canClick} onClick={upgrade} className="w-full h-12 shrink-0 text-xl tracking-[0.3em]">
          {forging ? 'KUCIE…' : 'ULEPSZ'}
        </RpgButton>
      </div>

      {/* błyski całego ekranu */}
      <AnimatePresence>
        {fx && res === 'success' && (
          <motion.div key={`ok${result!.n}`} className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(circle at 50% 40%, #fff 0%, #fde68a 40%, #f59e0b00 80%)' }}
            initial={{ opacity: 0.95 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} />
        )}
        {fx && res === 'fail' && (
          <motion.div key={`ko${result!.n}`} className="absolute inset-0 pointer-events-none bg-red-600 mix-blend-screen"
            initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.7 }} />
        )}
      </AnimatePresence>
    </div>
  );
}
