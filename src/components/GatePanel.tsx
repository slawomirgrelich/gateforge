import { AnimatePresence, motion } from 'framer-motion';
import { Coins, Hammer, Skull, Swords } from 'lucide-react';
import type { ReactNode } from 'react';
import { BIOMES, GATE_INTERVAL_MS, SKILL_COOLDOWN_MS, SKILL_DURATION_MS } from '../game/data';
import { store, vibrate } from '../game/useGame';
import type { BiomeId, Gate, GameState } from '../game/types';
import { playCharge, playGate } from '../utils/soundManager';
import { RELICS } from '../game/roguelite';
import type { RelicId } from '../game/types';

const GLOW: Record<BiomeId, string> = { forest: '#34d399', ruins: '#a78bfa', volcano: '#ff7a1a' };

function Reward({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <div className="flex items-center justify-center gap-1.5">
      {icon}
      <span className="num font-display text-xl font-black leading-none text-gold-300" style={{ textShadow: '0 2px 2px #000, 0 0 10px #f59e0b88' }}>
        {text}
      </span>
    </div>
  );
}

function GateCard({ gate, index }: { gate: Gate; index: number }) {
  const b = BIOMES[gate.biome];
  const glow = GLOW[gate.biome];
  const choose = () => {
    vibrate(30);
    playGate();
    store.chooseGate(gate);
  };
  const rewards: ReactNode[] = [];
  if (gate.knights) rewards.push(<Reward key="k" icon={<Swords size={18} className="text-slate-200" />} text={`+${gate.knights} RYCERZY`} />);
  if (gate.gold) rewards.push(<Reward key="g" icon={<Coins size={18} className="text-gold-400" />} text={`+${gate.gold} ZŁOTA`} />);
  if (gate.upgraders) rewards.push(<Reward key="u" icon={<Hammer size={18} className="text-orange-300" />} text={`+${gate.upgraders} ULEPSZACZY`} />);
  if (gate.boss) rewards.unshift(<Reward key="b" icon={<Skull size={18} className="text-red-400" />} text="BOSS + SKRZYNIA" />);
  return (
    <motion.button
      onClick={choose}
      initial={{ y: 260, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 20, delay: 0.08 * index }}
      whileTap={{ scale: 0.95, y: 3 }}
      className="panel-obsidian flex-1 min-w-0 rounded-xl flex flex-col items-center justify-between overflow-hidden text-center"
      style={{ borderColor: glow, boxShadow: `inset 0 0 0 2px #07070a, inset 0 0 0 3px ${glow}88, inset 0 8px 16px #000c, 0 6px 0 #000, 0 0 22px ${glow}66` }}
    >
      <div className="pt-3 flex flex-col items-center gap-1">
        <motion.div
          className="relative w-14 h-[72px] rounded-t-full border-2"
          style={{ borderColor: '#d6b25e', background: `radial-gradient(ellipse at 50% 70%, #fff 0%, ${glow} 35%, #000 100%)`, boxShadow: `0 0 18px 4px ${glow}` }}
          animate={{ boxShadow: [`0 0 12px 2px ${glow}`, `0 0 26px 8px ${glow}`, `0 0 12px 2px ${glow}`] }}
          transition={{ repeat: Infinity, duration: 1.6 }}
        >
          <div className="absolute inset-1 rounded-t-full border border-white/30" />
        </motion.div>      </div>
      <div className="flex flex-col gap-1 px-1.5 py-2 w-full">{rewards}</div>
      <div
        className="w-full py-1.5 font-display text-xs font-black tracking-widest uppercase text-black"
        style={{ background: `linear-gradient(180deg, ${b.accent}, ${glow}99)`, borderTop: '2px solid #0008', textShadow: '0 1px 0 #fff6' }}
      >
        {b.name}
      </div>
    </motion.button>
  );
}

function RelicCard({ id, index }: { id: RelicId; index: number }) {
  const r = RELICS[id];
  return (
    <motion.button
      onClick={() => { vibrate(40); playGate(); store.chooseRelic(); }}
      initial={{ y: 260, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 180, damping: 20, delay: 0.08 * index }}
      whileTap={{ scale: 0.95, y: 3 }}
      className="panel-obsidian flex-1 min-w-0 rounded-xl flex flex-col items-center justify-between overflow-hidden text-center"
      style={{ borderColor: '#c084fc', boxShadow: 'inset 0 0 0 2px #07070a, inset 0 0 0 3px #c084fc88, inset 0 8px 16px #000c, 0 6px 0 #000, 0 0 22px #c084fc88' }}
    >
      <div className="pt-3 flex flex-col items-center">
        <motion.div className="grid h-[72px] w-14 place-items-center rounded-full border-2 border-purple-300 text-3xl" style={{ background: 'radial-gradient(circle,#4c1d95,#000)' }} animate={{ boxShadow: ['0 0 10px #c084fc', '0 0 26px #c084fc', '0 0 10px #c084fc'] }} transition={{ repeat: Infinity, duration: 1.4 }}>{r.icon}</motion.div>
      </div>
      <div className="px-1.5 flex flex-col gap-1">
        <span className="font-display text-sm font-black leading-tight text-purple-200" style={{ textShadow: '0 2px 2px #000' }}>{r.name}</span>
        <span className="text-[11px] font-bold leading-tight text-green-300">{r.pros}</span>
        <span className="text-[11px] font-bold leading-tight text-red-300">{r.cons}</span>
      </div>
      <div className="w-full py-1.5 font-display text-xs font-black tracking-widest uppercase text-black bg-purple-300" style={{ borderTop: '2px solid #0008' }}>RELIKT</div>
    </motion.button>
  );
}

