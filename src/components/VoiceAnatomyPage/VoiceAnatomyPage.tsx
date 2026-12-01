import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  Layers,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Scissors,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AcousticSynth } from './AcousticSynth';
import { AnatomyCanvas3D } from './AnatomyCanvas3D';
import {
  ANATOMY_GROUPS,
  ANATOMY_STRUCTURES,
  CONSONANT_GROUPS,
  CONSONANT_TARGETS,
  INITIAL_VOICE_ANATOMY_STATE,
  LAYER_CONTROLS,
  PEDAGOGY_PRESETS,
  SPEAK_SAMPLE_PHRASES,
  VIEW_MODE_OPTIONS,
  VOWEL_TARGETS,
  computeAnatomyMetrics,
  computeDynamicFormants,
  mapFormantsToArticulation,
} from './constants';
import { textToRussianPhonemeFrames } from './russianPhonetics';
import type {
  AnatomyLayerKey,
  CameraFocus,
  ConsonantTarget,
  GlottisState,
  SpeakTempo,
  StroboRate,
  StudioTab,
  VoiceAnatomyState,
  VoiceType,
} from './types';
import { VoiceFoldsPiP } from './VoiceFoldsPiP';
import { FormantSpectrumPlot, VowelChartAndSpectrum } from './VowelChartAndSpectrum';

interface VoiceAnatomyPageProps {
  isDarkTheme: boolean;
}

const CAMERA_OPTIONS: { id: CameraFocus; label: string }[] = [
  { id: 'general', label: 'Общий' },
  { id: 'larynx', label: 'Гортань' },
  { id: 'profile', label: 'Профиль' },
  { id: 'top', label: 'Сверху' },
];

const STUDIO_TABS: { id: StudioTab; label: string }[] = [
  { id: 'modes', label: 'Режимы' },
  { id: 'folds', label: 'Связки' },
  { id: 'larynx', label: 'Гортань' },
  { id: 'mouth', label: 'Гласные' },
  { id: 'speech', label: 'Речь' },
];

const isDesktopViewport = () => (typeof window !== 'undefined' ? window.innerWidth >= 768 : true);

