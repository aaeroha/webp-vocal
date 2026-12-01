import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Eye,
  Maximize2,
  Scissors,
} from 'lucide-react';
import { AcousticSynth } from './AcousticSynth';
import { AnatomyCanvas3D } from './AnatomyCanvas3D';
import { VoiceVolumeButton } from './VoiceVolumeButton';
import {
  ANATOMY_STRUCTURES,
  INITIAL_VOICE_ANATOMY_STATE,
  PEDAGOGY_PRESETS,
  VOWEL_TARGETS,
  computeAnatomyMetrics,
  computeDynamicFormants,
} from './constants';
import type { VoiceAnatomyState } from './types';

interface VoiceAnatomyPreviewDemoProps {
  isDarkTheme: boolean;
  onOpenFullPage: () => void;
}

const DEMO_PRESET_IDS = ['neutral', 'breathing', 'opera', 'twang'] as const;
const DEMO_VOWEL_IDS = ['a', 'o', 'u', 'i'] as const;

/**
 * Compact interactive preview of the BodyParts3D Voice Anatomy engine on the landing page.
 * Lets visitors rotate, inspect cutaway airflow, switch 4 presets + 4 vowels with optional sound,
 * and click straight into the full `#/anatomy` studio page.
 */
export function VoiceAnatomyPreviewDemo({
  isDarkTheme,
  onOpenFullPage,
}: VoiceAnatomyPreviewDemoProps) {
  const [state, setState] = useState<VoiceAnatomyState>(INITIAL_VOICE_ANATOMY_STATE);
  const [cameraSnapNonce, setCameraSnapNonce] = useState(0);
  const [hoveredStructureId, setHoveredStructureId] = useState<string | null>(null);
  const [pinnedStructureId, setPinnedStructureId] = useState<string | null>(null);

  const previewRootRef = useRef<HTMLDivElement | null>(null);
  const synthRef = useRef<AcousticSynth | null>(null);
  const calloutElRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const s = new AcousticSynth();
    synthRef.current = s;
    return () => {
      s.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    const muteForHiddenOrScroll = () => {
      synthRef.current?.suspendForBackground();
      setState((p) => (p.soundOn ? { ...p, soundOn: false } : p));
    };

    const onVisibility = () => {
      if (document.hidden) muteForHiddenOrScroll();
    };

    const el = previewRootRef.current;
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) {
            synthRef.current?.stopContinuous();
            setState((p) => (p.soundOn ? { ...p, soundOn: false } : p));
          }
        },
        { threshold: 0.04 }
      );
      io.observe(el);
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', muteForHiddenOrScroll);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', muteForHiddenOrScroll);
    };
  }, []);

  useEffect(() => {
    const s = synthRef.current;
    if (!s) return;
    if (state.soundOn) s.startContinuous(state);
    else s.stopContinuous();
  }, [state]);

  const demoPresets = useMemo(
    () =>
      DEMO_PRESET_IDS.map((id) => PEDAGOGY_PRESETS.find((p) => p.id === id)).filter(
        (p): p is NonNullable<typeof p> => Boolean(p)
      ),
    []
  );

  const demoVowels = useMemo(
    () =>
      DEMO_VOWEL_IDS.map((id) => VOWEL_TARGETS.find((v) => v.id === id)).filter(
        (v): v is NonNullable<typeof v> => Boolean(v)
      ),
    []
  );

  const metrics = useMemo(() => computeAnatomyMetrics(state), [state]);
  const dynFormants = useMemo(() => computeDynamicFormants(state), [state]);

  const activeStructureId = hoveredStructureId ?? pinnedStructureId;
  const activeStructure = useMemo(
    () => ANATOMY_STRUCTURES.find((s) => s.id === activeStructureId) ?? null,
    [activeStructureId]
  );

  const handleOpenFull = useCallback(() => {
    synthRef.current?.stopContinuous();
    setState((p) => ({ ...p, soundOn: false }));
    onOpenFullPage();
  }, [onOpenFullPage]);

  const handleHoverStructure = useCallback((id: string | null) => {
    setHoveredStructureId(id);
  }, []);

  const handleTogglePinStructure = useCallback((id: string | null) => {
    setPinnedStructureId((prev) => (prev === id || id === null ? null : id));
  }, []);

  return (
    <div
      ref={previewRootRef}
      className="mt-6 overflow-hidden rounded-3xl border border-zinc-900/12 bg-[#090E19] text-zinc-100 shadow-2xl dark:border-white/12"
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_350px] xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Interactive 3D Canvas Stage */}
        <div className="relative h-[400px] sm:h-[460px] lg:h-[520px] w-full overflow-hidden bg-[#090D16]">
          <AnatomyCanvas3D
            state={state}
            cameraSnapNonce={cameraSnapNonce}
            isDarkTheme={isDarkTheme}
            hoveredStructureId={hoveredStructureId}
            pinnedStructureId={pinnedStructureId}
            onHoverStructure={handleHoverStructure}
            onTogglePinStructure={handleTogglePinStructure}
            interactive={false}
            modelUrl="./models/bp3d_voice_preview.glb"
            calloutElRef={calloutElRef}
            chipRefs={chipRefs}
          />

          {/* Top Bar: Left Camera Pills + Right 3 Equal Icon Buttons (Non-overlapping on narrow phones) */}
          <div className="pointer-events-none absolute inset-x-2.5 top-2.5 z-20 flex items-center justify-between gap-1.5 sm:inset-x-3 sm:top-3 sm:gap-2">
            <div className="pointer-events-auto inline-flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-[#0B101B]/95 px-1 sm:h-9 sm:gap-1 sm:px-1.5 lg:backdrop-blur-md">
              <Eye className="ml-1 mr-0.5 h-3 w-3 text-sky-300 sm:h-3.5 sm:w-3.5" />
              {(
                [
                  { id: 'general', label: 'Общий' },
                  { id: 'profile', label: 'Профиль' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => {
                    setState((p) => ({ ...p, cameraFocus: cam.id }));
                    setCameraSnapNonce((n) => n + 1);
                  }}
                  className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium transition-colors cursor-pointer sm:px-2.5 sm:py-1 sm:text-[11px] ${
                    state.cameraFocus === cam.id
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            <div className="pointer-events-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() =>
                  setState((p) => ({
                    ...p,
                    layers: { ...p.layers, cutaway: !p.layers.cutaway },
                  }))
                }
                aria-label="Сагиттальный разрез 3D-модели"
                aria-pressed={state.layers.cutaway}
                title={state.layers.cutaway ? 'Выключить разрез' : 'Включить разрез'}
                className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md ${
                  state.layers.cutaway
                    ? 'border-sky-400/80 bg-sky-500/35 text-sky-100 ring-2 ring-sky-400/35'
                    : 'border-white/15 bg-[#0B101B]/95 text-zinc-200 hover:border-sky-400/60 hover:text-sky-200'
                }`}
              >
                <Scissors className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              <VoiceVolumeButton
                soundOn={state.soundOn}
                volume={state.volume}
                onToggleSound={() => setState((p) => ({ ...p, soundOn: !p.soundOn }))}
                onChangeVolume={(volume) => setState((p) => ({ ...p, volume }))}
                sizeClass="h-8 w-8 sm:h-9 sm:w-9"
              />

              <button
                type="button"
                onClick={handleOpenFull}
                aria-label="Открыть 3D-анатомию на весь экран"
                title="Открыть полную 3D-анатомию"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E2A856]/70 bg-[#0B101B]/95 text-[#E2A856] shadow-xl transition-all hover:bg-[#E2A856] hover:text-zinc-950 cursor-pointer sm:h-9 sm:w-9 lg:backdrop-blur-md"
              >
                <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>
            </div>
          </div>

          {/* Floating hovered structure badge */}
          {activeStructure && (
            <div
              ref={calloutElRef}
              className="pointer-events-none absolute bottom-11 left-3 z-20 max-w-xs rounded-xl border bg-[#0C1322]/95 px-3 py-2 shadow-xl lg:backdrop-blur-md"
              style={{ borderColor: `${activeStructure.color}75` }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: activeStructure.color }}
                />
                <span className="text-xs font-bold text-white">{activeStructure.label}</span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-zinc-300">
                {activeStructure.description}
              </p>
            </div>
          )}

          {/* Bottom-Center Telemetry over 3D scene */}
          <div className="pointer-events-none absolute bottom-3 left-1/2 z-20 hidden -translate-x-1/2 whitespace-nowrap text-xs font-bold tracking-wide text-white [text-shadow:0_1px_1px_rgba(0,0,0,1),0_-1px_1px_rgba(0,0,0,0.9),1px_0_1px_rgba(0,0,0,0.95),-1px_0_1px_rgba(0,0,0,0.95),0_2px_10px_rgba(0,0,0,1)] sm:block">
            <span>{metrics.noteLabel}</span>
            <span className="mx-1.5 text-zinc-500">·</span>
            <span className="text-sky-300">механизм: {metrics.mechanismLabel}</span>
            <span className="mx-1.5 text-zinc-500">·</span>
            <span className="font-mono text-[#E2A856]">
              F1 {dynFormants.f1} · F2 {dynFormants.f2} · F3 {dynFormants.f3} Гц
            </span>
          </div>
        </div>

        {/* Right Clean Demo Control & Transition Sidebar */}
        <div className="flex flex-col justify-between gap-4 border-t border-white/10 bg-[#0D1322] p-4 sm:p-5 lg:border-t-0 lg:border-l">
          <div className="space-y-4">
            <div className="hidden lg:flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-xl font-semibold text-white">
                  Резонаторы и связки в движении
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Выберите режим голоса, гласную или разрез — на полной странице доступны свободное вращение 3D-модели, все слои и синтез речи.
                </p>
              </div>
            </div>

            {/* 4 Quick Presets */}
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Режим голоса
              </div>
              <div className="grid grid-cols-2 gap-2">
                {demoPresets.map((preset) => {
                  const active = state.activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          activePresetId: preset.id,
                          ...preset.patch,
                        }))
                      }
                      className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer ${
                        active
                          ? 'border-[#E2A856] bg-[#E2A856]/20 text-white shadow-sm'
                          : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 4 Quick Vowels */}
            <div>
              <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                Артикуляция гласных
              </div>
              <div className="grid grid-cols-4 gap-2">
                {demoVowels.map((v) => {
                  const active = state.activeVowelId === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() =>
                        setState((p) => ({
                          ...p,
                          activeVowelId: v.id,
                          vowelF1: v.f1,
                          vowelF2: v.f2,
                          vowelF3: v.f3,
                          tongueX: v.tongueX,
                          tongueY: v.tongueY,
                          jawOpen: v.jawOpen,
                          lipRound: v.lipRound,
                        }))
                      }
                      className={`rounded-xl border py-2 text-sm font-bold transition-all cursor-pointer ${
                        active
                          ? 'border-[#E2A856] bg-[#E2A856] text-zinc-950 shadow-sm'
                          : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {v.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Live compact readout */}
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-white/10 bg-[#080C16] p-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">Звонкость</span>
                  <span className="font-bold text-[#E2A856]">{metrics.twangScore}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-400 transition-all duration-150"
                    style={{ width: `${metrics.twangScore}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="text-zinc-400">Нагрузка</span>
                  <span className="font-bold text-emerald-400">{metrics.loadScore}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
                  <div
                    className="h-full rounded-full bg-emerald-400 transition-all duration-150"
                    style={{ width: `${metrics.loadScore}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Primary Navigation CTA to New #/anatomy Studio Page (Hidden on mobile where top-right Fullscreen icon already opens it) */}
          <div className="hidden lg:block space-y-2 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={handleOpenFull}
              className="btn-sheen flex w-full items-center justify-center gap-2 rounded-2xl bg-[#E2A856] px-5 py-3.5 text-sm font-bold text-zinc-950 shadow-lg transition-all hover:bg-[#ebb86e] cursor-pointer"
            >
              <span>Открыть полную 3D-анатомию</span>
              <Maximize2 className="h-4 w-4" />
            </button>
            <p className="text-center text-[11px] text-zinc-400">
              22 анатомических зоны · спектр тракта · стробоскопия · слои
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default VoiceAnatomyPreviewDemo;