/** Dramatyczny overlay wyboru bramy — dopiero po pokonaniu wroga. */
export function GateOverlay({ s }: { s: GameState }) {
  const pct = Math.max(0, Math.min(100, (s.gateTimer / GATE_INTERVAL_MS) * 100));
  return (
    <AnimatePresence>
      {s.gatesOpen && (
        <motion.div
          key="overlay"
          className="absolute inset-0 z-30 bg-black/60 backdrop-blur-sm flex flex-col justify-end px-3"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 84px)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.h2
            className="text-center font-display text-xl font-black text-gold-300 mb-2"
            style={{ textShadow: '0 2px 0 #000, 0 0 14px #f59e0b' }}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            WYBIERZ BRAMĘ
          </motion.h2>
          <div className="flex gap-2 h-[250px]">
            {(s.relicOffer ? s.gates.slice(0, 1) : s.gates).map((g, i) => <GateCard key={g.id} gate={g} index={i} />)}
            {s.relicOffer && <RelicCard id={s.relicOffer} index={1} />}
          </div>
          <div className="mt-3 h-2 rounded-full bg-black border border-gold-600/70 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-gold-600 to-gold-300 transition-[width] duration-100" style={{ width: `${pct}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Okrągły, płonący medalion Szarży w zasięgu kciuka. */
export function SkillOrb({ s }: { s: GameState }) {
  const active = s.chargeLeft > 0;
  const ready = s.skillCooldown <= 0 && !active;
  const cdPct = (s.skillCooldown / SKILL_COOLDOWN_MS) * 100;
  const press = () => {
    if (store.useSkill()) {
      vibrate([30, 20, 30]);
      playCharge();
    }
  };
  return (
    <button
      onClick={press}
      disabled={!ready}
      aria-label="Szarża"
      className="absolute right-3 z-20 w-[84px] h-[84px] rounded-full active:translate-y-0.5 transition-transform disabled:cursor-default"
      style={{ bottom: 'calc(env(safe-area-inset-bottom) + 84px)' }}
    >
      {ready && (
        <div className="absolute -inset-3 pointer-events-none">
          <div className="orb-flame absolute inset-0 rounded-full blur-md" style={{ background: 'radial-gradient(circle,#ffb347 0%,#ef4444aa 55%,transparent 75%)' }} />
        </div>
      )}
      <div
        className={`relative w-full h-full rounded-full p-[5px] ${ready ? 'orb-ready' : ''}`}
        style={{
          background: !ready && !active
            ? `conic-gradient(#3a3a44 ${100 - cdPct}%, #d6a63a ${100 - cdPct}% )`
            : 'conic-gradient(#ffd23a, #ef4444, #ffd23a)',
          boxShadow: '0 5px 0 #000, 0 8px 14px #000a',
        }}
      >
        <div
          className="w-full h-full rounded-full grid place-items-center border-2 border-[#3a2a0a]"
          style={{ background: ready || active ? 'radial-gradient(circle at 35% 30%, #ffe08a 0%, #d97706 45%, #7c1d09 100%)' : 'radial-gradient(circle at 35% 30%, #4b4b57, #17171d)', boxShadow: 'inset 0 4px 8px #fff4, inset 0 -6px 10px #0009' }}
        >
          <div className="flex flex-col items-center leading-none">
            <Swords size={26} className={ready || active ? 'text-white' : 'text-slate-500'} style={{ filter: 'drop-shadow(0 2px 2px #000)' }} />
            <span className="num font-display text-[11px] font-black mt-0.5 text-white" style={{ textShadow: '0 1px 3px #000' }}>
              {active ? `${(s.chargeLeft / 1000).toFixed(0)}s` : ready ? 'SZARŻA' : `${Math.ceil(s.skillCooldown / 1000)}s`}
            </span>
          </div>
        </div>
      </div>
      {active && <span className="sr-only">{SKILL_DURATION_MS}</span>}
    </button>
  );
}
