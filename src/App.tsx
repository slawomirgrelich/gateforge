import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Castle, Hammer, Store, Map as MapIcon } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Forge } from './components/Forge';
import { Fortress } from './components/Fortress';
import { ModalHost } from './components/ModalHost';
import { Shop } from './components/Shop';
import { GateOverlay, SkillOrb } from './components/GatePanel';
import { ResourceBar } from './components/ResourceBar';
import { Scene } from './components/Scene';
import { useGame, useGameLoop } from './game/useGame';

type Tab = 'expedition' | 'forge' | 'fortress' | 'shop';

const TABS = [
  { id: 'expedition' as const, label: 'Wyprawa', Icon: MapIcon },
  { id: 'forge' as const, label: 'Kuźnia', Icon: Hammer },
  { id: 'fortress' as const, label: 'Twierdza', Icon: Castle },
  { id: 'shop' as const, label: 'Sklep', Icon: Store },
];

export default function App() {
  useGameLoop();
  const store = useGame();
  const s = store.s;
  const [tab, setTab] = useState<Tab>('expedition');
  const shake = useAnimationControls();
  const [notice, setNotice] = useState<string | null>(null);
  const lastRetreat = useRef(store.retreat.n);
  useEffect(() => {
    if (store.retreat.n === lastRetreat.current) return;
    lastRetreat.current = store.retreat.n;
    setTab('forge');
    setNotice(`Oddział poległ! Cofnięto do fali ${store.retreat.wave}. Ulepsz miecz w Kuźni.`);
    const t = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(t);
  }, [store.retreat.n, store.retreat.wave, store]);
  const doShake = (strong = false) => {
    const a = strong ? 2.2 : 1;
    shake.start({
      x: [0, -14 * a, 14 * a, -10 * a, 10 * a, -5 * a, 5 * a, 0],
      y: [0, 5 * a, -5 * a, 4 * a, -4 * a, 0],
      transition: { duration: strong ? 0.8 : 0.5 },
    });
  };

  return (
    <div className="relative mx-auto h-[100dvh] max-w-md overflow-hidden border-x border-graphite-700 bg-graphite-950">
      <motion.main
        className="absolute inset-0"
        animate={shake}
      >
        {tab === 'expedition' ? (
          <>
            <Scene s={s} floats={store.floatTexts} hits={store.hits} crit={store.lastCrit} gate={store.lastGate} source={store.lastSource} enemyHits={store.enemyHits} spawns={store.spawns} windup={store.windup} />
            <ResourceBar s={s} />
            <SkillOrb s={s} />
            <GateOverlay s={s} />
          </>
        ) : tab === 'forge' ? (
          <Forge s={s} onShake={doShake} />
        ) : tab === 'shop' ? (
          <Shop s={s} />
        ) : (
          <Fortress s={s} onPrestige={(g) => { setTab('expedition'); setNotice(`Powrót do Twierdzy! +${g} Dusz Bossów.`); setTimeout(() => setNotice(null), 4000); }} />
        )}
      </motion.main>
      <ModalHost />
      <AnimatePresence>
        {notice && (
          <motion.div
            key="notice"
            className="absolute top-3 inset-x-3 z-50 mx-auto max-w-md rounded-lg border-2 border-red-500 bg-black/90 px-3 py-2 text-center font-display text-sm font-extrabold text-red-300 shadow-[0_0_20px_#f00a]"
            initial={{ opacity: 0, y: -30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -30 }}
          >
            {notice}
          </motion.div>
        )}
      </AnimatePresence>
      <nav className="absolute inset-x-0 bottom-0 z-40 grid grid-cols-4 hud-fade-bottom pt-5 backdrop-blur-[2px]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 font-display text-sm active:translate-y-0.5 ${
              tab === id ? 'text-gold-300 border-t-2 border-gold-500 bg-black/40' : 'text-slate-400 border-t-2 border-transparent'
            }`}
          >
            <Icon size={20} />
            {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
