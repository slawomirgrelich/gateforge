import { Gift, Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AD_REWARDS } from '../utils/ads';
import { PRODUCTS, purchaseProduct } from '../utils/payments';
import type { GameState } from '../game/types';
import { store, vibrate } from '../game/useGame';
import { playForgeSuccess } from '../utils/soundManager';
import { claimAd } from './ModalHost';

export const fmtTime = (ms: number) => {
  const t = Math.ceil(ms / 1000);
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};

export function Shop({ s }: { s: GameState }) {
  const [, tick] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const noAds = s.owned.includes('noads');

  const buy = async (id: (typeof PRODUCTS)[number]['id']) => {
    const r = await purchaseProduct(id);
    if (r.ok && store.applyPurchase(id)) {
      vibrate([30, 30, 60]);
      playForgeSuccess();
      setMsg('Zakup testowy zrealizowany!');
      window.setTimeout(() => setMsg(null), 2500);
    }
  };

  return (
    <div className="relative h-full overflow-hidden bg-[#0b0a10]">
      <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 15%, #4a3410 0%, #14100a 55%, #060508 100%)' }} />
      <div
        className="relative h-full overflow-y-auto px-4 flex flex-col gap-3 [&>*]:shrink-0"
        style={{ paddingTop: 'calc(env(safe-area-inset-top) + 16px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 84px)' }}
      >
        <h1 className="text-center font-display text-3xl font-black tracking-[0.25em] text-gold-300" style={{ textShadow: '0 2px 0 #000, 0 0 16px #f59e0b' }}>SKLEP</h1>
        {msg && <p className="text-center text-emerald-300 font-bold text-sm">{msg}</p>}

        <h2 className="font-display text-sm font-extrabold tracking-widest text-gold-300">✦ DARMOWE NAGRODY (REKLAMY)</h2>
        {noAds && <p className="text-[11px] text-emerald-300 -mt-2">No-Ads: nagrody odbierasz od razu, bez reklam.</p>}
        {AD_REWARDS.map((a) => {
          const left = store.adCooldownLeft(a.id);
          return (
            <div key={a.id} className="panel-obsidian rounded-xl p-3 flex items-center gap-3">
              <Gift className="text-gold-400 shrink-0" size={26} />
              <div className="flex-1 min-w-0">
                <div className="font-display font-extrabold text-gold-300 text-sm leading-tight">{a.name}</div>
                <div className="text-xs text-slate-400">{a.desc}</div>
              </div>
              <button
                disabled={left > 0}
                onClick={() => claimAd(a.id)}
                className="btn-gold shrink-0 w-24 h-11 font-display font-extrabold text-xs active:translate-y-0.5"
              >
                {left > 0 ? <span className="num">{fmtTime(left)}</span> : noAds ? 'ODBIERZ' : '▶ OBEJRZYJ'}
              </button>
            </div>
          );
        })}

        <h2 className="font-display text-sm font-extrabold tracking-widest text-gold-300 mt-1">✦ PAKIETY PREMIUM</h2>
        <p className="text-[11px] text-red-300 -mt-2">Tryb testowy — zakupy są symulowane, nie pobieramy płatności.</p>
        {PRODUCTS.map((p) => {
          const owned = p.oneTime && s.owned.includes(p.id);
          return (
            <div key={p.id} className="panel-obsidian rounded-xl p-3 relative">
              {p.badge && (
                <span className="absolute -top-2 right-3 rounded px-2 py-0.5 text-[10px] font-black tracking-wider text-black bg-gradient-to-b from-gold-300 to-gold-600 border border-black/60 shadow">
                  {p.badge}
                </span>
              )}
              <div className="font-display font-extrabold text-gold-300 leading-tight" style={{ textShadow: '0 1px 2px #000' }}>{p.name}</div>
              <ul className="text-xs text-slate-300 mt-1 mb-2 space-y-0.5">
                {p.lines.map((l) => <li key={l}>• {l}</li>)}
              </ul>
              <button
                disabled={owned}
                onClick={() => buy(p.id)}
                className="btn-gold w-full h-11 font-display font-extrabold tracking-wider active:translate-y-0.5 flex items-center justify-center gap-2"
              >
                {owned ? (<><Check size={16} /> POSIADANE</>) : <span className="num">{p.price}{p.oneTime ? '' : ''}</span>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
