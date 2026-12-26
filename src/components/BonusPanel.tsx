import { AnimatePresence, motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { BONUS_DEFS, RARITY_STYLE, REROLL_COST } from '../game/meta';
import type { GameState } from '../game/types';
import { store, vibrate } from '../game/useGame';
import { playForgeSuccess } from '../utils/soundManager';

export function BonusPanel({ s }: { s: GameState }) {
  const [flash, setFlash] = useState(0);
  const can = s.upgraders >= REROLL_COST;
  const reroll = () => {
    if (!store.rerollBonuses()) return;
    vibrate(20);
    playForgeSuccess();
    setFlash((n) => n + 1);
  };
  return (
    <div className="relative w-full rounded-xl border-2 border-gold-600/70 bg-black/60 backdrop-blur-sm px-3 py-2 overflow-hidden">
      <h3 className="font-display text-sm font-extrabold tracking-widest text-gold-300 mb-1" style={{ textShadow: '0 1px 2px #000' }}>
        ✦ ZACZAROWANE BONUSY
      </h3>
      <div className="flex flex-col gap-1">
        {s.bonuses.map((b, i) => {
          const st = b ? RARITY_STYLE[b.rarity] : null;
          return (
            <motion.div
              key={`${i}-${flash}`}
              initial={flash ? { scale: 0.9, opacity: 0.3 } : false}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center justify-between rounded-md border px-2.5 py-0.5 bg-black/50"
              style={{ borderColor: st ? st.color : '#444', boxShadow: st ? `inset 0 0 10px ${st.color}33` : undefined }}
            >
              {b && st ? (
                <>
                  <span className="text-sm font-semibold" style={{ color: st.color, textShadow: '0 1px 2px #000' }}>
                    {BONUS_DEFS[b.kind].label}
                  </span>
                  <span className="num text-base" style={{ color: st.color }}>+{b.value}%</span>
                </>
              ) : (
                <span className="text-sm text-slate-500">Pusty slot — przelosuj bonusy</span>
              )}
            </motion.div>
          );
        })}
      </div>
      <button
        onClick={reroll}
        disabled={!can}
        className="btn-steel mt-1.5 w-full h-9 text-sm flex items-center justify-center gap-2 font-display font-extrabold tracking-wider disabled:opacity-50 active:translate-y-0.5"
      >
        PRZELOSUJ BONUSY <span className={`num flex items-center gap-0.5 ${can ? 'text-fuchsia-300' : 'text-red-400'}`}><Sparkles size={14} />{REROLL_COST}</span>
      </button>
      <AnimatePresence>
        {flash > 0 && (
          <motion.div
            key={flash}
            className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(circle, #fff 0%, #fde68a88 40%, transparent 75%)' }}
            initial={{ opacity: 0.9 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
