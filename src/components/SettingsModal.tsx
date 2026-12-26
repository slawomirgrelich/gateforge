import { AnimatePresence, motion } from 'framer-motion';
import { Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import { encodeSave, parseSave } from '../game/store';
import { store, vibrate } from '../game/useGame';
import { updateSettings, useSettings } from '../utils/settings';
import { playCoin, setMuted, setVolume } from '../utils/soundManager';
import { RpgButton } from './ui/RpgButton';

function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-3 rounded-lg border border-gold-700/50 bg-black/40 px-3 py-2 text-left active:scale-[0.99]"
    >
      <span>
        <span className="block font-display text-sm font-bold text-slate-100">{label}</span>
        {hint && <span className="block text-[11px] text-slate-400">{hint}</span>}
      </span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full border-2 transition-colors ${on ? 'border-gold-400 bg-gold-600' : 'border-slate-600 bg-slate-800'}`}>
        <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-slate-100 shadow transition-all ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-display text-xs font-extrabold tracking-[0.25em] text-gold-400">{title}</h3>
      {children}
    </section>
  );
}

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = useSettings();
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [code, setCode] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const close = () => { setConfirmReset(false); setMsg(null); onClose(); };

  // Eksport obejmuje wyłącznie zapis gry (nie ustawienia UI).
  const exportSave = async () => {
    store.save();
    const text = encodeSave(store.s);
    try {
      await navigator.clipboard.writeText(text);
      setMsg({ text: 'Skopiowano kod zapisu!', ok: true });
    } catch {
      setCode(text);
      setMsg({ text: 'Schowek niedostępny – kod wstawiono w pole poniżej.', ok: true });
    }
  };

  const importSave = () => {
    const next = parseSave(code);
    if (!next) { setMsg({ text: 'Nieprawidłowy kod zapisu – stan gry nie został zmieniony.', ok: false }); return; }
    store.replaceState(next);
    setCode('');
    setMsg({ text: 'Zapis wczytany!', ok: true });
  };

  const reset = () => {
    if (!confirmReset) { setConfirmReset(true); return; }
    store.resetGame();
    setConfirmReset(false);
    setMsg({ text: 'Postęp zresetowany.', ok: true });
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="absolute inset-0 z-[60] flex items-center justify-center bg-black/60 p-3 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog"
            aria-label="Ustawienia"
            className="panel-obsidian relative flex max-h-full w-full flex-col gap-3 overflow-y-auto rounded-2xl border-2 border-gold-600 p-4"
            initial={{ scale: 0.9, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold tracking-widest text-gold-300" style={{ textShadow: '0 2px 4px #000' }}>USTAWIENIA</h2>
              <button aria-label="Zamknij" onClick={close} className="grid h-8 w-8 place-items-center rounded-full border border-gold-600/70 bg-black/50 active:scale-90"><X size={16} className="text-gold-300" /></button>
            </div>

            <Section title="DŹWIĘK">
              <div className="flex items-center gap-3 rounded-lg border border-gold-700/50 bg-black/40 px-3 py-2">
                <button aria-label={st.muted ? 'Włącz dźwięk' : 'Wycisz'} onClick={() => setMuted(!st.muted)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-gold-600/70 bg-black/50 active:scale-90">
                  {st.muted ? <VolumeX size={18} className="text-slate-400" /> : <Volume2 size={18} className="text-gold-300" />}
                </button>
                <input
                  type="range" min={0} max={100} step={1}
                  aria-label="Głośność SFX"
                  value={Math.round(st.volume * 100)}
                  onChange={(e) => setVolume(Number(e.target.value) / 100)}
                  onPointerUp={() => playCoin()}
                  className="h-2 flex-1 accent-amber-500"
                />
                <span className="num w-10 text-right text-sm text-gold-300">{Math.round(st.volume * 100)}%</span>
              </div>
            </Section>

            <Section title="ROZGRYWKA I WYDAJNOŚĆ">
              <Toggle on={st.haptics} onChange={(v) => { updateSettings({ haptics: v }); if (v) vibrate(30); }} label="Wibracje (Haptics)" />
              <Toggle on={st.fx} onChange={(v) => updateSettings({ fx: v })} label="Trzęsienie ekranu i błyski" hint="Wyłącz dla wrażliwych osób / słabszych telefonów" />
              <Toggle on={st.damageNumbers} onChange={(v) => updateSettings({ damageNumbers: v })} label="Cyfry obrażeń" />
            </Section>

            <Section title="ZARZĄDZANIE ZAPISEM">
              <RpgButton onClick={exportSave} className="h-10 w-full text-sm tracking-wider">EKSPORTUJ ZAPIS</RpgButton>
              <textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Wklej kod zapisu…"
                aria-label="Kod zapisu"
                rows={2}
                className="w-full resize-none rounded-lg border border-gold-700/50 bg-black/60 p-2 text-xs text-slate-200 outline-none focus:border-gold-400"
              />
              <RpgButton variant="obsidian" onClick={importSave} disabled={!code.trim()} className="h-10 w-full text-sm tracking-wider">IMPORTUJ ZAPIS</RpgButton>
              <RpgButton variant="crimson" onClick={reset} className="min-h-10 w-full px-2 text-sm tracking-wider">
                {confirmReset ? 'Czy na pewno? Kliknij ponownie, aby usunąć zapis' : 'RESETUJ POSTĘP'}
              </RpgButton>
              {msg && <p role="status" className={`text-center text-xs font-bold ${msg.ok ? 'text-emerald-300' : 'text-red-400'}`}>{msg.text}</p>}
            </Section>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
