import { useEffect, useState } from 'react';
import { store } from '../game/useGame';
import { claimAd } from './ModalHost';
import { fmtTime } from './Shop';

/** Mały złoty przycisk w Kuźni, gdy skończą się Zwoje Ochrony. */
export function ScrollAdButton({ noAds }: { noAds: boolean }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => window.clearInterval(id);
  }, []);
  const left = store.adCooldownLeft('scroll');
  return (
    <button
      onClick={(e) => { e.preventDefault(); claimAd('scroll'); }}
      disabled={left > 0}
      className="btn-gold px-2.5 h-7 text-[11px] font-display font-extrabold active:translate-y-0.5"
    >
      {left > 0 ? <span className="num">{fmtTime(left)}</span> : noAds ? '+1 odbierz' : '+1 za reklamę'}
    </button>
  );
}
