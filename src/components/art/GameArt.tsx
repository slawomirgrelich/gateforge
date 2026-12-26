import { asset } from '../../utils/asset';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';

type Status = 'loading' | 'ok' | 'missing';
const cache = new Map<string, Status>();
const waiting = new Map<string, Set<(s: Status) => void>>();

/** Sprawdza (raz na plik), czy użytkownik wrzucił grafikę do public/assets/. */
export function useAsset(file: string): Status {
  const [, force] = useState(0);
  useEffect(() => {
    const setStatus = () => force((n) => n + 1);
    const known = cache.get(file);
    if (known && known !== 'loading') return;
    let subs = waiting.get(file);
    if (!subs) {
      subs = new Set();
      waiting.set(file, subs);
      const img = new Image();
      const done = (s: Status) => {
        cache.set(file, s);
        waiting.get(file)?.forEach((cb) => cb(s));
        waiting.delete(file);
      };
      img.onload = () => done('ok');
      img.onerror = () => done('missing');
      img.src = asset(`assets/${file}`);
    }
    subs.add(setStatus);
    return () => { subs!.delete(setStatus); };
  }, [file]);
  return cache.get(file) ?? 'loading';
}

/** Wyświetla /assets/<file>, a dopóki pliku nie ma – grafikę SVG zastępczą. */
export function Asset({ file, fallback, className, style }: {
  file: string; fallback: ReactNode; className?: string; style?: CSSProperties;
}) {
  const status = useAsset(file);
  if (status === 'ok') {
    return <img src={asset(`assets/${file}`)} alt="" draggable={false} className={className} style={{ objectFit: 'contain', ...style }} />;
  }
  return <div className={className} style={style}>{fallback}</div>;
}

const svgProps = { xmlns: 'http://www.w3.org/2000/svg', className: 'w-full h-full overflow-visible' } as const;

export function KnightArt() {
  return (
    <svg {...svgProps} viewBox="0 0 64 80">
      <defs>
        <linearGradient id="k-steel" x1="0" x2="1"><stop offset="0" stopColor="#6b7280" /><stop offset=".5" stopColor="#e5e7eb" /><stop offset="1" stopColor="#4b5563" /></linearGradient>
        <linearGradient id="k-shield" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4d98a" /><stop offset="1" stopColor="#8f6d1c" /></linearGradient>
      </defs>
      <ellipse cx="32" cy="76" rx="20" ry="4" fill="#000" opacity=".45" />
      <path d="M20 44h24l4 28H16z" fill="#7f1d1d" />
      <path d="M18 40h28l-3 30H21z" fill="url(#k-steel)" stroke="#1f2937" strokeWidth="1.5" />
      <rect x="29" y="40" width="6" height="30" fill="#c99a2e" opacity=".85" />
      <path d="M22 18a10 12 0 0 1 20 0v14H22z" fill="url(#k-steel)" stroke="#1f2937" strokeWidth="1.5" />
      <rect x="24" y="22" width="16" height="4" rx="1" fill="#0b0b0f" />
      <path d="M32 4c8-2 14 4 12 14-4-4-8-6-12-6z" fill="#dc2626" />
      <path d="M4 38h16v18a8 8 0 0 1-8 8 8 8 0 0 1-8-8z" fill="url(#k-shield)" stroke="#3b2a0a" strokeWidth="1.5" />
      <path d="M12 42v18M7 50h10" stroke="#7f1d1d" strokeWidth="2.5" />
    </svg>
  );
}

export function SwordArt({ glow = '#f4d98a' }: { glow?: string }) {
  return (
    <svg {...svgProps} viewBox="0 0 64 140" style={{ filter: `drop-shadow(0 0 8px ${glow})` }}>
      <defs>
        <linearGradient id="s-blade" x1="0" x2="1"><stop offset="0" stopColor="#9ca3af" /><stop offset=".48" stopColor="#f9fafb" /><stop offset=".52" stopColor="#d1d5db" /><stop offset="1" stopColor="#4b5563" /></linearGradient>
        <linearGradient id="s-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f4d98a" /><stop offset="1" stopColor="#8f6d1c" /></linearGradient>
      </defs>
      <path d="M32 2l9 12v74H23V14z" fill="url(#s-blade)" stroke="#1f2937" strokeWidth="1.5" />
      <path d="M32 8v78" stroke="#6b7280" strokeWidth="1" />
      <path d="M8 88c6-6 14-6 24-2 10-4 18-4 24 2l-4 8H12z" fill="url(#s-gold)" stroke="#3b2a0a" strokeWidth="1.5" />
      <rect x="27" y="96" width="10" height="26" rx="3" fill="#3f1d0b" stroke="#1c0a03" />
      <path d="M27 102h10M27 108h10M27 114h10" stroke="#c99a2e" strokeWidth="1.2" />
      <circle cx="32" cy="128" r="7" fill="url(#s-gold)" stroke="#3b2a0a" strokeWidth="1.5" />
      <circle cx="32" cy="128" r="3" fill="#dc2626" />
    </svg>
  );
}

