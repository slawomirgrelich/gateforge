import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { useSettings } from '../utils/settings';
import { useEffect, useRef, useState, type PointerEvent, type ReactElement } from 'react';
import { BIOMES } from '../game/data';
import { maxHpOf } from '../game/store';
import { store, vibrate } from '../game/useGame';
import type { BiomeId, FloatText, GameState } from '../game/types';
import { playHurt } from '../utils/soundManager';
import { TAP_HINT_LIMIT } from '../game/meta';
import { Mist, Particles } from './Particles';
import { Backdrop, Road, Scenery } from './RoadScenery';
import { BG_FILES, ScrollingBg, useHasBg } from './ScrollingBg';
import { Slash, type SlashFx } from './Slash';
import { Asset, DragonArt, ImpArt, KnightArt, SkeletonArt, WolfArt } from './art/GameArt';

const BOSS_ART: Record<BiomeId, { file: string; Art: () => ReactElement }> = {
  forest: { file: 'boss-dragon.png', Art: DragonArt },
  ruins: { file: 'boss-dragon.png', Art: DragonArt },
  volcano: { file: 'boss-dragon.png', Art: DragonArt },
};
const MINION_ART: Record<BiomeId, { file: string; Art: () => ReactElement }> = {
  forest: { file: 'goblin.png', Art: WolfArt },
  ruins: { file: 'skeleton.png', Art: SkeletonArt },
  volcano: { file: 'imp.png', Art: ImpArt },
};

/** Kolor oświetlenia krawędziowego postaci (blask od dołu) zależny od biomu. */
const RIM: Record<BiomeId, string> = { forest: '#34d399', ruins: '#a78bfa', volcano: '#ff6a1a' };

const FLOAT_STYLE: Record<FloatText['kind'], { cls: string; color: string; scale: number[] }> = {
  hit: { cls: 'text-4xl', color: '#ff4040', scale: [0.8, 1.1, 1] },
  crit: { cls: 'text-6xl', color: '#ffd23a', scale: [0.5, 1.9, 1.35] },
  gold: { cls: 'text-2xl', color: '#f4d98a', scale: [0.8, 1.1, 1] },
  hurt: { cls: 'text-4xl', color: '#ff2a2a', scale: [0.6, 1.5, 1.2] },
};

function BiomeLayers({ biome, sky }: { biome: BiomeId; sky: string }) {
  const hasBg = useHasBg(BG_FILES[biome]);
  if (hasBg) return <ScrollingBg file={BG_FILES[biome]} />;
  return (
    <>
      <Backdrop biome={biome} sky={sky} />
      <Road biome={biome} />
      <Scenery biome={biome} />
    </>
  );
}

/** Miękki, rozmyty cień kontaktowy pod postacią. */
function ContactShadow({ w, className = '' }: { w: number; className?: string }) {
  return (
    <div
      className={`absolute left-1/2 -translate-x-1/2 h-5 rounded-[50%] bg-black blur-md opacity-75 pointer-events-none ${className}`}
      style={{ width: w }}
    />
  );
}

/** Szeroki, ozdobny pasek HP bossa/wroga z „trailing damage bar”. */
function EnemyBar({ s, pct }: { s: GameState; pct: number }) {
  const boss = s.enemy.boss;
  return (
    <div className={`${boss ? 'w-[92%]' : 'w-[72%]'} panel-obsidian rounded-md px-3 py-1.5`} style={{ borderColor: boss ? '#b3262b' : '#9a7430' }}>
      <div className="flex justify-between items-baseline">
        <span className="font-display text-sm font-black tracking-wider text-gold-300 truncate" style={{ textShadow: '0 2px 0 #000, 0 0 8px #000' }}>
          {boss && '☠ '}{s.enemy.name}
        </span>
        <span className="num text-xs text-slate-200" style={{ textShadow: '0 1px 2px #000' }}>
          {Math.max(0, Math.ceil(s.enemy.hp)).toLocaleString('pl-PL')}
        </span>
      </div>
      <div className={`${boss ? 'h-[18px]' : 'h-3'} relative mt-1 rounded-[3px] bg-black border border-[#3b0d0d] overflow-hidden`} style={{ boxShadow: 'inset 0 2px 5px #000' }}>
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-b from-orange-200 via-orange-400 to-amber-600"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ delay: 0.3, duration: 0.35, ease: 'easeOut' }}
        />
        <motion.div
          className="absolute inset-y-0 left-0 bg-gradient-to-b from-red-500 via-red-700 to-red-950"
          initial={false}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.06 }}
          style={{ boxShadow: '0 0 8px #e11d48aa' }}
        />
        <div className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent" />
      </div>
    </div>
  );
}