export function VoiceAnatomyPage({ isDarkTheme }: VoiceAnatomyPageProps) {
  const [state, setState] = useState<VoiceAnatomyState>(INITIAL_VOICE_ANATOMY_STATE);
  const [cameraSnapNonce, setCameraSnapNonce] = useState(0);
  const [hoveredStructureId, setHoveredStructureId] = useState<string | null>(null);
  const [pinnedStructureId, setPinnedStructureId] = useState<string | null>(null);
  const [leftTab, setLeftTab] = useState<'anatomy' | 'layers'>('anatomy');
  const [leftMenuOpen, setLeftMenuOpen] = useState<boolean>(isDesktopViewport);
  const [modesBarOpen, setModesBarOpen] = useState<boolean>(isDesktopViewport);
  const [camerasBarOpen, setCamerasBarOpen] = useState<boolean>(isDesktopViewport);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [speakText, setSpeakText] = useState(SPEAK_SAMPLE_PHRASES[0]);
  const [speakTempo, setSpeakTempo] = useState<SpeakTempo>('normal');
  const [activeTokenIdx, setActiveTokenIdx] = useState(-1);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const workspaceRef = useRef<HTMLDivElement | null>(null);
  const synthRef = useRef<AcousticSynth | null>(null);
  const consTimerRef = useRef<number | null>(null);
  const calloutElRef = useRef<HTMLDivElement | null>(null);
  const chipRefs = useRef<Partial<Record<string, HTMLButtonElement | null>>>({});

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await workspaceRef.current?.requestFullscreen?.();
      }
    } catch {
      // Ignore fullscreen denial on restricted browsers
    }
  }, []);

  useEffect(() => {
    const s = new AcousticSynth();
    synthRef.current = s;
    return () => {
      if (consTimerRef.current !== null) window.clearTimeout(consTimerRef.current);
      s.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    const s = synthRef.current;
    if (!s) return;
    if (state.soundOn) {
      s.startContinuous(state);
    } else {
      s.stopContinuous();
    }
  }, [state]);

  const visibleStructures = useMemo(
    () =>
      ANATOMY_STRUCTURES.filter((st) =>
        st.visibleLayers
          ? st.visibleLayers.some((lk) => state.layers[lk])
          : state.layers[st.layer]
      ),
    [state.layers]
  );

  const activeStructureId = hoveredStructureId ?? pinnedStructureId;
  const activeStructure = useMemo(
    () => visibleStructures.find((s) => s.id === activeStructureId) ?? null,
    [visibleStructures, activeStructureId]
  );

  const activeVowel = useMemo(
    () => VOWEL_TARGETS.find((v) => v.id === state.activeVowelId) ?? VOWEL_TARGETS[0],
    [state.activeVowelId]
  );

  const activePreset = useMemo(
    () => PEDAGOGY_PRESETS.find((p) => p.id === state.activePresetId) ?? null,
    [state.activePresetId]
  );

  const activeConsonant = useMemo(
    () => CONSONANT_TARGETS.find((c) => c.id === state.activeConsonantId) ?? CONSONANT_TARGETS[0],
    [state.activeConsonantId]
  );

  const phonemeFrames = useMemo(
    () => textToRussianPhonemeFrames(speakText, speakTempo),
    [speakText, speakTempo]
  );

  const metrics = useMemo(() => computeAnatomyMetrics(state), [state]);
  const dynFormants = useMemo(() => computeDynamicFormants(state), [state]);

  const handleCanvasHoverStructure = useCallback((id: string | null) => {
    setHoveredStructureId(id);
  }, []);

  const handleTogglePinStructure = useCallback((id: string | null) => {
    if (!id) {
      setPinnedStructureId(null);
      return;
    }
    setPinnedStructureId((prev) => (prev === id ? null : id));
  }, []);

  const handleSelectLayer = (key: AnatomyLayerKey) => {
    setState((prev) => ({
      ...prev,
      layers: { ...prev.layers, [key]: !prev.layers[key] },
    }));
  };

  const handleSelectPreset = (presetId: string) => {
    const p = PEDAGOGY_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setState((prev) => ({
      ...prev,
      ...p.patch,
      activePresetId: p.id,
      cameraFocus: p.id === 'breathing' ? 'general' : prev.cameraFocus,
    }));
  };

  const handleSelectVowel = (vowelId: string) => {
    const v = VOWEL_TARGETS.find((item) => item.id === vowelId);
    if (!v) return;
    setState((prev) => ({
      ...prev,
      activeVowelId: v.id,
      vowelF1: v.f1,
      vowelF2: v.f2,
      vowelF3: v.f3,
      tongueX: v.tongueX,
      tongueY: v.tongueY,
      jawOpen: v.jawOpen,
      lipRound: v.lipRound,
      velumLowered: 0.04,
      consonantPhase: 0,
    }));
  };

  const handleDragFormants = (f1: number, f2: number) => {
    const art = mapFormantsToArticulation(f1, f2);
    setState((prev) => ({
      ...prev,
      vowelF1: f1,
      vowelF2: f2,
      tongueX: art.tongueX,
      tongueY: art.tongueY,
      jawOpen: art.jawOpen,
      lipRound: art.lipRound,
      velumLowered: 0.04,
    }));
  };

  const handleTriggerConsonant = (cons: ConsonantTarget) => {
    if (consTimerRef.current !== null) window.clearTimeout(consTimerRef.current);
    setState((prev) => ({
      ...prev,
      activeConsonantId: cons.id,
      tongueX: cons.tongueX,
      tongueY: cons.tongueY,
      velumLowered: cons.nasal ? 0.94 : 0.04,
      consonantPhase: cons.lipClose > 0 ? 1 : 0.6,
      glottis: cons.voiced ? 'vibrating' : 'open',
    }));

    synthRef.current?.playConsonantSyllable(
      cons,
      activeVowel,
      state.pitchHz,
      state.voiceType,
      state.volume
    );

    consTimerRef.current = window.setTimeout(() => {
      setState((prev) => ({
        ...prev,
        tongueX: activeVowel.tongueX,
        tongueY: activeVowel.tongueY,
        jawOpen: activeVowel.jawOpen,
        lipRound: activeVowel.lipRound,
        velumLowered: 0.04,
        consonantPhase: 0,
        glottis: 'vibrating',
      }));
    }, 185);
  };

  const handleToggleSpeak = () => {
    const s = synthRef.current;
    if (!s) return;
    if (isSpeaking) {
      s.stopSpeechSequence();
      setIsSpeaking(false);
      setActiveTokenIdx(-1);
      return;
    }
    setIsSpeaking(true);
    s.speakSequence(
      phonemeFrames,
      state.pitchHz,
      state.voiceType,
      state.volume,
      speakTempo,
      (idx, frame) => {
        setActiveTokenIdx(idx);
        if (!frame) {
          setIsSpeaking(false);
          setState((prev) => ({
            ...prev,
            consonantPhase: 0,
            velumLowered: 0.04,
            glottis: 'vibrating',
          }));
          return;
        }
        setState((prev) => ({
          ...prev,
          vowelF1: frame.f1,
          vowelF2: frame.f2,
          vowelF3: frame.f3,
          tongueX: frame.tongueX,
          tongueY: frame.tongueY,
          jawOpen: frame.jawOpen,
          lipRound: frame.lipRound,
          velumLowered: frame.velumLowered,
          consonantPhase: frame.closure === 'lips' ? 1 : frame.closure !== 'none' ? 0.55 : 0,
          glottis: frame.voiced ? 'vibrating' : 'open',
        }));
      }
    );
  };

  const vowelShort = activeVowel.symbol.split(' ')[0];

  return (
    <div
      ref={workspaceRef}
      className={`flex flex-col bg-[#090D16] text-zinc-100 ${
        isFullscreen ? 'h-screen w-screen overflow-hidden' : 'lg:h-[calc(100dvh-4.5rem)] lg:overflow-hidden'
      }`}
    >
      {/* Zero-Scroll 2-Column Main Workspace */}
      <div className="grid flex-1 min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px]">
        {/* LEFT/CENTER LARGE 3D VIEWPORT */}
        <div
          className={`relative w-full overflow-hidden ${
            isFullscreen ? 'h-[60vh] min-h-[400px] lg:h-full' : 'h-[58vh] min-h-[380px] sm:h-[64vh] lg:h-full'
          }`}
        >
          <AnatomyCanvas3D
            state={state}
            cameraSnapNonce={cameraSnapNonce}
            isDarkTheme={isDarkTheme}
            hoveredStructureId={hoveredStructureId}
            pinnedStructureId={pinnedStructureId}
            onHoverStructure={handleCanvasHoverStructure}
            onTogglePinStructure={handleTogglePinStructure}
            calloutElRef={calloutElRef}
            chipRefs={chipRefs}
          />

          {/* Top-Left: Collapsible Анатомия|Слои Menu (Height h-9 aligned flush with right 3 buttons, Arrow anchored Bottom-Center) */}
          <div
            className={`pointer-events-none absolute top-3 left-3 flex items-start ${
              activeStructure ? 'z-30' : 'z-20'
            }`}
          >
            <div
              className={`flex flex-col items-start gap-2 transition-[width] duration-300 ease-out ${
                leftMenuOpen ? 'w-[244px] sm:w-[276px] xl:w-[298px]' : 'w-[184px] sm:w-[208px]'
              }`}
            >
              <div className="pointer-events-auto relative w-full rounded-2xl border border-white/15 bg-[#0B101B]/92 shadow-2xl backdrop-blur-md">
                {/* Top Tab Strip: Exact h-9 Height matching Right 3-Button Row */}
                <div
                  role="tablist"
                  aria-label="Навигация и слои"
                  className={`grid h-9 grid-cols-2 gap-1 p-1 transition-colors duration-300 ${
                    leftMenuOpen ? 'border-b border-white/10' : ''
                  }`}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'anatomy'}
                    onClick={() => {
                      setLeftTab('anatomy');
                      if (!leftMenuOpen) setLeftMenuOpen(true);
                    }}
                    className={`inline-flex h-full items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition-colors cursor-pointer sm:gap-1.5 sm:text-xs ${
                      leftTab === 'anatomy' && leftMenuOpen
                        ? 'bg-[#E2A856] text-zinc-950 shadow-sm'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    <Eye className="h-3.5 w-3.5 shrink-0" />
                    <span>Анатомия</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'layers'}
                    onClick={() => {
                      setLeftTab('layers');
                      if (!leftMenuOpen) setLeftMenuOpen(true);
                    }}
                    className={`inline-flex h-full items-center justify-center gap-1 rounded-xl px-2 text-[11px] font-semibold transition-colors cursor-pointer sm:gap-1.5 sm:text-xs ${
                      leftTab === 'layers' && leftMenuOpen
                        ? 'bg-[#E2A856] text-zinc-950 shadow-sm'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                    <span>Слои</span>
                  </button>
                </div>

                {/* Smooth Vertical Grid-Row Collapse Animation */}
                <div
                  aria-hidden={!leftMenuOpen}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    leftMenuOpen
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'pointer-events-none grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="min-h-0 overflow-hidden">
                    <div className="p-2 pt-1.5">
                      {pinnedStructureId && leftTab === 'anatomy' && (
                        <button
                          type="button"
                          onClick={() => setPinnedStructureId(null)}
                          className="mb-1.5 inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E2A856]/40 bg-[#E2A856]/10 py-1 text-[11px] font-semibold text-[#E2A856] hover:bg-[#E2A856]/20 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                          <span>Сбросить выбор зоны</span>
                        </button>
                      )}
                      {leftTab === 'anatomy' ? (
                        <div className="anatomy-scroll max-h-[21vh] space-y-2.5 overflow-y-auto pr-1 lg:max-h-[clamp(140px,calc(100dvh_-_410px),315px)]">
                          {ANATOMY_GROUPS.map((grp) => {
                            const items = visibleStructures.filter((st) => st.group === grp.id);
                            if (items.length === 0) return null;
                            return (
                              <div key={grp.id}>
                                <div className="mb-1 px-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                                  {grp.title}
                                </div>
                                <div className="grid grid-cols-2 gap-1.5">
                                  {items.map((st) => {
                                    const isActive = activeStructureId === st.id;
                                    return (
                                      <button
                                        key={st.id}
                                        ref={(el) => {
                                          chipRefs.current[st.id] = el;
                                        }}
                                        type="button"
                                        tabIndex={leftMenuOpen ? 0 : -1}
                                        onMouseEnter={() => setHoveredStructureId(st.id)}
                                        onMouseLeave={() =>
                                          setHoveredStructureId((prev) => (prev === st.id ? null : prev))
                                        }
                                        onClick={() =>
                                          setPinnedStructureId((prev) => (prev === st.id ? null : st.id))
                                        }
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                                          isActive
                                            ? 'border-[#E2A856] bg-[#E2A856]/25 text-white shadow-sm'
                                            : 'border-white/10 bg-white/[0.04] text-zinc-100 hover:border-white/25 hover:text-white'
                                        }`}
                                      >
                                        <span
                                          className="h-2 w-2 shrink-0 rounded-full"
                                          style={{ backgroundColor: st.color }}
                                        />
                                        <span className="truncate">{st.chipLabel}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="anatomy-scroll max-h-[21vh] space-y-1.5 overflow-y-auto pr-1 lg:max-h-[clamp(140px,calc(100dvh_-_410px),315px)]">
                          {LAYER_CONTROLS.map((lc) => {
                            const checked = state.layers[lc.key];
                            return (
                              <label
                                key={lc.key}
                                htmlFor={`layer-${lc.key}`}
                                className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-white/8 bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-100 hover:bg-white/[0.08]"
                              >
                                <input
                                  id={`layer-${lc.key}`}
                                  name={`layer-${lc.key}`}
                                  type="checkbox"
                                  tabIndex={leftMenuOpen ? 0 : -1}
                                  checked={checked}
                                  onChange={() => handleSelectLayer(lc.key)}
                                  className="sr-only"
                                />
                                <span
                                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded border-2 transition-colors"
                                  style={{
                                    borderColor: lc.dotColor,
                                    backgroundColor: checked ? lc.dotColor : 'transparent',
                                  }}
                                >
                                  {checked && <Check className="h-3 w-3 stroke-[3] text-zinc-950" />}
                                </span>
                                <span className="truncate">{lc.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Persistent Bottom-Center Up/Down Collapse Arrow Handle */}
                <button
                  type="button"
                  onClick={() => setLeftMenuOpen((prev) => !prev)}
                  aria-expanded={leftMenuOpen}
                  aria-label={leftMenuOpen ? 'Свернуть меню' : 'Раскрыть меню'}
                  title={leftMenuOpen ? 'Свернуть меню' : 'Раскрыть меню'}
                  className="pointer-events-auto absolute -bottom-[15px] left-1/2 z-10 inline-flex h-[15px] w-14 -translate-x-1/2 items-center justify-center rounded-b-xl border border-t-0 border-white/15 bg-[#0B101B]/95 text-[#E2A856] shadow-lg transition-colors hover:bg-[#152036] hover:text-amber-300 cursor-pointer"
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-300 ease-out ${
                      leftMenuOpen ? 'rotate-180' : 'rotate-0'
                    }`}
                  />
                </button>
              </div>

              {/* Enlarged Description Callout Box anchored below bottom arrow handle when hovered or pinned */}
              {activeStructure && (
                <div
                  ref={calloutElRef}
                  className="pointer-events-auto relative z-30 mt-2.5 w-full rounded-xl border bg-[#0C1322]/[0.97] p-3.5 shadow-2xl"
                  style={{ borderColor: `${activeStructure.color}88` }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: activeStructure.color }}
                      />
                      <span className="text-[15px] font-bold text-white">{activeStructure.label}</span>
                    </div>
                    {pinnedStructureId && (
                      <button
                        type="button"
                        onClick={() => setPinnedStructureId(null)}
                        aria-label="Снять выделение"
                        className="text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-200">
                    {activeStructure.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Top-Right: 3 Equal h-9 Buttons in a Row (Разрез · Звук · Полный экран) + 2 Collapsible Control Rows */}
          <div className="pointer-events-none absolute top-3 right-3 z-20 flex flex-col items-end gap-1.5">
            <div className="pointer-events-auto flex items-center justify-end gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => handleSelectLayer('cutaway')}
                aria-label="Сагиттальный разрез 3D-модели"
                aria-pressed={state.layers.cutaway}
                title={state.layers.cutaway ? 'Выключить разрез' : 'Включить разрез'}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition-all cursor-pointer ${
                  state.layers.cutaway
                    ? 'border-sky-400/80 bg-sky-500/30 text-sky-100 ring-2 ring-sky-400/35'
                    : 'border-white/15 bg-[#0B101B]/92 text-zinc-200 hover:border-sky-400/60 hover:text-sky-200'
                }`}
              >
                <Scissors className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setState((p) => ({ ...p, soundOn: !p.soundOn }))}
                aria-label={state.soundOn ? 'Выключить звук' : 'Включить звук'}
                aria-pressed={state.soundOn}
                title={state.soundOn ? 'Звук включён (нажмите, чтобы выключить)' : 'Звук выключен (нажмите, чтобы включить)'}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-xl transition-all cursor-pointer ${
                  state.soundOn
                    ? 'border-emerald-300/85 bg-emerald-500 text-zinc-950 ring-2 ring-emerald-400/45 shadow-emerald-500/40 hover:bg-emerald-400'
                    : 'border-rose-300/75 bg-rose-500/92 text-white ring-2 ring-rose-400/35 shadow-rose-500/35 hover:bg-rose-400'
                }`}
              >
                {state.soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                aria-label={isFullscreen ? 'Выйти из полноэкранного режима' : 'Развернуть на весь экран'}
                aria-pressed={isFullscreen}
                title={isFullscreen ? 'Выйти из полноэкранного режима' : 'На весь экран'}
                className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition-all cursor-pointer ${
                  isFullscreen
                    ? 'border-[#E2A856] bg-[#E2A856] text-zinc-950'
                    : 'border-[#E2A856]/70 bg-[#0B101B]/92 text-[#E2A856] hover:bg-[#E2A856] hover:text-zinc-950'
                }`}
              >
                {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </button>
            </div>

            {/* Row 1: Display Modes Pill */}
            <div className="pointer-events-auto flex items-center justify-end">
              <div
                role="group"
                aria-label="Режим отображения"
                className="inline-flex items-center rounded-full border border-white/15 bg-[#0F1522]/94 p-1 shadow-xl backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => setModesBarOpen((v) => !v)}
                  title={modesBarOpen ? 'Свернуть режимы' : 'Раскрыть режимы'}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#E2A856] to-amber-500 text-zinc-950 shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  <Layers className="h-4 w-4" />
                </button>
                <div
                  className={`flex items-center overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${
                    modesBarOpen ? 'mx-1 max-w-[260px] gap-0.5 opacity-100' : 'mx-0 max-w-0 opacity-0'
                  }`}
                >
                  {VIEW_MODE_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      tabIndex={modesBarOpen ? 0 : -1}
                      onClick={() => setState((p) => ({ ...p, viewMode: m.id }))}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                        state.viewMode === m.id
                          ? 'bg-[#E2A856] text-zinc-950 shadow-sm'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setModesBarOpen((v) => !v)}
                  aria-expanded={modesBarOpen}
                  title={modesBarOpen ? 'Свернуть панель режимов' : 'Раскрыть панель режимов'}
                  className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 transition-colors hover:border-[#E2A856]/60 hover:text-[#E2A856] cursor-pointer"
                >
                <ChevronRight
                  className={`h-4 w-4 transition-transform duration-300 ${modesBarOpen ? '' : 'rotate-180'}`}
                />
              </button>
            </div>
          </div>

            {/* Row 2: Camera Presets Pill with Larger Cyan Eye Badge + Smooth Animated Slide + Right Arrow */}
            <div className="pointer-events-auto flex items-center justify-end">
              <div
                role="group"
                aria-label="Ракурс камеры"
                className="inline-flex items-center rounded-full border border-white/15 bg-[#0F1522]/94 p-1 shadow-xl backdrop-blur-md"
              >
                <button
                  type="button"
                  onClick={() => setCamerasBarOpen((v) => !v)}
                  title={camerasBarOpen ? 'Свернуть ракурсы' : 'Раскрыть ракурсы'}
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-cyan-500 text-zinc-950 shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <div
                  className={`flex items-center overflow-hidden whitespace-nowrap transition-all duration-300 ease-out ${
                    camerasBarOpen ? 'mx-1 max-w-[290px] gap-0.5 opacity-100' : 'mx-0 max-w-0 opacity-0'
                  }`}
                >
                  {CAMERA_OPTIONS.map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      tabIndex={camerasBarOpen ? 0 : -1}
                      onClick={() => {
                        setState((p) => ({ ...p, cameraFocus: cam.id }));
                        setCameraSnapNonce((n) => n + 1);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        state.cameraFocus === cam.id
                          ? 'bg-white text-zinc-950'
                          : 'text-zinc-300 hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setCamerasBarOpen((v) => !v)}
                  aria-expanded={camerasBarOpen}
                  title={camerasBarOpen ? 'Свернуть панель ракурсов' : 'Раскрыть панель ракурсов'}
                  className="ml-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-zinc-300 transition-colors hover:border-sky-400/60 hover:text-sky-300 cursor-pointer"
                >
                  <ChevronRight
                    className={`h-4 w-4 transition-transform duration-300 ${camerasBarOpen ? '' : 'rotate-180'}`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Bottom-Left: Mobile Icon-Only Reset + Collapsible Stroboscopy Vocal Folds PiP */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 flex flex-col items-start gap-2">
            <button
              type="button"
              onClick={() => {
                setState(INITIAL_VOICE_ANATOMY_STATE);
                setCameraSnapNonce((n) => n + 1);
                setPinnedStructureId(null);
              }}
              aria-label="Сбросить ракурс, звуки и настройки"
              title="Сбросить всё"
              className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E2A856]/70 bg-[#121A2E]/95 text-[#E2A856] shadow-2xl backdrop-blur-md transition-all hover:bg-[#E2A856] hover:text-zinc-950 md:hidden cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <VoiceFoldsPiP
              state={state}
              onFocusTopView={() => {
                setState((p) => ({
                  ...p,
                  cameraFocus: p.cameraFocus === 'top' ? 'general' : 'top',
                }));
                setCameraSnapNonce((n) => n + 1);
              }}
            />
          </div>

          {/* Bottom-Right (Tablet & Desktop): Prominent Reset Button */}
          <div className="pointer-events-none absolute bottom-3 right-3 z-20 hidden md:block">
            <button
              type="button"
              onClick={() => {
                setState(INITIAL_VOICE_ANATOMY_STATE);
                setCameraSnapNonce((n) => n + 1);
                setPinnedStructureId(null);
              }}
              title="Сбросить ракурс, звуки и настройки"
              className="pointer-events-auto inline-flex items-center justify-center gap-2 rounded-xl border border-[#E2A856]/70 bg-[#121A2E]/95 px-3.5 py-2 text-xs font-bold text-[#E2A856] shadow-2xl backdrop-blur-md transition-all hover:bg-[#E2A856] hover:text-zinc-950 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span>Сбросить всё</span>
            </button>
          </div>

          {/* Bottom-Center Floating Telemetry Directly on the 3D Scene (Clears left PiP & right Reset on tablet/desktop) */}
          <div className="pointer-events-none absolute bottom-3.5 left-[176px] right-[162px] z-20 hidden justify-center text-center md:flex [@media(min-width:1460px)]:left-1/2 [@media(min-width:1460px)]:right-auto [@media(min-width:1460px)]:-translate-x-1/2">
            <div className="flex flex-nowrap items-center justify-center gap-2 whitespace-nowrap text-xs font-bold tracking-wide text-white [text-shadow:0_1px_1px_rgba(0,0,0,1),0_-1px_1px_rgba(0,0,0,0.92),1px_0_1px_rgba(0,0,0,0.95),-1px_0_1px_rgba(0,0,0,0.95),0_2px_10px_rgba(0,0,0,1),0_0_18px_rgba(0,0,0,0.92)] xl:text-[13px] 2xl:text-sm">
              <span>{metrics.noteLabel}</span>
              <span className="text-zinc-500">·</span>
              <span className="text-sky-300">механизм: {metrics.mechanismLabel}</span>
              <span className="text-zinc-500">·</span>
              <span className="font-mono text-[#E2A856]">
                F1 {dynFormants.f1} · F2 {dynFormants.f2} · F3 {dynFormants.f3} Гц
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT STUDIO CONTROL SIDEBAR */}
        <aside className="flex h-full flex-col overflow-hidden border-t border-white/10 bg-[#0D1322] lg:border-t-0 lg:border-l">
          {/* Pinned Studio Header: Quick Vowels + Звонкость/Нагрузка + Volume + Спектр тракта + 5-Tab Bar */}
          <div className="shrink-0 space-y-2 border-b border-white/10 p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              {/* Quick Vowels Bar + Compact Master Volume Slider */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-6 gap-1 sm:flex sm:flex-wrap">
                  {VOWEL_TARGETS.slice(0, 6).map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVowel(v.id)}
                      className={`h-8 sm:w-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        state.activeVowelId === v.id
                          ? 'bg-[#E2A856] text-zinc-950 shadow-sm'
                          : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/[0.1]'
                      }`}
                    >
                      {v.shortLabel}
                    </button>
                  ))}
                </div>

                {/* Accessible Master Volume Control (50% by default) */}
                <div className="flex items-center gap-2 rounded-lg border border-white/8 bg-white/[0.03] px-2 py-1">
                  {state.volume === 0 || !state.soundOn ? (
                    <VolumeX className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 shrink-0 text-[#E2A856]" />
                  )}
                  <span className="text-[10.5px] font-medium text-zinc-300">Громкость</span>
                  <input
                    type="range"
                    aria-label="Громкость звука 3D-анатомии"
                    min={0}
                    max={1}
                    step={0.02}
                    value={state.volume}
                    onChange={(e) => {
                      const nextVol = Number(e.target.value);
                      setState((p) => ({
                        ...p,
                        volume: nextVol,
                        soundOn: nextVol > 0 ? true : p.soundOn,
                      }));
                    }}
                    className="h-1 flex-1 min-w-[60px] cursor-pointer accent-[#E2A856]"
                  />
                  <span className="w-7 text-right font-mono text-[10.5px] font-bold text-[#E2A856]">
                    {Math.round(state.volume * 100)}%
                  </span>
                </div>
              </div>

              {/* Звонкость & Нагрузка Bars */}
              <div className="grid grid-cols-2 gap-3 sm:block sm:w-36 sm:shrink-0 sm:space-y-1.5">
                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-zinc-300">Звонкость</span>
                    <span className="font-bold text-[#E2A856]">{metrics.twangScore}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500 to-rose-400 transition-all duration-150"
                      style={{ width: `${metrics.twangScore}%` }}
                    />
                  </div>
                </div>
                <div>
                  <div className="mb-0.5 flex items-center justify-between text-[11px]">
                    <span className="font-medium text-zinc-300">Нагрузка</span>
                    <span
                      className={`font-bold ${
                        metrics.loadStatus === 'high'
                          ? 'text-rose-400'
                          : metrics.loadStatus === 'moderate'
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                      }`}
                    >
                      {metrics.loadScore}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                    <div
                      className={`h-full rounded-full transition-all duration-150 ${
                        metrics.loadStatus === 'high'
                          ? 'bg-rose-500'
                          : metrics.loadStatus === 'moderate'
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                      }`}
                      style={{ width: `${metrics.loadScore}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Persistent Real-Time Spectrum across ALL tabs */}
            <FormantSpectrumPlot state={state} />

            {/* Distinct Elevated 5-Tab Bar ("Режимы | Связки | Гортань | Гласные | Речь") */}
            <div className="grid grid-cols-5 gap-1 rounded-xl border border-[#E2A856]/30 bg-[#151E32] p-1 shadow-md">
              {STUDIO_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setState((p) => ({ ...p, activeTab: t.id }))}
                  className={`rounded-lg py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    state.activeTab === t.id
                      ? 'bg-[#E2A856] text-zinc-950 font-bold shadow'
                      : 'bg-white/[0.04] text-zinc-200 hover:bg-white/[0.12] hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Tab Body */}
          <div className="anatomy-scroll flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3.5 text-xs">
            {/* TAB 1: MODES / РЕЖИМЫ */}
            {state.activeTab === 'modes' && (
              <>
                <div className="grid grid-cols-2 gap-1.5">
                  {PEDAGOGY_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectPreset(p.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left text-[11.5px] font-semibold transition-all cursor-pointer ${
                        state.activePresetId === p.id
                          ? 'border-[#E2A856] bg-[#E2A856]/20 text-white'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                {activePreset && (
                  <div className="rounded-xl border border-white/10 bg-[#080C15] p-3">
                    <div className="font-semibold text-white">{activePreset.label}</div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-zinc-300">
                      {activePreset.description}
                    </p>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: VOCAL FOLDS & BREATHING / СВЯЗКИ */}
            {state.activeTab === 'folds' && (
              <>
                <div>
                  <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Режим голосовых связок
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'open', label: 'Вдох (разведены)' },
                        { id: 'closed', label: 'Сомкнуты' },
                        { id: 'vibrating', label: 'Вибрируют' },
                      ] as { id: GlottisState; label: string }[]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() =>
                          setState((p) => ({
                            ...p,
                            glottis: g.id,
                            foldClosure:
                              g.id === 'vibrating' && p.glottis === 'open'
                                ? Math.max(54, p.foldClosure)
                                : p.foldClosure,
                            activePresetId:
                              g.id === 'open'
                                ? 'breathing'
                                : p.activePresetId === 'breathing'
                                  ? null
                                  : p.activePresetId,
                          }))
                        }
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                          state.glottis === g.id
                            ? 'border-[#E2A856] bg-[#E2A856]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Тип голоса (размер тракта)
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'man', label: 'Мужчина', hz: 110 },
                        { id: 'woman', label: 'Женщина', hz: 220 },
                        { id: 'child', label: 'Ребёнок', hz: 294 },
                      ] as { id: VoiceType; label: string; hz: number }[]
                    ).map((vt) => (
                      <button
                        key={vt.id}
                        type="button"
                        onClick={() => setState((p) => ({ ...p, voiceType: vt.id, pitchHz: vt.hz }))}
                        className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium cursor-pointer ${
                          state.voiceType === vt.id
                            ? 'border-sky-400 bg-sky-500/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {vt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Высота тона (наклон перстнещит.)</span>
                    <span className="font-mono text-[#E2A856]">{state.pitchHz} Гц</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={450}
                    step={1}
                    value={state.pitchHz}
                    onChange={(e) =>
                      setState((p) => ({ ...p, pitchHz: Number(e.target.value), activePresetId: null }))
                    }
                    className="w-full accent-[#E2A856]"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Давление лёгких / Опора диафрагмы</span>
                    <span className="font-mono text-emerald-300">{state.subglotticPressure} см вод. ст.</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={24}
                    step={1}
                    value={state.subglotticPressure}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        subglotticPressure: Number(e.target.value),
                        activePresetId: null,
                      }))
                    }
                    className="w-full accent-emerald-400"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Смыкание</span>
                      <span className="font-mono text-amber-300">{state.foldClosure}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={state.foldClosure}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          foldClosure: Number(e.target.value),
                          activePresetId: null,
                        }))
                      }
                      className="w-full accent-[#E2A856]"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Толщина</span>
                      <span className="font-mono text-rose-300">{state.foldThickness}%</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={100}
                      value={state.foldThickness}
                      onChange={(e) =>
                        setState((p) => ({
                          ...p,
                          foldThickness: Number(e.target.value),
                          activePresetId: null,
                        }))
                      }
                      className="w-full accent-rose-400"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Придыхание (утечка воздуха)</span>
                    <span className="font-mono text-sky-300">{Math.round(state.breathiness * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={state.breathiness}
                    onChange={(e) => setState((p) => ({ ...p, breathiness: Number(e.target.value) }))}
                    className="w-full accent-sky-400"
                  />
                </div>

                <div>
                  <div className="mb-1 text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Стробоскопия связок
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'slow', label: 'Медленно' },
                        { id: 'fast', label: 'Быстрее' },
                        { id: 'off', label: 'Реально' },
                      ] as { id: StroboRate; label: string }[]
                    ).map((sr) => (
                      <button
                        key={sr.id}
                        type="button"
                        onClick={() => setState((p) => ({ ...p, stroboRate: sr.id }))}
                        className={`rounded-lg border px-2 py-1 text-[11px] cursor-pointer ${
                          state.stroboRate === sr.id
                            ? 'border-[#E2A856] bg-[#E2A856]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {sr.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* TAB 3: LARYNX & THROAT / ГОРТАНЬ */}
            {state.activeTab === 'larynx' && (
              <>
                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Высота гортани</span>
                    <span className="font-mono text-[#E2A856]">
                      {state.larynxHeight > 0 ? `+${state.larynxHeight}` : state.larynxHeight} мм
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-10}
                    max={10}
                    step={0.5}
                    value={state.larynxHeight}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        larynxHeight: Number(e.target.value),
                        activePresetId: null,
                      }))
                    }
                    className="w-full accent-[#E2A856]"
                  />
                  <div className="mt-0.5 flex justify-between text-[10px] text-zinc-500">
                    <span>Низкая (оперный объём)</span>
                    <span>Высокая (поп / твэнг)</span>
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Твэнг (сужение надгортанника)</span>
                    <span className="font-mono text-amber-300">{state.twang}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={state.twang}
                    onChange={(e) =>
                      setState((p) => ({ ...p, twang: Number(e.target.value), activePresetId: null }))
                    }
                    className="w-full accent-amber-400"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Ложные складки (степень зажима)</span>
                    <span className="font-mono text-rose-300">{state.falseFolds}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={state.falseFolds}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        falseFolds: Number(e.target.value),
                        activePresetId: null,
                      }))
                    }
                    className="w-full accent-rose-400"
                  />
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Ширина глотки («зевок»)</span>
                    <span className="font-mono text-sky-300">{state.pharynxWidth}%</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={state.pharynxWidth}
                    onChange={(e) =>
                      setState((p) => ({
                        ...p,
                        pharynxWidth: Number(e.target.value),
                        activePresetId: null,
                      }))
                    }
                    className="w-full accent-sky-400"
                  />
                </div>
              </>
            )}

            {/* TAB 4: MOUTH, VOWELS & RESONATORS / РОТ И ГЛАСНЫЕ */}
            {state.activeTab === 'mouth' && (
              <>
                <div className="grid grid-cols-3 gap-1">
                  {VOWEL_TARGETS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => handleSelectVowel(v.id)}
                      className={`rounded-lg border px-2 py-1 text-left transition-colors cursor-pointer ${
                        state.activeVowelId === v.id
                          ? 'border-[#E2A856] bg-[#E2A856]/20 text-white'
                          : 'border-white/10 bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08]'
                      }`}
                    >
                      <span className="font-bold text-[11px]">{v.symbol}</span>{' '}
                      <span className="text-[9.5px] text-zinc-400">· {v.hint}</span>
                    </button>
                  ))}
                </div>

                <VowelChartAndSpectrum
                  state={state}
                  onDragFormants={handleDragFormants}
                  onSelectVowel={handleSelectVowel}
                />

                <div>
                  <div className="mb-1 flex justify-between text-[11px]">
                    <span className="text-zinc-300">Открытие челюсти (ВНЧС)</span>
                    <span className="font-mono text-amber-300">{Math.round(state.jawOpen * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.08}
                    max={1}
                    step={0.02}
                    value={state.jawOpen}
                    onChange={(e) => setState((p) => ({ ...p, jawOpen: Number(e.target.value) }))}
                    className="w-full accent-[#E2A856]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Губы</span>
                      <span className="font-mono text-pink-300">
                        {state.lipRound > 0.25 ? 'трубочка' : state.lipRound < -0.15 ? 'улыбка' : 'нейтр.'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-0.6}
                      max={1}
                      step={0.04}
                      value={state.lipRound}
                      onChange={(e) => setState((p) => ({ ...p, lipRound: Number(e.target.value) }))}
                      className="w-full accent-pink-400"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="text-zinc-300">Мягкое нёбо</span>
                      <span className="font-mono text-purple-300">{Math.round(state.velumLowered * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.04}
                      value={state.velumLowered}
                      onChange={(e) =>
                        setState((p) => ({ ...p, velumLowered: Number(e.target.value) }))
                      }
                      className="w-full accent-purple-400"
                    />
                  </div>
                </div>
              </>
            )}

            {/* TAB 5: CONSONANTS & RUSSIAN SPEECH / СЛОГИ И РЕЧЬ */}
            {state.activeTab === 'speech' && (
              <>
                {CONSONANT_GROUPS.map((grp) => (
                  <div key={grp.place} className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                      {grp.heading}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {CONSONANT_TARGETS.filter((c) => c.place === grp.place).map((cons) => (
                        <button
                          key={cons.id}
                          type="button"
                          onClick={() => handleTriggerConsonant(cons)}
                          className={`flex items-center justify-center gap-1.5 rounded-xl border py-1.5 transition-all cursor-pointer ${
                            state.activeConsonantId === cons.id
                              ? 'border-[#E2A856] bg-[#E2A856]/25 text-white'
                              : 'border-white/10 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09]'
                          }`}
                        >
                          <span className="font-bold">{cons.symbol}</span>
                          <span className="text-[11px] text-amber-300">
                            {cons.symbol}
                            {vowelShort}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="rounded-xl border border-white/10 bg-[#080C15] p-2.5 text-[11px] text-zinc-300">
                  <strong className="text-white">
                    Слог {activeConsonant.symbol}
                    {vowelShort}:
                  </strong>{' '}
                  {activeConsonant.description}
                </div>

                <div className="space-y-2 border-t border-white/10 pt-2.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-zinc-400">
                    Произнести русскую фразу
                  </div>
                  <textarea
                    id="anatomy-speech-text"
                    name="anatomySpeechText"
                    aria-label="Текст русской фразы для озвучивания"
                    value={speakText}
                    onChange={(e) => setSpeakText(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-white/15 bg-[#080B12] p-2 text-xs text-white outline-none focus:border-[#E2A856]"
                  />
                  <div className="flex flex-wrap gap-1">
                    {SPEAK_SAMPLE_PHRASES.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        onClick={() => setSpeakText(phrase)}
                        className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-zinc-300 hover:text-white cursor-pointer"
                      >
                        {phrase}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1 rounded-lg bg-[#080B12] p-2 font-mono text-[11px]">
                    {phonemeFrames.map((tk, idx) => (
                      <span
                        key={`${tk.ipa}-${idx}`}
                        className={`rounded px-1 ${
                          idx === activeTokenIdx
                            ? 'bg-[#E2A856] text-zinc-950 font-bold'
                            : tk.ipa === '·'
                              ? 'text-zinc-600'
                              : 'text-sky-300'
                        }`}
                      >
                        {tk.ipa}
                      </span>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'slow', label: 'Медленно' },
                        { id: 'normal', label: 'Обычный' },
                        { id: 'fast', label: 'Быстро' },
                      ] as { id: SpeakTempo; label: string }[]
                    ).map((tp) => (
                      <button
                        key={tp.id}
                        type="button"
                        onClick={() => setSpeakTempo(tp.id)}
                        className={`rounded-lg border py-1 text-[10.5px] cursor-pointer ${
                          speakTempo === tp.id
                            ? 'border-[#E2A856] bg-[#E2A856]/20 text-white'
                            : 'border-white/10 bg-white/[0.03] text-zinc-300'
                        }`}
                      >
                        {tp.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSpeak}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition-all cursor-pointer ${
                      isSpeaking
                        ? 'bg-rose-500 text-white hover:bg-rose-400'
                        : 'bg-[#E2A856] text-zinc-950 hover:bg-[#eab86c]'
                    }`}
                  >
                    {isSpeaking ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    <span>{isSpeaking ? 'Остановить' : 'Озвучить фразу'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
          <div className="shrink-0 border-t border-white/5 px-3 py-1.5 text-center text-[10px] text-zinc-500/80">
            3D-модель: BodyParts3D © DBCLS (CC BY-SA 2.1 JP)
          </div>
        </aside>
      </div>
    </div>
  );
}

export default VoiceAnatomyPage;
