import { useRef } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

interface VoiceVolumeButtonProps {
  soundOn: boolean;
  volume: number;
  onToggleSound: () => void;
  onChangeVolume: (nextVol: number) => void;
  sizeClass?: string;
}

/**
 * Circular sound toggle button with a vertical hover/focus volume slider
 * that appears directly below the icon only when sound is turned on.
 */
export function VoiceVolumeButton({
  soundOn,
  volume,
  onToggleSound,
  onChangeVolume,
  sizeClass = 'h-9 w-9',
}: VoiceVolumeButtonProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);

  const updateVolumeFromClientY = (clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = (rect.bottom - clientY) / Math.max(1, rect.height);
    const clamped = Math.max(0, Math.min(1, Math.round(ratio * 50) / 50));
    onChangeVolume(clamped);
  };

  const pct = Math.round(volume * 100);

  return (
    <div className="group/vol relative flex items-center justify-center">
      <button
        type="button"
        onClick={onToggleSound}
        aria-label={soundOn ? 'Выключить звук' : 'Включить звук'}
        aria-pressed={soundOn}
        title={soundOn ? 'Выключить звук (наведите для громкости)' : 'Включить звук'}
        className={`pointer-events-auto inline-flex ${sizeClass} shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer ${
          soundOn
            ? 'border-emerald-300/85 bg-emerald-500 text-zinc-950 ring-2 ring-emerald-400/45 shadow-emerald-500/40 hover:bg-emerald-400'
            : 'border-rose-300/75 bg-rose-500/92 text-white ring-2 ring-rose-400/35 shadow-rose-500/35 hover:bg-rose-400'
        }`}
      >
        {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
      </button>

      {soundOn && (
        <div className="pointer-events-none absolute top-full left-1/2 z-40 -translate-x-1/2 translate-y-1 pt-1.5 opacity-0 transition-all duration-200 group-hover/vol:pointer-events-auto group-hover/vol:translate-y-0 group-hover/vol:opacity-100 group-focus-within/vol:pointer-events-auto group-focus-within/vol:translate-y-0 group-focus-within/vol:opacity-100">
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-full border border-white/15 bg-[#0B101B]/96 px-2.5 py-2.5 shadow-2xl backdrop-blur-md">
            <span className="font-mono text-[10px] font-bold leading-none text-emerald-300">
              {pct}%
            </span>
            <div
              ref={trackRef}
              role="slider"
              tabIndex={0}
              aria-label="Громкость звука"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                updateVolumeFromClientY(e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0) updateVolumeFromClientY(e.clientY);
              }}
              onKeyDown={(e) => {
                if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
                  e.preventDefault();
                  onChangeVolume(Math.min(1, Number((volume + 0.04).toFixed(2))));
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
                  e.preventDefault();
                  onChangeVolume(Math.max(0, Number((volume - 0.04).toFixed(2))));
                }
              }}
              className="relative flex h-24 w-6 touch-none items-end justify-center rounded-full cursor-ns-resize select-none"
            >
              <div className="relative h-full w-2 overflow-hidden rounded-full bg-zinc-800">
                <div
                  className="absolute inset-x-0 bottom-0 rounded-full bg-gradient-to-t from-emerald-500 to-emerald-300"
                  style={{ height: `${pct}%` }}
                />
              </div>
              <div
                className="pointer-events-none absolute left-1/2 h-3.5 w-3.5 -translate-x-1/2 translate-y-1/2 rounded-full border border-white/80 bg-emerald-400 shadow-md"
                style={{ bottom: `${pct}%` }}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
