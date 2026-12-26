import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { AD_DURATION_MS, registerAdUi, showRewardedAd, type AdId } from '../utils/ads';
import { registerCheckoutUi, type Product } from '../utils/payments';
import { playCoin } from '../utils/soundManager';
import { store, vibrate } from '../game/useGame';

let adBusy = false;

/** Odbiera nagrodę reklamową: z No-Ads od razu, inaczej po (placeholderowej) reklamie. */
export async function claimAd(id: AdId): Promise<boolean> {
  if (adBusy || store.adCooldownLeft(id) > 0) return false;
  adBusy = true;
  try {
    if (!store.s.owned.includes('noads') && !(await showRewardedAd())) return false;
    const ok = store.grantAd(id);
    if (ok) { vibrate(30); playCoin(); }
    return ok;
  } finally {
    adBusy = false;
  }
}

/** Modale: reklama (3 s) i potwierdzenie zakupu testowego. Montowane raz w App. */
export function ModalHost() {
  const [ad, setAd] = useState(false);
  const [progress, setProgress] = useState(0);
  const adResolve = useRef<((v: boolean) => void) | null>(null);
  const [checkout, setCheckout] = useState<Product | null>(null);
  const coResolve = useRef<((v: boolean) => void) | null>(null);

  useEffect(() => {
    registerAdUi(() => new Promise<boolean>((res) => { adResolve.current = res; setProgress(0); setAd(true); }));
    registerCheckoutUi((p) => new Promise<boolean>((res) => { coResolve.current = res; setCheckout(p); }));
    return () => { registerAdUi(null); registerCheckoutUi(null); };
  }, []);

  useEffect(() => {
    if (!ad) return;
    const start = performance.now();
    const id = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - start) / AD_DURATION_MS);
      setProgress(p);
      if (p >= 1) {
        window.clearInterval(id);
        setAd(false);
        adResolve.current?.(true);
      }
    }, 50);
    return () => window.clearInterval(id);
  }, [ad]);

  const closeCheckout = (ok: boolean) => {
    setCheckout(null);
    coResolve.current?.(ok);
  };

  return (
    <AnimatePresence>
      {ad && (
        <motion.div key="ad" className="absolute inset-0 z-[60] bg-black/85 backdrop-blur-sm grid place-items-center px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="panel-obsidian rounded-xl p-5 w-full text-center">
            <p className="font-display text-lg font-extrabold text-gold-300">Oglądanie reklamy…</p>
            <p className="text-xs text-slate-400 mt-1">Placeholder pod prawdziwe SDK reklamowe</p>
            <div className="mt-4 h-3 rounded-full bg-black border border-gold-600 overflow-hidden">
              <div className="h-full bg-gradient-to-r from-gold-600 to-gold-300" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="num text-sm text-slate-300 mt-2">{Math.ceil((1 - progress) * (AD_DURATION_MS / 1000))}s</p>
          </div>
        </motion.div>
      )}
      {checkout && (
        <motion.div key="co" className="absolute inset-0 z-[60] bg-black/85 backdrop-blur-sm grid place-items-center px-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="panel-obsidian rounded-xl p-5 w-full text-center">
            <p className="mx-auto inline-block rounded bg-red-900/80 border border-red-500 px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-red-200">TRYB TESTOWY — ZAKUP SYMULOWANY</p>
            <p className="font-display text-lg font-extrabold text-gold-300 mt-3">{checkout.name}</p>
            <ul className="text-sm text-slate-300 mt-2">{checkout.lines.map((l) => <li key={l}>{l}</li>)}</ul>
            <p className="num text-2xl text-gold-300 mt-3">{checkout.price}</p>
            <p className="text-[11px] text-slate-500 mt-1">Żadna płatność nie zostanie pobrana.</p>
            <div className="flex gap-3 mt-4">
              <button className="btn-steel flex-1 h-11 font-display font-bold active:translate-y-0.5" onClick={() => closeCheckout(false)}>Anuluj</button>
              <button className="btn-gold flex-1 h-11 font-display font-extrabold active:translate-y-0.5" onClick={() => closeCheckout(true)}>Kup (test)</button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
