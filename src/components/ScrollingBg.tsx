import { asset } from '../utils/asset';
import { useAsset } from './art/GameArt';

export const BG_FILES = { forest: 'bg-forest.jpg', ruins: 'bg-ruins.jpg', volcano: 'bg-volcano.jpg' } as const;

/**
 * Pionowo przewijane tło z pliku /assets. Obrazy są układane naprzemiennie
 * (normalnie / odbicie lustrzane), więc pętla nie ma widocznego szwu.
 * Zwraca null, gdy pliku nie ma – wtedy scena używa SVG-owego fallbacku.
 */
export function ScrollingBg({ file }: { file: string }) {
  const status = useAsset(file);
  if (status !== 'ok') return null;
  const url = asset(`assets/${file}`);
  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <div className="absolute inset-x-0 top-0 bg-scroll-track" style={{ willChange: 'transform' }}>
        {[false, true, false, true].map((flip, i) => (
          <img
            key={i}
            src={url}
            alt=""
            draggable={false}
            className="block w-full h-auto -mb-px"
            style={flip ? { transform: 'scaleY(-1)' } : undefined}
          />
        ))}
      </div>
      <div className="absolute inset-x-0 top-0 fog-track opacity-40 pointer-events-none" style={{ height: '300%', background: 'repeating-linear-gradient(180deg, rgba(190,200,210,0) 0, rgba(190,200,210,.35) 16.66%, rgba(190,200,210,0) 33.33%)', filter: 'blur(14px)' }} />
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(0,0,0,.55) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 70%, rgba(0,0,0,.45) 100%)' }} />
    </div>
  );
}

export const useHasBg = (file: string) => useAsset(file) === 'ok';
