import { AnimatePresence, motion } from 'framer-motion';
import { Gift } from 'lucide-react';
import { useState } from 'react';
import { RARITY_STYLE } from '../game/meta';
import { SLOTS, SLOT_INFO, statLines } from '../game/roguelite';
import type { EquipSlot, GameState, Item } from '../game/types';
import { store, vibrate } from '../game/useGame';
import { playGate } from '../utils/soundManager';
import { RpgButton } from './ui/RpgButton';

/** Trzy sloty ekwipunku (kolor = rzadkość), pionowo obok miecza w Kuźni. */
export function EquipSlots({ s }: { s: GameState }) {
  return (
    <div className="flex flex-col gap-1.5">
      {SLOTS.map((slot) => {
        const it = s.equipment[slot];
        const c = it ? RARITY_STYLE[it.rarity].color : '#4b4b57';
        return (
          <div
            key={slot}
            title={it ? `${SLOT_INFO[slot].name}: ${statLines(it).join(', ')}` : SLOT_INFO[slot].name}
            className="relative grid h-[44px] w-[44px] place-items-center rounded-lg border-2 bg-black/70 text-xl"
            style={{ borderColor: c, boxShadow: it ? `0 0 12px ${c}aa, inset 0 0 8px ${c}55` : 'inset 0 2px 6px #000' }}
          >
            <span className={it ? '' : 'opacity-30 grayscale'}>{SLOT_INFO[slot].icon}</span>
          </div>
        );
      })}
    </div>
  );
}

function ItemCard({ slot, item, label }: { slot: EquipSlot; item: Item | null; label: string }) {
  const c = item ? RARITY_STYLE[item.rarity].color : '#4b4b57';
  return (
    <div className="flex-1 rounded-xl border-2 bg-black/60 p-2 text-center" style={{ borderColor: c, boxShadow: item ? `0 0 14px ${c}66` : undefined }}>
      <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{label}</div>
      <div className="text-3xl">{SLOT_INFO[slot].icon}</div>
      {item ? (
        <>
          <div className="font-display text-sm font-black" style={{ color: c }}>{SLOT_INFO[slot].name}</div>
          <div className="text-[10px] font-bold uppercase" style={{ color: c }}>{RARITY_STYLE[item.rarity].name}</div>
          <div className="mt-1 flex flex-col gap-0.5">
            {statLines(item).map((l) => <span key={l} className="num text-xs font-bold text-green-300">{l}</span>)}
          </div>
        </>
      ) : (
        <div className="py-3 text-xs text-slate-500">pusty slot</div>
      )}
    </div>
  );
}

/** Pływająca skrzynia – wisi na ekranie, dopóki gracz jej nie otworzy / nie rozstrzygnie przedmiotu. */
export function ChestButton({ s, onOpen }: { s: GameState; onOpen: () => void }) {
  const n = s.chests + (s.pendingItem ? 1 : 0);
  if (n <= 0) return null;
  return (
    <motion.button
      aria-label="Skrzynia Łupów"
      onClick={() => { vibrate(20); store.openChest(); onOpen(); }}
      className="absolute left-3 z-20 grid h-[72px] w-[72px] place-items-center rounded-2xl border-2 border-gold-400 bg-black/70"
      style={{ top: '52%' }}
      animate={{ y: [0, -6, 0], boxShadow: ['0 0 12px #f59e0b', '0 0 30px #fbbf24', '0 0 12px #f59e0b'] }}
      transition={{ repeat: Infinity, duration: 1.6 }}
      whileTap={{ scale: 0.92 }}
    >
      <Gift size={34} className="text-gold-300" style={{ filter: 'drop-shadow(0 0 6px #f59e0b)' }} />
      <span className="absolute -bottom-2 rounded-full bg-gold-500 px-1.5 text-[10px] font-black text-black">SKRZYNIA{n > 1 ? ` x${n}` : ''}</span>
    </motion.button>
  );
}

/** Modal skrzyni: animacja otwarcia, porównanie z obecnym przedmiotem, ZAŁÓŻ / PRZETOP. Zamknięcie nie gubi przedmiotu. */
export function ChestModal({ s, open, onClose }: { s: GameState; open: boolean; onClose: () => void }) {
  const [revealed, setRevealed] = useState(false);
  const it = s.pendingItem;
  const show = open && !!it;
  const cur = it ? s.equipment[it.slot] : null;
  const c = it ? RARITY_STYLE[it.rarity].color : '#fff';
  return (
    <AnimatePresence onExitComplete={() => setRevealed(false)}>
      {show && it && (
        <motion.div
          className="absolute inset-0 z-[60] grid place-items-center bg-black/70 px-4 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        >
          <motion.div
            className="panel-obsidian w-full max-w-sm rounded-2xl p-4 text-center"
            style={{ borderColor: c, boxShadow: `0 0 30px ${c}66` }}
            initial={{ scale: 0.7, y: 40 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.8, opacity: 0 }}
          >
            <h2 className="font-display text-xl font-black text-gold-300" style={{ textShadow: '0 2px 0 #000' }}>SKRZYNIA ŁUPÓW</h2>
            {!revealed ? (
              <motion.button
                className="mx-auto mt-4 flex flex-col items-center gap-2"
                onClick={() => { vibrate([20, 30, 40]); playGate(); setRevealed(true); }}
                animate={{ rotate: [-4, 4, -4], scale: [1, 1.06, 1] }}
                transition={{ repeat: Infinity, duration: 0.7 }}
              >
                <Gift size={84} className="text-gold-300" style={{ filter: 'drop-shadow(0 0 16px #f59e0b)' }} />
                <span className="text-xs font-bold text-gold-200">Dotknij, by otworzyć</span>
              </motion.button>
            ) : (
              <>
                <motion.div className="mt-3 flex gap-2" initial={{ scale: 0.3, opacity: 0, rotate: -8 }} animate={{ scale: 1, opacity: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 220, damping: 14 }}>
                  <ItemCard slot={it.slot} item={cur} label="Obecny" />
                  <ItemCard slot={it.slot} item={it} label="Nowy" />
                </motion.div>
                <div className="mt-4 flex flex-col gap-2">
                  <RpgButton variant="gold" className="h-11 w-full" onClick={() => { store.equipPending(); setRevealed(false); onClose(); }}>ZAŁÓŻ</RpgButton>
                  <RpgButton variant="obsidian" className="h-11 w-full" onClick={() => { store.salvagePending(); setRevealed(false); onClose(); }}>PRZETOP NA +1 ULEPSZACZ</RpgButton>
                </div>
              </>
            )}
            <button className="mt-3 text-xs text-slate-400 underline" onClick={onClose}>Zdecyduj później</button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
