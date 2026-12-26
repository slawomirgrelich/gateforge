import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { COUNTER_WINDOW_MS } from '../game/roguelite';
import { store, vibrate } from '../game/useGame';
import { useSettings } from '../utils/settings';

const R = 52;
const CIRC = 2 * Math.PI * R;

/**
 * Kontra na bossie (QTE): czerwona aura + napis, duży przycisk w środku ekranu z kurczącym się pierścieniem.
 * Działa niezależnie od ustawienia błysków (fx wyłącza tylko pulsującą aurę i złoty błysk).
 */
export function CounterOverlay() {
  const { fx } = useSettings();
  const c = store.counter;
  const charging = c.phase === 'charging';
  const stunned = c.phase === 'stunned';
  const [flash, setFlash] = useState(0);
  const hits = store.counterHits;
  useEffect(() => { if (hits > 0 && fx) setFlash((n) => n + 1); }, [hits, fx]);

  const press = () => {
    if (store.counterAttack()) vibrate([40, 20, 60]);
  };
  const cycle = `${store.counterHits}-${store.counterMisses}-${store.spawns}`;

  return (
    <>
      <AnimatePresence>
        {charging && fx && (
          <motion.div
            key="aura"
            className="pointer-events-none absolute inset-0 z-[15]"
            style={{ boxShadow: 'inset 0 0 90px 24px rgba(220,20,20,.75)', background: 'radial-gradient(circle at 50% 22%, rgba(255,40,40,.28), transparent 60%)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.5, 1, 0.5] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, repeat: Infinity }}
          />
        )}
      </AnimatePresence>
      {charging && (
        <>
          <div className="pointer-events-none absolute inset-x-0 z-[26] text-center font-display text-2xl font-black text-red-400" style={{ top: '27%', textShadow: '0 2px 0 #000, 0 0 16px #f00' }}>
            BOSS ŁADUJE ATAK!
          </div>
          <button
            key={cycle}
            aria-label="Kontra"
            onPointerDown={(e) => { e.stopPropagation(); press(); }}
            className="absolute left-1/2 z-[27] h-[124px] w-[124px] -translate-x-1/2 active:scale-95"
            style={{ top: '40%' }}
          >
            <motion.div className="relative h-full w-full" animate={{ scale: [1, 1.08, 1] }} transition={{ duration: 0.45, repeat: Infinity }}>
              <svg viewBox="0 0 124 124" className="absolute inset-0 -rotate-90">
                <circle cx="62" cy="62" r={R} fill="none" stroke="#000a" strokeWidth="9" />
                <circle
                  cx="62" cy="62" r={R} fill="none" stroke="#ffd23a" strokeWidth="9" strokeLinecap="round"
                  strokeDasharray={CIRC}
                  className="counter-ring"
                  style={{ animationDuration: `${COUNTER_WINDOW_MS}ms`, ['--circ' as string]: CIRC }}
                />
              </svg>
              <div
                className="absolute inset-[14px] grid place-items-center rounded-full border-4 border-[#5a3d08] font-display text-[16px] font-black text-[#2a1800]"
                style={{ background: 'radial-gradient(circle at 35% 30%, #fff3b0, #f0b429 50%, #b45309)', boxShadow: '0 6px 0 #000, 0 0 30px #ffb300, inset 0 3px 6px #fff8' }}
              >
                KONTRA!
              </div>
            </motion.div>
          </button>
        </>
      )}
      {stunned && (
        <div className="pointer-events-none absolute inset-x-0 z-[26] text-center font-display text-2xl font-black text-yellow-300" style={{ top: '30%', textShadow: '0 2px 0 #000, 0 0 14px #f59e0b' }}>
          💫 BOSS OGŁUSZONY!
        </div>
      )}
      <AnimatePresence>
        {flash > 0 && (
          <motion.div
            key={flash}
            className="pointer-events-none absolute inset-0 z-[28]"
            style={{ background: 'radial-gradient(circle at 50% 40%, #fff7c2, #ffc83a99 45%, transparent 80%)' }}
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45 }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
