import { motion } from 'framer-motion';

export interface SlashFx { id: number; x: number; y: number; rot: number; crit: boolean; charge: boolean }

/** Ukośne cięcie miecza (łuk) + rozprysk iskier, rysowane bezpośrednio na ciele potwora. */
export function Slash({ fx }: { fx: SlashFx }) {
  const size = fx.charge ? 150 : fx.crit ? 125 : 100;
  const hot = fx.charge || fx.crit;
  const gid = `sl${fx.id}`;
  return (
    <div className="absolute pointer-events-none" style={{ left: fx.x, top: fx.y, width: 0, height: 0 }}>
      <motion.svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="absolute"
        style={{ left: -size / 2, top: -size / 2, rotate: fx.rot, filter: `drop-shadow(0 0 8px ${hot ? '#ff9a1a' : '#ffe08a'})` }}
        initial={{ opacity: 1, scale: 0.55 }}
        animate={{ opacity: [1, 1, 0], scale: 1.1 }}
        transition={{ duration: 0.28, ease: 'easeOut' }}
      >
        <defs>
          <linearGradient id={gid} x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity="0" />
            <stop offset="0.3" stopColor="#8fa6c4" />
            <stop offset="0.6" stopColor={hot ? '#ff9a1a' : '#dbe8ff'} />
            <stop offset="1" stopColor="#fff" />
          </linearGradient>
        </defs>
        <motion.path
          d="M8 82 Q 40 8 94 12 Q 52 36 8 82 Z"
          fill={`url(#${gid})`}
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.12 }}
        />
        <path d="M8 82 Q 40 8 94 12" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" opacity="0.9" />
        {fx.charge && <path d="M20 92 Q 52 28 98 34" fill="none" stroke="#ffb347" strokeWidth="2" strokeLinecap="round" opacity="0.8" />}
      </motion.svg>
      {Array.from({ length: fx.charge ? 10 : 7 }, (_, i) => {
        const a = (i / 7) * Math.PI * 2 + fx.id;
        const d = 28 + (i % 3) * 14;
        return (
          <motion.span
            key={i}
            className="absolute w-1.5 h-1.5 rounded-full"
            style={{ background: i % 3 === 0 ? '#b01515' : hot ? '#ffb347' : '#ffe08a', boxShadow: i % 3 === 0 ? '0 0 5px #800' : '0 0 6px #ffd23a' }}
            initial={{ x: 0, y: 0, opacity: 1 }}
            animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d, opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
          />
        );
      })}
    </div>
  );
}