interface Props {
  s: GameState; floats: FloatText[]; hits: number; crit: boolean; gate: { n: number; text: string };
  source: 'auto' | 'tap'; enemyHits: number; spawns: number; windup: boolean;
}

export function Scene({ s, floats, hits, crit, gate, source, enemyHits, spawns, windup }: Props) {
  const biome = BIOMES[s.biome];
  const rim = RIM[s.biome];
  const art = (s.enemy.boss ? BOSS_ART : MINION_ART)[s.biome];
  const hpPct = Math.max(0, (s.enemy.hp / s.enemy.maxHp) * 100);
  const size = s.enemy.boss ? 230 : 160;
  const charging = s.chargeLeft > 0;
  const maxHp = maxHpOf(s);
  const squadPct = Math.max(0, Math.min(100, (s.squadHp / maxHp) * 100));
  const { fx, damageNumbers } = useSettings();
  const recoil = useAnimationControls();
  const lunge = useAnimationControls();
  const hero = useAnimationControls();
  const zoom = useAnimationControls();
  const shake = useAnimationControls();
  const lastGateN = useRef(gate.n);
  const lastHits = useRef(hits);
  const lastEnemyHits = useRef(enemyHits);
  const tapPos = useRef<{ x: number; y: number } | null>(null);
  const [slashes, setSlashes] = useState<SlashFx[]>([]);
  const [hurtFlash, setHurtFlash] = useState(0);
  const idRef = useRef(1);
  const [toast, setToast] = useState<{ n: number; text: string } | null>(null);

  useEffect(() => {
    if (gate.n === lastGateN.current) return;
    lastGateN.current = gate.n;
    setToast({ n: gate.n, text: gate.text });
    window.setTimeout(() => setToast(null), 1200);
    if (fx) zoom.start({ scale: [1, 1.15, 1], filter: ['brightness(2)', 'brightness(1)'], transition: { duration: 0.35 } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate.n]);

  // trafienie wroga: cięcie na ciele, biały błysk + odrzut, doskok bohatera, shake przy krytyku
  useEffect(() => {
    if (hits === lastHits.current) return;
    lastHits.current = hits;
    const pos = source === 'tap' && tapPos.current ? tapPos.current : { x: size / 2 + (Math.random() - 0.5) * 40, y: size / 2 + (Math.random() - 0.5) * 40 };
    const rot = (Math.random() < 0.5 ? -1 : 1) * (25 + Math.random() * 35);
    const id = idRef.current++;
    setSlashes((p) => [...p.slice(-5), { id, ...pos, rot, crit, charge: charging }]);
    window.setTimeout(() => setSlashes((p) => p.filter((x) => x.id !== id)), 450);
    const k = s.enemy.boss ? 1 : 0.7;
    recoil.start({
      y: [0, -14 * k, 0], x: [0, (crit ? 10 : 5) * k, 0], scale: [1, crit ? 1.12 : 1.05, 1],
      ...(fx ? { filter: ['brightness(2.2)', 'brightness(2.2)', 'brightness(1)'] } : {}),
      transition: { duration: 0.25, times: [0, 0.24, 1] },
    });
    if (crit && fx) {
      shake.start({ x: [0, -4, 4, -3, 3, 0], y: [0, 3, -3, 2, 0], transition: { duration: 0.28 } });
    }
    if (source === 'auto') {
      hero.start({ y: [0, charging ? -80 : -56, 0], scale: [1, 1.12, 1], transition: { duration: 0.24, times: [0, 0.4, 1] } });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hits]);

  // cios wroga: doskok na oddział, czerwony błysk krawędzi, drżenie bohatera
  useEffect(() => {
    if (enemyHits === lastEnemyHits.current) return;
    lastEnemyHits.current = enemyHits;
    lunge.start({ y: [0, 56, 0], scale: [1, 1.22, 1], transition: { duration: 0.32, times: [0, 0.35, 1] } });
    hero.start({ x: [0, -12, 12, -8, 8, 0], ...(fx ? { filter: ['brightness(2) sepia(1) hue-rotate(-50deg) saturate(4)', 'brightness(1)'] } : {}), transition: { duration: 0.4 } });
    if (fx) setHurtFlash((n) => n + 1);
    vibrate(s.enemy.boss ? [40, 30, 40] : 25);
    playHurt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enemyHits]);

  const onTap = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    tapPos.current = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (store.tap()) vibrate(8);
  };

  const enemyFloats = damageNumbers ? floats.filter((f) => f.kind !== 'hurt') : [];
  const hurtFloats = damageNumbers ? floats.filter((f) => f.kind === 'hurt') : [];
  const hpLow = squadPct < 30;

  return (
    <section className="absolute inset-0 overflow-hidden bg-black select-none">
      <motion.div className="absolute inset-0" animate={shake}>
        <motion.div className="absolute inset-0" animate={zoom}>
          <AnimatePresence mode="popLayout">
            <motion.div
              key={s.biome}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div className="absolute inset-0 march-sway"><BiomeLayers biome={s.biome} sky={biome.sky} /></div>
              <Particles biome={s.biome} layer="far" />
              <Mist biome={s.biome} />
              <Particles biome={s.biome} layer="near" />
            </motion.div>
          </AnimatePresence>
        </motion.div>

        {/* winieta + color grading */}
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 75% 65% at 50% 52%, transparent 40%, rgba(0,0,0,.55) 78%, rgba(0,0,0,.9) 100%)' }} />
        <div className="absolute inset-0 pointer-events-none mix-blend-soft-light" style={{ background: `linear-gradient(180deg, ${biome.accent}22, transparent 40%, ${biome.accent}33)` }} />
        {charging && fx && <div className="absolute inset-0 pointer-events-none fire-edge" />}
        {hurtFlash > 0 && (
          <motion.div
            key={hurtFlash}
            className="absolute inset-0 pointer-events-none"
            style={{ boxShadow: 'inset 0 0 80px 36px rgba(220,20,20,.95)' }}
            initial={{ opacity: 1 }}
            animate={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          />
        )}

        {/* wróg */}
        <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: 'calc(env(safe-area-inset-top) + 76px)' }}>
          {!s.gatesOpen ? (
            <EnemyBar s={s} pct={hpPct} />
          ) : (
            <motion.div
              className="panel-obsidian rounded-md px-4 py-1.5 font-display font-black text-sm text-gold-300"
              style={{ textShadow: '0 0 10px #f59e0b' }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 1 }}
            >
              ✦ WRÓG POKONANY ✦
            </motion.div>
          )}

          <div className="relative mt-2" style={{ width: size, height: size }}>
            <AnimatePresence>
              {!s.gatesOpen && (
                <motion.div
                  key={spawns}
                  className="absolute inset-0 touch-none cursor-pointer"
                  initial={{ scale: 0.2, opacity: 0, y: -20 }}
                  animate={{ scale: 1, opacity: 1, y: 0 }}
                  exit={{ scale: 0.6, opacity: 0, rotate: 25, y: 30, filter: 'brightness(3)', transition: { duration: 0.4 } }}
                  transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                  onPointerDown={onTap}
                >
                  <ContactShadow w={size * 0.75} className="-bottom-2" />
                  <motion.div animate={lunge} className="w-full h-full">
                    <motion.div animate={recoil} className="w-full h-full">
                      <div
                        className="w-full h-full breathe"
                        style={{ filter: `drop-shadow(0 8px 10px ${rim}88) drop-shadow(0 0 ${s.enemy.boss ? 16 : 6}px ${s.enemy.boss ? biome.accent : '#000'}aa)` }}
                      >
                        <Asset file={art.file} fallback={<art.Art />} className="w-full h-full pointer-events-none" />
                      </div>
                    </motion.div>
                  </motion.div>
                  {windup && (
                    <>
                      <motion.div
                        className="absolute inset-[-12%] rounded-full pointer-events-none"
                        style={{ background: 'radial-gradient(circle, rgba(255,20,20,.55) 0%, transparent 65%)' }}
                        animate={{ opacity: [0.3, 1, 0.6] }}
                        transition={{ duration: 0.4 }}
                      />
                      {[34, 58].map((l) => (
                        <span key={l} className="absolute w-2.5 h-2.5 rounded-full pointer-events-none" style={{ left: `${l}%`, top: '32%', background: '#ff2020', boxShadow: '0 0 10px 4px #f00' }} />
                      ))}
                    </>
                  )}
                  {slashes.map((fx) => <Slash key={fx.id} fx={fx} />)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {!s.gatesOpen && s.taps < TAP_HINT_LIMIT && (
            <span className="text-[10px] font-bold tracking-widest text-white/70" style={{ textShadow: '0 1px 2px #000' }}>
              ⚔ TAPNIJ, BY ATAKOWAĆ
            </span>
          )}
        </div>

        {/* liczby obrażeń zadanych wrogowi */}
        <div className="absolute inset-x-0 h-32 pointer-events-none" style={{ top: 'calc(env(safe-area-inset-top) + 150px)' }}>
          <AnimatePresence>
            {enemyFloats.map((f) => {
              const st = FLOAT_STYLE[f.kind];
              return (
                <motion.span
                  key={f.id}
                  className={`absolute num font-display ${st.cls}`}
                  style={{ left: `${f.x}%`, color: st.color, WebkitTextStroke: '1.5px #000', textShadow: `0 0 14px ${st.color}, 0 4px 0 #000, 0 0 3px #000` }}
                  initial={{ y: 50, opacity: 1, scale: 0.5 }}
                  animate={{ y: -50, opacity: [1, 1, 0], scale: st.scale }}
                  transition={{ duration: 0.9 }}
                >
                  {f.value}
                </motion.span>
              );
            })}
          </AnimatePresence>
        </div>

        {/* obrażenia otrzymane przez oddział */}
        <div className="absolute inset-x-0 bottom-[34%] h-16 pointer-events-none">
          <AnimatePresence>
            {hurtFloats.map((f) => {
              const st = FLOAT_STYLE.hurt;
              return (
                <motion.span
                  key={f.id}
                  className={`absolute num font-display ${st.cls}`}
                  style={{ left: `${30 + (f.x % 40)}%`, color: st.color, WebkitTextStroke: '1.5px #000', textShadow: '0 0 12px #f00, 0 3px 0 #000' }}
                  initial={{ y: 10, opacity: 1, scale: 0.6 }}
                  animate={{ y: -50, opacity: [1, 1, 0], scale: st.scale }}
                  transition={{ duration: 0.9 }}
                >
                  {f.value}
                </motion.span>
              );
            })}
          </AnimatePresence>
        </div>

        {/* przejście przez portal */}
        <AnimatePresence>
          {toast && (
            <motion.div key={toast.n} className="absolute inset-0 pointer-events-none flex items-center justify-center" initial={{ opacity: 1 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <motion.div
                className="absolute inset-0"
                style={{ background: 'radial-gradient(circle,#fff 0%,#ffe08a 40%,transparent 75%)' }}
                initial={{ opacity: 0.9 }}
                animate={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              />
              <motion.span
                className="relative font-display font-black text-4xl text-gold-300 text-center"
                style={{ WebkitTextStroke: '1.5px #000', textShadow: '0 0 18px #f59e0b, 0 3px 0 #000' }}
                initial={{ scale: 0.4, opacity: 0, y: 20 }}
                animate={{ scale: [0.4, 1.25, 1], opacity: [0, 1, 1, 0], y: [20, 0, -20] }}
                transition={{ duration: 1.1, times: [0, 0.3, 0.7, 1] }}
              >
                {toast.text}
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bohater + metalowy sztandar oddziału */}
        <motion.div className="absolute inset-x-0 flex justify-center pointer-events-none" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 190px)' }} animate={{ y: charging ? -22 : 0 }} transition={{ type: 'spring', stiffness: 120, damping: 14 }}>
          <div className="relative" style={{ width: 150, height: 150 }}>
            <ContactShadow w={118} className="-bottom-1" />
            {charging && <div className="absolute inset-x-0 bottom-0 h-24 rounded-full blur-xl" style={{ background: 'radial-gradient(circle,#ff9a1a99,transparent 70%)' }} />}
            <motion.div animate={hero} className="w-full h-full">
              <div
                className="w-full h-full breathe"
                style={{ filter: charging ? 'drop-shadow(0 0 14px #ff9a1a) brightness(1.25)' : `drop-shadow(0 8px 8px ${rim}77) drop-shadow(0 4px 4px rgba(0,0,0,.8))` }}
              >
                <Asset file="knight.png" fallback={<KnightArt />} className="w-full h-full" />
              </div>
            </motion.div>
            <div className="absolute left-[104%] top-2 w-[84px]">
              <motion.div
                className="relative px-2 pt-1.5 pb-4 text-center"
                style={{
                  clipPath: 'polygon(0 0,100% 0,100% 80%,50% 100%,0 80%)',
                  background: 'linear-gradient(180deg,#d6b25e 0%,#8b6a24 6%,#5a0f12 8%,#2a0709 100%)',
                  filter: 'drop-shadow(0 4px 4px #000c)',
                }}
                animate={{ rotate: [-1.5, 1.5, -1.5] }}
                transition={{ repeat: Infinity, duration: 3, ease: 'easeInOut' }}
              >
                <div className="font-display text-[9px] font-extrabold tracking-widest text-gold-300 leading-none">ODDZIAŁ</div>
                <div className="num text-2xl font-black text-gold-200 leading-tight" style={{ textShadow: '0 2px 0 #000, 0 0 8px #f59e0b88' }}>{s.knights}</div>
              </motion.div>
            </div>
            {charging && (
              <span className="absolute -top-4 inset-x-0 text-center num font-display text-sm text-yellow-300 animate-pulse" style={{ textShadow: '0 0 10px #f59e0b' }}>
                SZARŻA {(s.chargeLeft / 1000).toFixed(1)}s
              </span>
            )}
          </div>
        </motion.div>

        {/* pasek morale/HP oddziału (metalowa rama) */}
        <div className="absolute left-3 right-[104px] pointer-events-none" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
          <div className="panel-obsidian rounded-md px-2.5 py-1.5">
            <div className="flex justify-between items-baseline">
              <span className="font-display text-[10px] font-extrabold tracking-wider text-gold-300" style={{ textShadow: '0 1px 2px #000' }}>MORALE ODDZIAŁU</span>
              <span className="num text-[11px] text-slate-100" style={{ textShadow: '0 1px 2px #000' }}>{Math.max(0, Math.ceil(s.squadHp))} / {maxHp}</span>
            </div>
            <div className="h-3 mt-0.5 rounded-[3px] border border-black bg-black overflow-hidden" style={{ boxShadow: 'inset 0 2px 4px #000' }}>
              <motion.div
                className={`h-full ${hpLow ? 'bg-gradient-to-b from-red-400 to-red-800 animate-pulse' : 'bg-gradient-to-b from-emerald-300 via-emerald-500 to-emerald-800'}`}
                animate={{ width: `${squadPct}%` }}
                transition={{ duration: 0.2 }}
              />
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