export function DragonArt() {
  return (
    <svg {...svgProps} viewBox="0 0 160 140">
      <defs>
        <linearGradient id="d-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ef4444" /><stop offset="1" stopColor="#7f1d1d" /></linearGradient>
        <radialGradient id="d-fire" cx=".5" cy=".5"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f97316" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="80" cy="132" rx="50" ry="6" fill="#000" opacity=".5" />
      <path d="M80 60L8 20l16 40-16 30 52-10z" fill="#450a0a" stroke="#1c0505" strokeWidth="2" />
      <path d="M80 60l72-40-16 40 16 30-52-10z" fill="#450a0a" stroke="#1c0505" strokeWidth="2" />
      <path d="M50 80c0-30 60-30 60 0l-6 46H56z" fill="url(#d-body)" stroke="#1c0505" strokeWidth="2" />
      <path d="M62 90h36M62 102h36M62 114h36" stroke="#fbbf24" strokeOpacity=".5" strokeWidth="3" />
      <path d="M52 48l-8-22 16 10M108 48l8-22-16 10" fill="#fde68a" stroke="#451a03" strokeWidth="1.5" />
      <path d="M56 52c0-18 48-18 48 0 0 14-8 22-24 22S56 66 56 52z" fill="url(#d-body)" stroke="#1c0505" strokeWidth="2" />
      <path d="M62 50l12 4-12 4zM98 50L86 54l12 4z" fill="#fde047" stroke="#000" strokeWidth="1" />
      <path d="M70 68l4 6 6-5 6 5 4-6" fill="#fff" stroke="#000" strokeWidth="1" />
      <circle cx="80" cy="84" r="16" fill="url(#d-fire)" />
    </svg>
  );
}

export function LichArt() {
  return (
    <svg {...svgProps} viewBox="0 0 120 140">
      <defs>
        <linearGradient id="l-robe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6d28d9" /><stop offset="1" stopColor="#1e1b4b" /></linearGradient>
        <radialGradient id="l-orb" cx=".5" cy=".5"><stop offset="0" stopColor="#e9d5ff" /><stop offset="1" stopColor="#7c3aed" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="132" rx="40" ry="5" fill="#000" opacity=".5" />
      <path d="M60 40L20 132h80z" fill="url(#l-robe)" stroke="#0f0a24" strokeWidth="2" />
      <path d="M40 40c0-26 40-26 40 0z" fill="#1e1b4b" stroke="#0f0a24" strokeWidth="2" />
      <ellipse cx="60" cy="44" rx="14" ry="16" fill="#e5e7eb" stroke="#374151" strokeWidth="1.5" />
      <circle cx="54" cy="42" r="3.5" fill="#a855f7" /><circle cx="66" cy="42" r="3.5" fill="#a855f7" />
      <path d="M56 54h8M58 52v5M62 52v5" stroke="#374151" strokeWidth="1.5" />
      <path d="M26 20l8 10-4 8M94 20l-8 10 4 8" stroke="#f4d98a" strokeWidth="3" fill="none" />
      <rect x="98" y="30" width="4" height="100" fill="#78350f" />
      <circle cx="100" cy="26" r="11" fill="url(#l-orb)" stroke="#3b0764" strokeWidth="1.5" />
    </svg>
  );
}

