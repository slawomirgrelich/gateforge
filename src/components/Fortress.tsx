import { motion } from 'framer-motion';
import { Castle, Ghost } from 'lucide-react';
import { FORT_UPGRADES, PRESTIGE_MIN_WAVE, fortCost, soulsForWave } from '../game/meta';
import type { GameState } from '../game/types';
import { store, vibrate } from '../game/useGame';
import { playForgeSuccess, playGate } from '../utils/soundManager';

export function Fortress({ s, onPrestige }: { s: GameState; onPrestige: (souls: number) => void }) {
  const can = s.wave >= PRESTIGE_MIN_WAVE;
  const gain = soulsForWave(s.wave);
  const prestige = () => {
    const g = store.prestige();
    if (g > 0) {
      vibrate([40, 30, 40]);
      playGate();
      onPrestige(g);
    }
  };
  return (
    <div className="relative h-full overflow-hidden bg-[#0b0810]">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 20%, #3b1d5c 0%, #120a1c 55%, #060408 100%)' }} />
      <div
        className="relative h-full overflow-y-auto px-4 flex flex-col gap-3 [&>*]:shrink-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 84px)' }}
      >
        <h1 className="text-center font-display text-3xl font-black tracking-[0.2em] text-gold-300" style={{ textShadow: '0 2px 0 #000, 0 0 16px #a855f7' }}>
          <Castle className="inline -mt-1 mr-2" size={26} />TWIERDZA
        </h1>
        <div className="mx-auto flex items-center gap-2 rounded-full border border-violet-400/60 bg-black/60 px-4 py-1">
          <Ghost size={18} className="text-violet-300" />
          <span className="num text-lg text-violet-200">{s.souls}</span>
          <span className="text-xs text-slate-400">Dusze Bossów</span>
        </div>

        <div className="panel-obsidian rounded-xl p-3 text-sm flex flex-col gap-2">
          <p className="text-slate-300 leading-snug">
            Wróć do Twierdzy od <b className="text-gold-300">Fali {PRESTIGE_MIN_WAVE}</b>. Reset: fala, złoto, oddział. Zostają: miecz, Ulepszacze, Zwoje i bonusy.
          </p>
          <div className="flex justify-between">
            <span className="text-slate-400">Aktualna fala</span>
            <span className="num text-gold-300">{s.wave}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">Nagroda</span>
            <span className="num text-violet-300">+{can ? gain : 0} Dusz</span>
          </div>
          <button
            onClick={prestige}
            disabled={!can}
            className="btn-gold w-full min-h-14 px-2 font-display font-extrabold text-sm tracking-wider active:translate-y-0.5"
          >
            POWRÓT DO TWIERDZY (PRESTIŻ)
          </button>
          {!can && <p className="text-center text-[11px] text-red-400">Dotrzyj do Fali {PRESTIGE_MIN_WAVE}.</p>}
        </div>

        {FORT_UPGRADES.map((u) => {
          const lvl = s.fort[u.key];
          const cost = fortCost(lvl);
          const maxed = lvl >= u.max;
          const afford = s.souls >= cost && !maxed;
          return (
            <motion.div key={u.key} className="panel-obsidian rounded-xl p-3 flex items-center gap-3" layout>
              <div className="flex-1 min-w-0">
                <div className="flex items-baseline gap-2">
                  <span className="font-display font-extrabold text-gold-300" style={{ textShadow: '0 1px 2px #000' }}>{u.name}</span>
                  <span className="num text-xs text-violet-300">Poz. {lvl}</span>
                </div>
                <div className="text-xs text-slate-400 leading-tight">{u.desc}</div>
              </div>
              <button
                disabled={!afford}
                onClick={() => { if (store.buyFort(u.key, u.max)) { vibrate(20); playForgeSuccess(); } }}
                className="btn-gold shrink-0 w-20 h-12 font-display font-extrabold text-sm active:translate-y-0.5 flex items-center justify-center gap-1"
              >
                {maxed ? 'MAX' : (<><Ghost size={14} /><span className="num">{cost}</span></>)}
              </button>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
