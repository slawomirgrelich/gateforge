import { Coins, Map as MapIcon, Settings, Swords, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { RELICS } from '../game/roguelite';
import { fmtTime } from './Shop';
import { BIOMES } from '../game/data';
import type { GameState } from '../game/types';

export function ResourceBar({ s, onSettings }: { s: GameState; onSettings: () => void }) {
  const [relic, setRelic] = useState<string | null>(null);
  const biome = BIOMES[s.biome];
  const boost = Math.max(0, s.goldBoostUntil - Date.now());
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
          onClick={onSettings}
          aria-label="Ustawienia"
          className="grid place-items-center w-8 h-8 shrink-0 rounded-full border border-gold-600/70 bg-black/50 active:scale-90 transition-transform"
        >
          <Settings size={16} className="text-gold-300" />
        </button>
      </div>
      <div className="flex items-center gap-1.5 text-xs" style={{ color: biome.accent, textShadow: `0 0 8px ${biome.accent}88` }}>
        <MapIcon size={12} />
        <span className="font-display font-extrabold tracking-widest uppercase">{biome.name}</span>
        {boost > 0 && <span className="ml-auto num rounded-full border border-yellow-400 bg-black/60 px-2 text-yellow-300" style={{ textShadow: '0 0 8px #f59e0b' }}>💰 x2 {fmtTime(boost)}</span>}
      </div>
      {s.relics.length > 0 && (
        <div className="flex flex-col gap-1">
          <div className="flex gap-1.5">
            {s.relics.map((id) => (
              <button key={id} onClick={() => setRelic(relic === id ? null : id)} aria-label={RELICS[id].name} className={`grid h-8 w-8 place-items-center rounded-full border-2 bg-black/70 text-base active:scale-90 ${relic === id ? 'border-purple-300 shadow-[0_0_10px_#c084fc]' : 'border-purple-500/70'}`}>{RELICS[id].icon}</button>
            ))}
          </div>
          {relic && RELICS[relic as keyof typeof RELICS] && (
            <div className="max-w-[230px] rounded-lg border border-purple-400 bg-black/85 px-2 py-1 text-[11px] leading-tight">
              <b className="font-display text-purple-200">{RELICS[relic as keyof typeof RELICS].name}</b>
              <div className="text-green-300">{RELICS[relic as keyof typeof RELICS].pros}</div>
              {RELICS[relic as keyof typeof RELICS].cons && <div className="text-red-300">{RELICS[relic as keyof typeof RELICS].cons}</div>}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
