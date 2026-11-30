import { computeFormants, computeVocalMetrics } from './constants';
import type { VocalApparatusState } from './types';

interface VocalLoadIndicatorProps {
  state: VocalApparatusState;
  compact?: boolean;
}

/**
 * Displays live vocal load ("Нагрузка") and brilliance/twang ("Звонкость") meters.
 */
export function VocalLoadIndicator({ state, compact = false }: VocalLoadIndicatorProps) {
  const metrics = computeVocalMetrics(state);

  const loadColorClass =
    metrics.loadStatus === 'high'
      ? 'bg-rose-500'
      : metrics.loadStatus === 'moderate'
        ? 'bg-amber-400'
        : 'bg-emerald-400';

  const loadTextClass =
    metrics.loadStatus === 'high'
      ? 'text-rose-400'
      : metrics.loadStatus === 'moderate'
        ? 'text-amber-300'
        : 'text-emerald-300';

  return (
    <div className={compact ? 'space-y-1.5' : 'space-y-2'}>
      <div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-zinc-300">Звонкость</span>
          <span className="font-mono font-semibold text-[#E2A856]">{metrics.twangScore}</span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-400 transition-all duration-150"
            style={{ width: `${Math.max(4, metrics.twangScore)}%` }}
          />
        </div>
      </div>

      <div>
        <div className="flex items-center justify-between text-[11px]">
          <span className="font-medium text-zinc-300">Нагрузка</span>
          <span className={`font-mono font-semibold ${loadTextClass}`}>
            {metrics.vocalLoadScore}
          </span>
        </div>
        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-150 ${loadColorClass}`}
            style={{ width: `${Math.max(4, metrics.vocalLoadScore)}%` }}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Real-time Formant & Harmonics envelope plot ("СПЕКТР: РЕЗОНАНСЫ И ГАРМОНИКИ")
 * visualizing F1–F4 peaks, harmonic spacing from F0, and the 2.2–3.4 kHz twang zone.
 */
export function FormantSpectrumPlot({ state }: { state: VocalApparatusState }) {
  const formants = computeFormants(state);
  const maxFreq = 4500;
  const width = 320;
  const height = 74;

  const freqToX = (f: number) => (Math.min(maxFreq, Math.max(0, f)) / maxFreq) * width;

  // Build smooth formant envelope curve across 0..4500 Hz
  const points: string[] = [];
  const f1X = formants.f1;
  const f2X = formants.f2;
  const f3X = formants.f3;
  const f4X = formants.f4;
  const twangAmp = 0.35 + (state.twang / 100) * 0.55;

  for (let i = 0; i <= 64; i++) {
    const f = (i / 64) * maxFreq;
    const p1 = Math.exp(-Math.pow((f - f1X) / 210, 2)) * 0.92;
    const p2 = Math.exp(-Math.pow((f - f2X) / 260, 2)) * 0.78;
    const p3 = Math.exp(-Math.pow((f - f3X) / 310, 2)) * twangAmp;
    const p4 = Math.exp(-Math.pow((f - f4X) / 340, 2)) * (0.28 + (state.twang / 100) * 0.35);
    const val = Math.min(1, 0.14 + p1 + p2 + p3 + p4);
    const x = (i / 64) * width;
    const y = height - 14 - val * (height - 24);
    points.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  // Harmonics bars (k * F0)
  const harmonics: { x: number; h: number }[] = [];
  const f0 = Math.max(85, state.foldTensionPitch);
  const closureFactor = state.foldClosure / 100;
  for (let k = 1; k * f0 < 4100 && k <= 24; k++) {
    const f = k * f0;
    const p1 = Math.exp(-Math.pow((f - f1X) / 210, 2)) * 0.9;
    const p2 = Math.exp(-Math.pow((f - f2X) / 260, 2)) * 0.72;
    const p3 = Math.exp(-Math.pow((f - f3X) / 310, 2)) * twangAmp;
    const slope = Math.exp(-k * (0.16 - closureFactor * 0.08));
    const amp = Math.min(1, (0.18 + p1 + p2 + p3) * slope);
    harmonics.push({ x: freqToX(f), h: amp * (height - 22) });
  }

  const twangZoneStart = freqToX(2200);
  const twangZoneWidth = freqToX(3400) - twangZoneStart;

  return (
    <div className="rounded-xl border border-white/10 bg-[#0D121D] p-2.5">
      <div className="mb-1 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
        <span>Спектр: резонансы и гармоники</span>
        <span className="font-mono text-[#E2A856]">F1 {formants.f1} · F2 {formants.f2}</span>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-[70px] w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Twang Zone highlight */}
        <rect
          x={twangZoneStart}
          y={16}
          width={twangZoneWidth}
          height={height - 30}
          rx={4}
          fill="rgba(226, 168, 86, 0.12)"
        />
        <text
          x={twangZoneStart + twangZoneWidth / 2}
          y={25}
          textAnchor="middle"
          fontSize="7"
          fill="rgba(226, 168, 86, 0.85)"
          fontWeight="600"
        >
          звонкость
        </text>

        {/* Harmonics vertical bars */}
        {harmonics.map((bar, idx) => (
          <line
            key={idx}
            x1={bar.x}
            y1={height - 14}
            x2={bar.x}
            y2={Math.max(18, height - 14 - bar.h * 0.85)}
            stroke="#38bdf8"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.72"
          />
        ))}

        {/* Formant Envelope */}
        <path d={points.join(' ')} fill="none" stroke="#fb7185" strokeWidth="2" />

        {/* Formant Markers in dedicated top lane */}
        {[
          { label: 'F1', x: freqToX(f1X) },
          { label: 'F2', x: freqToX(f2X) },
          { label: 'F3', x: freqToX(f3X) },
          { label: 'F4', x: freqToX(f4X) },
        ].map((m) => (
          <text
            key={m.label}
            x={Math.min(width - 10, Math.max(10, m.x))}
            y={10}
            textAnchor="middle"
            fontSize="8.5"
            fill="#e4e4e7"
            fontWeight="700"
          >
            {m.label}
          </text>
        ))}

        {/* Frequency Axis */}
        <line x1={0} y1={height - 14} x2={width} y2={height - 14} stroke="rgba(255,255,255,0.12)" />
        {[1, 2, 3, 4].map((khz) => (
          <text
            key={khz}
            x={freqToX(khz * 1000)}
            y={height - 2}
            textAnchor="middle"
            fontSize="8"
            fill="#71717a"
          >
            {khz} кГц
          </text>
        ))}
      </svg>
    </div>
  );
}
