import { Coins, Map as MapIcon, Swords, TrendingUp, Volume2, VolumeX } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { isMuted, setMuted, subscribeMute } from '../utils/soundManager';
import { fmtTime } from './Shop';
import { BIOMES } from '../game/data';
import type { GameState } from '../game/types';

export function ResourceBar({ s }: { s: GameState }) {
  const biome = BIOMES[s.biome];
  const boost = Math.max(0, s.goldBoostUntil - Date.now());
  const muted = useSyncExternalStore(subscribeMute, isMuted);
  const items = [
    { icon: <Coins size={16} className="text-gold-400" />, value: Math.floor(s.gold).toLocaleString('pl-PL'), label: 'Złoto' },
    { icon: <Swords size={16} className="text-slate-300" />, value: s.knights, label: 'Rycerze' },
    { icon: <TrendingUp size={16} className="text-red-400" />, value: `${s.wave}`, label: 'Fala' },
  ];
  return (
    <header className="absolute inset-x-0 top-0 z-20 hud-fade-top px-3 pb-6 flex flex-col gap-1" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)' }}>
      <div className="flex justify-between gap-2">
        {items.map((i) => (
          <div key={i.label} className="flex items-center gap-1.5 rounded-full border border-gold-600/70 bg-black/50 pl-1.5 pr-3 py-0.5 shadow-inner" title={i.label}>
            {i.icon}
            <span className="num text-base text-gold-300" style={{ textShadow: '0 1px 0 #000' }}>{i.value}</span>
          </div>
        ))}
        <button
          onClick={() => setMuted(!muted)}
          aria-label={muted ? 'Włącz dźwięk' : 'Wycisz'}
          className="grid place-items-center w-8 h-8 shrink-0 rounded-full border border-gold-600/70 bg-black/50 active:scale-90 transition-transform"
        >
          {muted ? <VolumeX size={16} className="text-slate-400" /> : <Volume2 size={16} className="text-gold-300" />}
        </button>
      </div>
      <div className="flex items-center gap-1.5 text-xs" style={{ color: biome.accent, textShadow: `0 0 8px ${biome.accent}88` }}>
        <MapIcon size={12} />
        <span className="font-display font-extrabold tracking-widest uppercase">{biome.name}</span>
        {boost > 0 && <span className="ml-auto num rounded-full border border-yellow-400 bg-black/60 px-2 text-yellow-300" style={{ textShadow: '0 0 8px #f59e0b' }}>💰 x2 {fmtTime(boost)}</span>}
      </div>
    </header>
  );
}
