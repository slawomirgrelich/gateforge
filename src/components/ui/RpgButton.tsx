import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useSettings } from '../../utils/settings';

type Variant = 'gold' | 'crimson' | 'obsidian';

const VARIANT: Record<Variant, string> = {
  gold:
    'text-[#2a1800] border-[#5a3d08] bg-[linear-gradient(180deg,#fbe9a6_0%,#e6bd54_45%,#b07d1a_55%,#d9a73c_100%)] [text-shadow:0_1px_0_rgba(255,240,180,.7)]',
  crimson:
    'text-red-50 border-[#3d0707] bg-[linear-gradient(180deg,#f2625c_0%,#c21d1d_45%,#7d0b0b_55%,#a51515_100%)] [text-shadow:0_1px_1px_rgba(0,0,0,.8)]',
  obsidian:
    'text-slate-200 border-[#07080b] bg-[linear-gradient(180deg,#464b59_0%,#2a2e39_45%,#171a22_55%,#22262f_100%)] [text-shadow:0_1px_1px_rgba(0,0,0,.9)]',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

/** Ciężki, metalowy przycisk RPG: gruba dolna krawędź, sheen co 4 s, flash przy kliknięciu. */
export function RpgButton({ variant = 'gold', className = '', children, disabled, onClick, ...rest }: Props) {
  const [flash, setFlash] = useState(0);
  const { fx } = useSettings();
  const sheen = variant !== 'obsidian' && !disabled;
  return (
    <button
      {...rest}
      disabled={disabled}
      onClick={(e) => {
        if (fx) setFlash((n) => n + 1);
        onClick?.(e);
      }}
      className={`rpg-btn relative overflow-hidden rounded-xl border-2 border-b-4 ring-1 ring-inset ring-white/20 select-none
        shadow-[inset_0_1px_0_rgba(255,255,255,.45),0_6px_10px_rgba(0,0,0,.55)] transition-[transform,border-width] duration-75
        active:translate-y-[2px] active:border-b-2 active:scale-[0.98]
        disabled:saturate-0 disabled:brightness-[.55] disabled:text-slate-500 disabled:[text-shadow:none] disabled:active:translate-y-0 disabled:active:border-b-4 disabled:active:scale-100
        flex items-center justify-center gap-1.5 font-display font-extrabold ${VARIANT[variant]} ${className}`}
    >
      {sheen && <span aria-hidden className="rpg-sheen pointer-events-none absolute inset-y-0 w-1/3" />}
      {flash > 0 && <span key={flash} aria-hidden className="rpg-flash pointer-events-none absolute inset-0 bg-white" />}
      <span className="relative z-[1] flex items-center justify-center gap-1.5">{children}</span>
    </button>
  );
}