export function EntArt() {
  return (
    <svg {...svgProps} viewBox="0 0 140 150">
      <defs>
        <linearGradient id="e-bark" x1="0" x2="1"><stop offset="0" stopColor="#3f2a14" /><stop offset=".5" stopColor="#78502a" /><stop offset="1" stopColor="#2a1a0b" /></linearGradient>
        <radialGradient id="e-leaf" cx=".5" cy=".4"><stop offset="0" stopColor="#4ade80" /><stop offset="1" stopColor="#14532d" /></radialGradient>
      </defs>
      <ellipse cx="70" cy="144" rx="46" ry="5" fill="#000" opacity=".5" />
      <circle cx="40" cy="36" r="30" fill="url(#e-leaf)" /><circle cx="100" cy="36" r="30" fill="url(#e-leaf)" />
      <circle cx="70" cy="24" r="34" fill="url(#e-leaf)" />
      <path d="M44 56h52l8 88H36z" fill="url(#e-bark)" stroke="#1a0f05" strokeWidth="2" />
      <path d="M44 80L8 100l6 10 34-12zM96 80l36 20-6 10-34-12z" fill="url(#e-bark)" stroke="#1a0f05" strokeWidth="2" />
      <path d="M54 72l12 5-12 5zM86 72L74 77l12 5z" fill="#fde047" stroke="#000" />
      <path d="M58 98q12 10 24 0" stroke="#1a0f05" strokeWidth="3" fill="none" />
    </svg>
  );
}

export function WolfArt() {
  return (
    <svg {...svgProps} viewBox="0 0 100 90">
      <defs><linearGradient id="w-fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6b7280" /><stop offset="1" stopColor="#1f2937" /></linearGradient></defs>
      <ellipse cx="50" cy="84" rx="32" ry="4" fill="#000" opacity=".5" />
      <path d="M16 70l8-30 20-14 4-16 10 12 14-2 12 20 8 30z" fill="url(#w-fur)" stroke="#0b0f14" strokeWidth="2" />
      <path d="M30 40l14 6 14-6" stroke="#0b0f14" strokeWidth="2" fill="none" />
      <path d="M36 52l10 4-10 4zM64 52l-10 4 10 4z" fill="#facc15" stroke="#000" />
      <path d="M44 68l6 8 6-8" fill="#fff" stroke="#000" strokeWidth="1.2" />
    </svg>
  );
}

export function SkeletonArt() {
  return (
    <svg {...svgProps} viewBox="0 0 80 100">
      <ellipse cx="40" cy="94" rx="24" ry="4" fill="#000" opacity=".5" />
      <ellipse cx="40" cy="24" rx="16" ry="18" fill="#e5e7eb" stroke="#374151" strokeWidth="2" />
      <circle cx="33" cy="22" r="5" fill="#111827" /><circle cx="47" cy="22" r="5" fill="#111827" />
      <circle cx="33" cy="22" r="1.8" fill="#a78bfa" /><circle cx="47" cy="22" r="1.8" fill="#a78bfa" />
      <path d="M34 36h12v6H34z" fill="#d1d5db" stroke="#374151" />
      <path d="M28 48h24M30 56h20M32 64h16M40 44v30" stroke="#e5e7eb" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 74l-8 18M50 74l8 18M28 48l-14 20M52 48l14 20" stroke="#d1d5db" strokeWidth="4" strokeLinecap="round" />
      <path d="M66 68l10-30" stroke="#9ca3af" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function ImpArt() {
  return (
    <svg {...svgProps} viewBox="0 0 100 100">
      <defs><linearGradient id="i-skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fb923c" /><stop offset="1" stopColor="#991b1b" /></linearGradient></defs>
      <ellipse cx="50" cy="94" rx="26" ry="4" fill="#000" opacity=".5" />
      <path d="M50 52L6 26l10 34zM50 52l44-26-10 34z" fill="#7f1d1d" stroke="#2a0a05" strokeWidth="2" />
      <path d="M32 90l4-40h28l4 40z" fill="url(#i-skin)" stroke="#2a0a05" strokeWidth="2" />
      <circle cx="50" cy="36" r="18" fill="url(#i-skin)" stroke="#2a0a05" strokeWidth="2" />
      <path d="M36 24l-8-16 16 10M64 24l8-16-16 10" fill="#fde68a" stroke="#2a0a05" strokeWidth="1.5" />
      <path d="M40 34l8 3-8 3zM60 34l-8 3 8 3z" fill="#fde047" stroke="#000" />
      <path d="M42 46q8 6 16 0" stroke="#2a0a05" strokeWidth="2.5" fill="none" />
      <path d="M80 70q10-10 0-24 14 12 2 26z" fill="#fbbf24" />
    </svg>
  );
}
