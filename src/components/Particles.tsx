import { useMemo } from 'react';
import type { BiomeId } from '../game/types';

interface P { left: number; size: number; delay: number; dur: number; drift: number; top: number }

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

const CONFIG: Record<BiomeId, { count: number; cls: string; color: string; sizeR: [number, number]; durR: [number, number] }> = {
  volcano: { count: 22, cls: 'fx-rise', color: 'radial-gradient(circle,#fff3b0 0%,#fb923c 45%,transparent 70%)', sizeR: [3, 7], durR: [2.5, 5] },
  ruins: { count: 7, cls: 'fx-fog', color: 'radial-gradient(ellipse,rgba(190,170,255,.32) 0%,transparent 70%)', sizeR: [110, 190], durR: [9, 16] },
  forest: { count: 16, cls: 'fx-firefly', color: 'radial-gradient(circle,#f7ffb0 0%,#a3e635 40%,transparent 70%)', sizeR: [4, 8], durR: [4, 8] },
};

/** Cząsteczki zależne od biomu: iskry/popiół, mgła, świetliki. */
export function Particles({ biome, layer = 'far' }: { biome: BiomeId; layer?: 'far' | 'near' }) {
  const base = CONFIG[biome];
  const near = layer === 'near';
  // dwie głębie: bliższe cząsteczki większe i szybsze, dalsze mniejsze i wolniejsze
  const c = useMemo(() => ({
    ...base,
    count: near ? Math.ceil(base.count / 3) : base.count,
    sizeR: base.sizeR.map((v) => v * (near ? 1.7 : 0.65)) as [number, number],
    durR: base.durR.map((v) => v * (near ? 0.7 : 1.5)) as [number, number],
  }), [base, near]);
  const items = useMemo<P[]>(
    () => Array.from({ length: c.count }, () => ({
      left: rnd(0, 100), top: rnd(20, 95), size: rnd(...c.sizeR),
      delay: rnd(-8, 0), dur: rnd(...c.durR), drift: rnd(-40, 40),
    })),
    [c],
  );
  return (
    <div className={`absolute inset-0 pointer-events-none overflow-hidden ${near ? 'cam-near' : 'cam-far'}`} style={{ opacity: near ? 1 : 0.7 }} aria-hidden>
      {items.map((p, i) => (
        <span
          key={`${biome}-${i}`}
          className={`absolute rounded-full ${c.cls}`}
          style={{
            left: `${p.left}%`, top: `${p.top}%`,
            width: p.size, height: c.cls === 'fx-fog' ? p.size * 0.5 : p.size,
            background: c.color,
            animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`,
            ['--dx' as string]: `${p.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

const MIST: Record<BiomeId, { low: string; high: string }> = {
  forest: { low: 'rgba(16,185,129,.5)', high: 'rgba(6,78,59,.45)' },
  ruins: { low: 'rgba(139,92,246,.5)', high: 'rgba(76,29,149,.45)' },
  volcano: { low: 'rgba(255,90,20,.55)', high: 'rgba(60,50,50,.55)' },
};

/** Mgła / dym przy dolnej i górnej krawędzi sceny w kolorze biomu. */
export function Mist({ biome }: { biome: BiomeId }) {
  const m = MIST[biome];
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
      <div className="absolute inset-x-0 bottom-0 h-[38%] mist-drift" style={{ background: `radial-gradient(ellipse 90% 100% at 50% 100%, ${m.low} 0%, transparent 70%)`, filter: 'blur(10px)' }} />
      <div className="absolute inset-x-0 top-0 h-[26%] mist-drift" style={{ animationDelay: '-5s', background: `radial-gradient(ellipse 90% 100% at 50% 0%, ${m.high} 0%, transparent 72%)`, filter: 'blur(10px)' }} />
    </div>
  );
}