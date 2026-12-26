import { useMemo } from 'react';
import type { BiomeId } from '../game/types';
import { Asset } from './art/GameArt';

const ROAD: Record<BiomeId, { ground: string; road: string; edge: string; band: string }> = {
  forest: { ground: '#0c2415', road: '#3a2d1c', edge: '#6b5a3a', band: 'rgba(0,0,0,.18)' },
  ruins: { ground: '#1a1330', road: '#3b3550', edge: '#7c6fb0', band: 'rgba(0,0,0,.22)' },
  volcano: { ground: '#2a0d05', road: '#3a1a10', edge: '#ff7a1a', band: 'rgba(0,0,0,.25)' },
};

/** Droga w perspektywie z przewijanym terenem. */
export function Road({ biome }: { biome: BiomeId }) {
  const c = ROAD[biome];
  return (
    <div className="absolute inset-x-0 bottom-0 h-[72%] overflow-hidden" style={{ perspective: 220, perspectiveOrigin: '50% 0%' }}>
      <div
        className="absolute left-[-60%] top-0 w-[220%] h-[260%] road-scroll"
        style={{
          transformOrigin: '50% 0%',
          transform: 'rotateX(64deg)',
          backgroundImage: `
            repeating-linear-gradient(180deg, ${c.band} 0 40px, transparent 40px 80px),
            linear-gradient(90deg, ${c.ground} 0 36%, ${c.edge} 36% 37%, ${c.road} 37% 63%, ${c.edge} 63% 64%, ${c.ground} 64% 100%)`,
          backgroundSize: '100% 80px, 100% 100%',
        }}
      >
        <div className="absolute inset-y-0 left-1/2 w-[1.2%] -translate-x-1/2 road-dash" />
      </div>
      <div className="absolute inset-x-0 top-0 h-1/3" style={{ background: `linear-gradient(180deg, ${c.ground}, transparent)` }} />
    </div>
  );
}

function Tree() {
  return (
    <svg viewBox="0 0 60 100" className="w-full h-full">
      <rect x="26" y="66" width="8" height="34" fill="#2a1a0b" />
      <path d="M30 4L8 40h10L4 62h20L10 80h40L36 62h20L42 40h10z" fill="#0f3d22" stroke="#06200f" strokeWidth="2" />
    </svg>
  );
}
function Pillar() {
  return (
    <svg viewBox="0 0 60 100" className="w-full h-full">
      <path d="M12 100V30l6-8 6 10 8-14 8 12 6-6v76z" fill="#4b4566" stroke="#1d1830" strokeWidth="2" />
      <path d="M22 32v68M32 24v76M42 30v70" stroke="#2f2a47" strokeWidth="2" />
    </svg>
  );
}
function Spire() {
  return (
    <svg viewBox="0 0 60 100" className="w-full h-full">
      <path d="M6 100L26 8l8 34 8-22 14 80z" fill="#2b0f08" stroke="#120502" strokeWidth="2" />
      <path d="M26 14l6 40M40 28l-4 40M20 60l10 40" stroke="#ff6a1a" strokeWidth="2.5" />
    </svg>
  );
}
const PROP = { forest: Tree, ruins: Pillar, volcano: Spire } as const;

/** Elementy otoczenia mijane po bokach drogi. */
export function Scenery({ biome }: { biome: BiomeId }) {
  const Prop = PROP[biome];
  const items = useMemo(
    () => Array.from({ length: 10 }, (_, i) => ({ side: i % 2 ? 1 : -1, delay: -(i * 0.7), off: Math.random() * 40 })),
    [],
  );
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden>
      {items.map((it, i) => (
        <div
          key={`${biome}-${i}`}
          className="absolute left-1/2 w-14 h-24 scenery"
          style={{
            animationDelay: `${it.delay}s`,
            ['--sx' as string]: `${it.side * (70 + it.off)}vw`,
          }}
        >
          <Prop />
        </div>
      ))}
    </div>
  );
}

const MOUNTAIN: Record<BiomeId, { far: string; near: string; glow: string }> = {
  forest: { far: '#0b2616', near: '#06150c', glow: 'rgba(163,230,53,.25)' },
  ruins: { far: '#241c45', near: '#150f2b', glow: 'rgba(167,139,250,.35)' },
  volcano: { far: '#4a1507', near: '#240a03', glow: 'rgba(251,146,60,.55)' },
};

/** Niebo i horyzont: bg-<biom>.png albo wielowarstwowy SVG. */
export function Backdrop({ biome, sky }: { biome: BiomeId; sky: string }) {
  const m = MOUNTAIN[biome];
  const fallback = (
    <svg viewBox="0 0 400 200" preserveAspectRatio="none" className="w-full h-full">
      <defs>
        <radialGradient id={`bg-glow-${biome}`} cx=".5" cy=".9" r=".6"><stop offset="0" stopColor={m.glow} /><stop offset="1" stopColor="transparent" /></radialGradient>
        <radialGradient id={`bg-orb-${biome}`}><stop offset="0" stopColor="#fff7d6" /><stop offset="1" stopColor={m.glow} /></radialGradient>
      </defs>
      <rect width="400" height="200" fill={`url(#bg-glow-${biome})`} />
      <circle cx="300" cy="50" r={biome === 'volcano' ? 34 : 22} fill={`url(#bg-orb-${biome})`} opacity=".85" />
      <path d="M0 150L50 90l40 40 50-70 60 80 50-50 60 60 40-40 50 70v30H0z" fill={m.far} />
      <path d="M0 175l60-60 50 50 60-45 70 55 60-40 100 60v25H0z" fill={m.near} />
      {biome === 'volcano' && <path d="M150 140l20-40h60l20 40z" fill="#2b0f08" stroke="#ff6a1a" strokeWidth="1" />}
    </svg>
  );
  return (
    <div className="absolute inset-x-0 top-0 h-[48%]" style={{ background: sky }}>
      <Asset file={`bg-${biome}.png`} fallback={fallback} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
