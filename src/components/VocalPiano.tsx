import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronUp,
  Maximize2,
  Music,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { VOICE_TYPES } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import {
  getAudioAnalyser,
  playInstrumentSample,
  preloadInstrument,
  type InstrumentType,
} from '../utils/instrumentSampler';
import { HardwareKnob, HardwareLedSwitch } from './PianoHardwareControls';

interface PianoOscilloscopeProps {
  isActive: boolean;
  freqHz: number;
}

/**
 * Real-time studio oscilloscope & harmonic bar meter driven by Web Audio AnalyserNode
 * so the LCD visualizer responds organically to pressed keys and warmup playback.
 */
function PianoOscilloscope({ isActive, freqHz }: PianoOscilloscopeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(isActive);
  activeRef.current = isActive;
  const freqRef = useRef(freqHz);
  freqRef.current = freqHz;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = 132;
    const H = 40;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let timeData = new Uint8Array(64);
    let freqData = new Uint8Array(64);
    let rafId = 0;
    let phase = 0;

    const draw = () => {
      rafId = requestAnimationFrame(draw);
      ctx.clearRect(0, 0, W, H);

      const analyser = getAudioAnalyser();
      let rms = 0;

      if (analyser) {
        if (timeData.length !== analyser.fftSize) {
          timeData = new Uint8Array(analyser.fftSize);
        }
        if (freqData.length !== analyser.frequencyBinCount) {
          freqData = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteTimeDomainData(timeData);
        analyser.getByteFrequencyData(freqData);

        let sumSq = 0;
        for (let i = 0; i < timeData.length; i++) {
          const v = (timeData[i] - 128) / 128;
          sumSq += v * v;
        }
        rms = Math.sqrt(sumSq / timeData.length);
      }

      // 1. Subtle 16-band harmonic bars along bottom
      const bars = 16;
      const barStep = W / bars;
      for (let b = 0; b < bars; b++) {
        let energy = 0;
        if (analyser && rms > 0.002) {
          const bin = Math.min(freqData.length - 1, Math.floor((b / bars) * (freqData.length * 0.65)));
          energy = freqData[bin] / 255;
        } else if (activeRef.current) {
          energy = Math.max(0.06, 0.35 * Math.sin(phase * 1.4 + b * 0.65) + 0.35) * 0.55;
        }
        const barH = Math.max(2, energy * (H - 8));
        ctx.fillStyle = `rgba(226, 168, 86, ${(0.14 + energy * 0.52).toFixed(2)})`;
        ctx.fillRect(b * barStep + 1.5, H - barH - 1, Math.max(2, barStep - 3), barH);
      }

      // 2. Crisp real-time oscilloscope trace
      ctx.beginPath();
      const midY = H * 0.48;
      if (analyser && rms > 0.0025) {
        const samples = timeData.length;
        for (let i = 0; i < samples; i++) {
          const x = (i / (samples - 1)) * W;
          const amp = ((timeData[i] - 128) / 128) * 1.85;
          const y = midY + Math.max(-1, Math.min(1, amp)) * (H * 0.4);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      } else {
        phase += activeRef.current ? 0.24 : 0.04;
        const cycles = Math.max(1.5, Math.min(5, (freqRef.current || 220) / 95));
        const synthAmp = activeRef.current ? H * 0.26 : 1.1;
        for (let i = 0; i <= 48; i++) {
          const tNorm = i / 48;
          const x = tNorm * W;
          const env = Math.sin(tNorm * Math.PI);
          const y = midY + Math.sin(tNorm * Math.PI * 2 * cycles + phase) * synthAmp * env;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
      }

      ctx.strokeStyle = rms > 0.0025 || activeRef.current ? '#FACC15' : 'rgba(226, 168, 86, 0.48)';
      ctx.lineWidth = rms > 0.0025 || activeRef.current ? 1.8 : 1.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="hidden sm:block h-10 w-[132px] shrink-0 rounded-md border border-[#E2A856]/18 bg-[#090806]/90"
    />
  );
}

interface PianoKey {
  note: string;
  labelRu: string;
  sciLabel: string;
  freq: number;
  isBlack: boolean;
}

const INSTRUMENTS: { id: InstrumentType; label: string; shortLabel: string }[] = [
  { id: 'piano', label: 'Акустическое пианино', shortLabel: 'Пианино' },
  { id: 'strings', label: 'Струнные', shortLabel: 'Струнные' },
  { id: 'harpsichord', label: 'Клавесин', shortLabel: 'Клавесин' },
  { id: 'organ', label: 'Орган', shortLabel: 'Орган' },
];

const PIANO_KEYS_HIGH: PianoKey[] = [
  { note: 'C4', labelRu: 'До', sciLabel: 'c1', freq: 261.63, isBlack: false },
  { note: 'C#4', labelRu: 'До♯', sciLabel: 'c#1', freq: 277.18, isBlack: true },
  { note: 'D4', labelRu: 'Ре', sciLabel: 'd1', freq: 293.66, isBlack: false },
  { note: 'D#4', labelRu: 'Ми♭', sciLabel: 'eb1', freq: 311.13, isBlack: true },
  { note: 'E4', labelRu: 'Ми', sciLabel: 'e1', freq: 329.63, isBlack: false },
  { note: 'F4', labelRu: 'Фа', sciLabel: 'f1', freq: 349.23, isBlack: false },
  { note: 'F#4', labelRu: 'Фа♯', sciLabel: 'f#1', freq: 369.99, isBlack: true },
  { note: 'G4', labelRu: 'Соль', sciLabel: 'g1', freq: 392.0, isBlack: false },
  { note: 'G#4', labelRu: 'Соль♯', sciLabel: 'g#1', freq: 415.3, isBlack: true },
  { note: 'A4', labelRu: 'Ля', sciLabel: 'a1', freq: 440.0, isBlack: false },
  { note: 'A#4', labelRu: 'Си♭', sciLabel: 'bb1', freq: 466.16, isBlack: true },
  { note: 'B4', labelRu: 'Си', sciLabel: 'h1', freq: 493.88, isBlack: false },
  { note: 'C5', labelRu: 'До', sciLabel: 'c2', freq: 523.25, isBlack: false },
];

const PIANO_KEYS_LOW: PianoKey[] = [
  { note: 'F2', labelRu: 'Фа', sciLabel: 'F', freq: 87.31, isBlack: false },
  { note: 'F#2', labelRu: 'Фа♯', sciLabel: 'F#', freq: 92.5, isBlack: true },
  { note: 'G2', labelRu: 'Соль', sciLabel: 'G', freq: 98.0, isBlack: false },
  { note: 'G#2', labelRu: 'Соль♯', sciLabel: 'G#', freq: 103.83, isBlack: true },
  { note: 'A2', labelRu: 'Ля', sciLabel: 'A', freq: 110.0, isBlack: false },
  { note: 'A#2', labelRu: 'Си♭', sciLabel: 'B', freq: 116.54, isBlack: true },
  { note: 'B2', labelRu: 'Си', sciLabel: 'H', freq: 123.47, isBlack: false },
  { note: 'C3', labelRu: 'До', sciLabel: 'c', freq: 130.81, isBlack: false },
  { note: 'C#3', labelRu: 'До♯', sciLabel: 'c#', freq: 138.59, isBlack: true },
  { note: 'D3', labelRu: 'Ре', sciLabel: 'd', freq: 146.83, isBlack: false },
  { note: 'D#3', labelRu: 'Ми♭', sciLabel: 'eb', freq: 155.56, isBlack: true },
  { note: 'E3', labelRu: 'Ми', sciLabel: 'e', freq: 164.81, isBlack: false },
  { note: 'F3', labelRu: 'Фа', sciLabel: 'f', freq: 174.61, isBlack: false },
  { note: 'G3', labelRu: 'Соль', sciLabel: 'g', freq: 196.0, isBlack: false },
  { note: 'A3', labelRu: 'Ля', sciLabel: 'a', freq: 220.0, isBlack: false },
];

// 10 classic 5-note sequences + 5 extended 7-note sequences (High Register c1-c2)
const WARMUP_PATTERNS_HIGH: string[][] = [
  ['C4', 'E4', 'G4', 'E4', 'C4'],
  ['C4', 'D4', 'E4', 'F4', 'G4'],
  ['G4', 'F4', 'E4', 'D4', 'C4'],
  ['C4', 'F4', 'A4', 'F4', 'C4'],
  ['D4', 'F#4', 'A4', 'F#4', 'D4'],
  ['E4', 'G#4', 'B4', 'G#4', 'E4'],
  ['C4', 'E4', 'C4', 'G4', 'C4'],
  ['F4', 'A4', 'C5', 'A4', 'F4'],
  ['A4', 'G4', 'E4', 'D4', 'C4'],
  ['C4', 'D4', 'F4', 'G4', 'A4'],
  ['C4', 'D4', 'E4', 'F4', 'G4', 'F4', 'E4'],
  ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'C4'],
  ['D4', 'E4', 'F#4', 'A4', 'F#4', 'E4', 'D4'],
  ['G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4'],
  ['C4', 'E4', 'F4', 'G4', 'A4', 'G4', 'C4'],
];

// 10 classic 5-note sequences + 5 extended 7-note sequences (Low Register F-a)
const WARMUP_PATTERNS_LOW: string[][] = [
  ['F2', 'A2', 'C3', 'A2', 'F2'],
  ['A2', 'B2', 'C3', 'D3', 'E3'],
  ['E3', 'D3', 'C3', 'B2', 'A2'],
  ['G2', 'B2', 'D3', 'B2', 'G2'],
  ['C3', 'E3', 'G3', 'E3', 'C3'],
  ['F2', 'G2', 'A2', 'C3', 'D3'],
  ['A2', 'C#3', 'E3', 'C#3', 'A2'],
  ['D3', 'F3', 'A3', 'F3', 'D3'],
  ['G2', 'C3', 'E3', 'C3', 'G2'],
  ['A2', 'C3', 'D3', 'E3', 'A3'],
  ['F2', 'G2', 'A2', 'C3', 'D3', 'C3', 'A2'],
  ['A2', 'C#3', 'E3', 'A3', 'E3', 'C#3', 'A2'],
  ['C3', 'D3', 'E3', 'F3', 'G3', 'F3', 'C3'],
  ['G2', 'A2', 'B2', 'D3', 'B2', 'A2', 'G2'],
  ['A2', 'B2', 'C3', 'E3', 'G3', 'E3', 'A2'],
];

const SHORT_VOICE_NAMES: Record<string, string> = {
  Сопрано: 'Сопр',
  Меццо: 'Меццо',
  Контральто: 'Контр',
  Тенор: 'Тенор',
  Баритон: 'Барит',
  Бас: 'Бас',
};

type ChallengePhase = 'idle' | 'demo' | 'practice' | 'completed';
type PatternLengthFilter = 'all' | '5' | '7';

export function VocalPiano() {
  const { ref, isVisible } = useReveal({ threshold: 0.08 });
  const [registerMode, setRegisterMode] = useState<'high' | 'low'>('high');
  const [instrument, setInstrument] = useState<InstrumentType>('piano');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('mezzo');
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [lastKeyInfo, setLastKeyInfo] = useState<PianoKey | null>(null);

  // Secondary synth rack state (accessible in the slide-up drawer)
  const [rackOpen, setRackOpen] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [transpose, setTranspose] = useState(0);
  const [warmupBpm, setWarmupBpm] = useState(70);
  const [patternLenFilter, setPatternLenFilter] = useState<PatternLengthFilter>('all');
  const [showScaleDots, setShowScaleDots] = useState(true);

  const [phase, setPhase] = useState<ChallengePhase>('idle');
  const [patternIdx, setPatternIdx] = useState<number>(0);
  const [demoStepIdx, setDemoStepIdx] = useState<number>(-1);
  const [userStepIdx, setUserStepIdx] = useState<number>(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const warmupTimersRef = useRef<number[]>([]);
  const activeTimeoutRef = useRef<number>(0);

  useEffect(() => {
    if (!isModalOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevOverscroll = document.documentElement.style.overscrollBehavior;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    document.documentElement.style.overscrollBehavior = 'none';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.documentElement.style.overscrollBehavior = prevOverscroll;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen]);

  const keys = registerMode === 'high' ? PIANO_KEYS_HIGH : PIANO_KEYS_LOW;
  const whiteKeys = useMemo(() => keys.filter((k) => !k.isBlack), [keys]);

  const patterns = useMemo(() => {
    const base = registerMode === 'high' ? WARMUP_PATTERNS_HIGH : WARMUP_PATTERNS_LOW;
    if (patternLenFilter === '5') return base.filter((seq) => seq.length === 5);
    if (patternLenFilter === '7') return base.filter((seq) => seq.length === 7);
    return base;
  }, [registerMode, patternLenFilter]);

  const activeSequenceNotes = patterns[patternIdx % patterns.length];
  const selectedProfile = VOICE_TYPES.find((v) => v.id === selectedProfileId) ?? VOICE_TYPES[1];
  const selectedProfileIdx = Math.max(
    0,
    VOICE_TYPES.findIndex((v) => v.id === selectedProfileId)
  );
  const activeInstrumentIdx = Math.max(
    0,
    INSTRUMENTS.findIndex((i) => i.id === instrument)
  );
  const activeInstrumentMeta = INSTRUMENTS[activeInstrumentIdx] ?? INSTRUMENTS[0];

  const getTransposedFreq = useCallback(
    (baseFreq: number) => baseFreq * Math.pow(2, transpose / 12),
    [transpose]
  );

  const keyLookup = useCallback(
    (noteCode: string) => keys.find((k) => k.note === noteCode),
    [keys]
  );

  useEffect(() => {
    if (!isVisible) return;
    preloadInstrument(instrument).catch(() => {});
  }, [isVisible, instrument]);

  const clearTimers = useCallback(() => {
    warmupTimersRef.current.forEach((id) => window.clearTimeout(id));
    warmupTimersRef.current = [];
  }, []);

  const resetWarmup = useCallback(() => {
    clearTimers();
    setPhase('idle');
    setDemoStepIdx(-1);
    setUserStepIdx(0);
    setWrongFlash(false);
  }, [clearTimers]);

  const triggerKeyVisual = useCallback((noteCode: string, highlightMs = 680) => {
    if (activeTimeoutRef.current) {
      window.clearTimeout(activeTimeoutRef.current);
    }
    setActiveNote(noteCode);
    activeTimeoutRef.current = window.setTimeout(() => {
      setActiveNote((prev) => (prev === noteCode ? null : prev));
    }, highlightMs);
  }, []);

  const handleUserPressKey = useCallback(
    (key: PianoKey) => {
      playInstrumentSample(getTransposedFreq(key.freq), instrument, 1.5, volume).catch(() => {});
      setLastKeyInfo(key);
      triggerKeyVisual(key.note, 460);

      if (phase === 'practice') {
        const expectedNote = activeSequenceNotes[userStepIdx];
        if (key.note === expectedNote) {
          const nextStep = userStepIdx + 1;
          setUserStepIdx(nextStep);
          setWrongFlash(false);
          if (nextStep >= activeSequenceNotes.length) {
            setPhase('completed');
          }
        } else {
          setWrongFlash(true);
          window.setTimeout(() => setWrongFlash(false), 380);
        }
      }
    },
    [
      getTransposedFreq,
      instrument,
      volume,
      phase,
      activeSequenceNotes,
      userStepIdx,
      triggerKeyVisual,
    ]
  );

  const startDemoSequence = useCallback(
    async (seqIndex: number) => {
      await preloadInstrument(instrument).catch(() => {});
      clearTimers();

      const seq = patterns[seqIndex % patterns.length];
      setPatternIdx(seqIndex % patterns.length);
      setPhase('demo');
      setDemoStepIdx(-1);
      setUserStepIdx(0);
      setWrongFlash(false);

      const noteStepMs = Math.round(60000 / Math.max(48, Math.min(125, warmupBpm)));
      seq.forEach((noteCode, idx) => {
        const targetKey = keys.find((k) => k.note === noteCode);
        if (!targetKey) return;
        const timer = window.setTimeout(() => {
          setDemoStepIdx(idx);
          setLastKeyInfo(targetKey);
          playInstrumentSample(
            getTransposedFreq(targetKey.freq),
            instrument,
            Math.max(0.75, (noteStepMs / 1000) * 1.45),
            volume
          ).catch(() => {});
          triggerKeyVisual(targetKey.note, Math.max(380, noteStepMs - 80));

          if (idx === seq.length - 1) {
            const switchTimer = window.setTimeout(() => {
              setDemoStepIdx(-1);
              setPhase('practice');
            }, noteStepMs + 60);
            warmupTimersRef.current.push(switchTimer);
          }
        }, 220 + idx * noteStepMs);
        warmupTimersRef.current.push(timer);
      });
    },
    [
      clearTimers,
      instrument,
      keys,
      patterns,
      warmupBpm,
      volume,
      getTransposedFreq,
      triggerKeyVisual,
    ]
  );

  const playWarmupChallenge = () => {
    const nextIdx =
      patterns.length > 1
        ? (patternIdx + 1 + Math.floor(Math.random() * (patterns.length - 1))) % patterns.length
        : 0;
    startDemoSequence(nextIdx);
  };

  const replayCurrentWarmup = () => {
    startDemoSequence(patternIdx);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (activeTimeoutRef.current) window.clearTimeout(activeTimeoutRef.current);
    };
  }, [clearTimers]);

  const handleSelectVoiceProfile = (id: string, gender: 'female' | 'male') => {
    setSelectedProfileId(id);
    const nextReg = gender === 'male' ? 'low' : 'high';
    if (nextReg !== registerMode) {
      setRegisterMode(nextReg);
      resetWarmup();
    }
  };

  const handleProfileIndexChange = (idx: number) => {
    const clamped = Math.max(0, Math.min(VOICE_TYPES.length - 1, idx));
    const target = VOICE_TYPES[clamped];
    if (target) {
      handleSelectVoiceProfile(target.id, target.gender);
    }
  };

  const handleSwitchRegister = (mode: 'high' | 'low') => {
    if (mode !== registerMode) {
      setRegisterMode(mode);
      resetWarmup();
    }
  };

  const handleResetControls = () => {
    setVolume(0.8);
    setTranspose(0);
    setWarmupBpm(70);
    setPatternLenFilter('all');
    setShowScaleDots(true);
    resetWarmup();
  };

  const voiceSteps = useMemo(
    () =>
      VOICE_TYPES.slice(0, 6).map((vt, idx) => ({
        value: idx,
        label: SHORT_VOICE_NAMES[vt.name] ?? vt.name.slice(0, 5),
      })),
    []
  );

  const instrumentSteps = useMemo(
    () =>
      INSTRUMENTS.map((inst, idx) => ({
        value: idx,
        label: inst.shortLabel,
      })),
    []
  );

  // Clean upward drawer content (styled like hardware VST upper rack)
  const renderRackDrawer = (inModal: boolean) => (
    <div
      aria-hidden={!rackOpen}
      className={
        inModal
          ? `overflow-hidden border-b border-[#2B2723] bg-[#141311] transition-all duration-200 ${
              rackOpen ? 'max-h-[260px] opacity-100' : 'max-h-0 border-b-0 opacity-0'
            }`
          : `absolute bottom-full left-0 right-0 z-30 mb-2.5 origin-bottom transition-all duration-200 ${
              rackOpen
                ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none translate-y-2 scale-[0.98] opacity-0'
            }`
      }
    >
      <div className="rounded-xl border border-[#35302A] bg-gradient-to-b from-[#1E1B18] to-[#141311] p-3 sm:p-3.5 text-zinc-200 shadow-[0_-12px_36px_rgba(0,0,0,0.65)]">
        <div
          className={`mb-2.5 flex items-center justify-between border-b border-[#2C2823] pb-1.5 ${
            inModal ? 'pr-10' : ''
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-[2px] bg-[#E2A856] shadow-[0_0_6px_#E2A856]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-300">
              RACK · Тонкая настройка и пресеты
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetControls}
              className="inline-flex items-center gap-1 rounded border border-[#332E28] bg-[#181614] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 hover:border-[#E2A856]/55 hover:text-[#E2A856] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Сброс</span>
            </button>
            <button
              type="button"
              onClick={() => setRackOpen(false)}
              aria-label="Скрыть верхнюю панель"
              className="inline-flex h-6 w-6 items-center justify-center rounded border border-[#332E28] bg-[#181614] text-zinc-400 hover:text-white cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[1.3fr_auto_1fr]">
          {/* Section A: Quick Voice & Instrument Pads */}
          <div className="space-y-2 rounded-lg border border-[#2B2723] bg-[#0F0E0D] p-2.5">
            <div>
              <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Профиль голоса
              </div>
              <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
                {VOICE_TYPES.slice(0, 6).map((vt, idx) => {
                  const active = idx === selectedProfileIdx;
                  return (
                    <HardwareLedSwitch
                      key={vt.id}
                      label={SHORT_VOICE_NAMES[vt.name] ?? vt.name.slice(0, 5)}
                      active={active}
                      onClick={() => handleProfileIndexChange(idx)}
                      title={`${vt.name} (${vt.rangeLabel})`}
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Тембр инструмента
              </div>
              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
                {INSTRUMENTS.map((inst) => (
                  <HardwareLedSwitch
                    key={inst.id}
                    label={inst.shortLabel}
                    active={instrument === inst.id}
                    onClick={() => setInstrument(inst.id)}
                    title={inst.label}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Section B: Tempo & Transpose Knobs */}
          <div className="flex items-center justify-around gap-4 rounded-lg border border-[#2B2723] bg-[#0F0E0D] px-4 py-2">
            <HardwareKnob
              label="ТЕМП"
              valueText={`${warmupBpm} BPM`}
              value={warmupBpm}
              min={52}
              max={116}
              step={2}
              onChange={setWarmupBpm}
              size={44}
            />
            <HardwareKnob
              label="СДВИГ"
              valueText={transpose > 0 ? `+${transpose}` : `${transpose}`}
              value={transpose}
              min={-3}
              max={3}
              step={1}
              steps={[-3, -2, -1, 0, 1, 2, 3].map((v) => ({
                value: v,
                label: v > 0 ? `+${v}` : `${v}`,
              }))}
              onChange={setTranspose}
              size={44}
            />
          </div>

          {/* Section C: Warmup Pattern Length & Keyboard Scale Guide */}
          <div className="flex flex-col justify-between gap-2 rounded-lg border border-[#2B2723] bg-[#0F0E0D] p-2.5">
            <div>
              <div className="mb-1 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Длина распевки ({patterns.length})
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'all', label: 'Все' },
                    { id: '5', label: '5 нот' },
                    { id: '7', label: '7 нот' },
                  ] as const
                ).map((opt) => (
                  <HardwareLedSwitch
                    key={opt.id}
                    label={opt.label}
                    active={patternLenFilter === opt.id}
                    onClick={() => {
                      setPatternLenFilter(opt.id);
                      setPatternIdx(0);
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Метки нот голоса
              </span>
              <HardwareLedSwitch
                label={showScaleDots ? 'ВКЛ' : 'ВЫКЛ'}
                active={showScaleDots}
                onClick={() => setShowScaleDots((v) => !v)}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPianoConsole = (inModal: boolean) => (
    <div
      className={`relative rounded-xl border border-[#342F29] bg-[#151412] text-zinc-100 shadow-2xl ${
        inModal ? 'flex min-h-0 flex-1 flex-col' : 'mt-6'
      }`}
    >
      {/* Upward Slide-Out Hardware Rack Drawer */}
      {renderRackDrawer(inModal)}

      {/* MAIN HARDWARE CONSOLE: Left Knobs | CENTERED LCD SCREEN | Right Tone/Warmup/Rack */}
      <div
        className={`border-b border-[#2C2823] bg-gradient-to-b from-[#1E1C19] to-[#151412] ${
          inModal
            ? 'rounded-t-xl px-2.5 py-2 pr-11 sm:px-3.5 sm:py-2.5 sm:pr-12'
            : 'rounded-t-xl px-3.5 py-3 sm:px-4 sm:py-3.5'
        }`}
      >
        <div className="flex flex-col gap-3 md:grid md:grid-cols-[auto_1fr_auto] md:items-center md:gap-3.5 lg:gap-4">
          {/* LEFT SECTION: 2 Compact VST Knobs (Голос + Громкость) + Octave Rocker */}
          <div className="flex items-center justify-center gap-3 rounded-lg border border-[#2B2723] bg-[#11100F] px-3 py-2 shadow-inner">
            <HardwareKnob
              label="ГОЛОС"
              valueText={voiceSteps[selectedProfileIdx]?.label ?? 'Меццо'}
              value={selectedProfileIdx}
              min={0}
              max={voiceSteps.length - 1}
              step={1}
              steps={voiceSteps}
              onChange={(v) => handleProfileIndexChange(Math.round(v))}
              size={44}
            />

            <HardwareKnob
              label="ГРОМК."
              valueText={`${Math.round(volume * 100)}%`}
              value={Math.round(volume * 100)}
              min={15}
              max={100}
              step={1}
              onChange={(v) => setVolume(v / 100)}
              size={44}
            />

            <div className="h-10 w-px bg-[#2B2723]" />

            <div className="flex flex-col items-center gap-1">
              <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                ОКТАВА
              </span>
              <button
                type="button"
                onClick={() => handleSwitchRegister(registerMode === 'high' ? 'low' : 'high')}
                title="Переключить регистр клавиатуры"
                className="flex h-[38px] w-12 flex-col items-center justify-center rounded-md border border-[#38332C] bg-[#181614] font-mono text-center transition-colors hover:border-[#E2A856]/60 cursor-pointer"
              >
                <span className="text-[8px] font-bold uppercase leading-none text-zinc-500">
                  {registerMode === 'high' ? 'ВЫС' : 'НИЗ'}
                </span>
                <span className="mt-0.5 text-[10.5px] font-bold leading-none text-[#E2A856]">
                  {registerMode === 'high' ? 'c1-c2' : 'F-a'}
                </span>
              </button>
            </div>
          </div>

          {/* CENTER SCREEN (Strictly Centered VST Oscilloscope & Warmup Sequencer Display) */}
          <div
            className="relative flex min-h-[96px] sm:min-h-[104px] w-full flex-col justify-between overflow-hidden rounded-lg border border-[#3B342B] bg-[#0D0B09] px-3.5 py-2.5 shadow-[inset_0_2px_16px_rgba(0,0,0,0.95)] font-mono"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(226,168,86,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,168,86,0.045) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {/* Top LCD Micro Status Bar */}
            <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#E2A856]/20 pb-1 text-[10.5px] sm:text-xs">
              <div className="flex items-center gap-2 truncate">
                <span
                  className={`h-2 w-2 rounded-[2px] ${
                    activeNote || phase === 'demo'
                      ? 'bg-[#FACC15] shadow-[0_0_8px_#FACC15]'
                      : 'bg-[#E2A856]/55'
                  }`}
                />
                <span className="font-bold uppercase tracking-wider text-zinc-200">
                  {activeInstrumentMeta.shortLabel}
                </span>
                <span className="text-zinc-600">/</span>
                <span className="font-semibold text-[#E2A856]">{selectedProfile.name}</span>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[10px] text-zinc-400">
                {transpose !== 0 && (
                  <span className="rounded bg-[#E2A856]/18 px-1.5 py-0.5 font-bold text-[#FDE68A]">
                    {transpose > 0 ? `+${transpose}` : transpose} ст
                  </span>
                )}
                <span>{warmupBpm} BPM</span>
              </div>
            </div>

            {/* Main Centered Readout + VST Acoustic Curve */}
            <div className="relative z-10 flex flex-1 items-center justify-between gap-3 pt-1.5">
              {phase === 'idle' ? (
                <>
                  <div className="flex items-baseline gap-2.5 truncate">
                    {lastKeyInfo ? (
                      <>
                        <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FACC15]">
                          {lastKeyInfo.labelRu}
                        </span>
                        <span className="text-sm sm:text-base font-bold text-zinc-300">
                          ({lastKeyInfo.sciLabel})
                        </span>
                        <span className="text-xs sm:text-sm font-semibold text-[#E2A856]/85">
                          {Math.round(getTransposedFreq(lastKeyInfo.freq))} Гц
                        </span>
                      </>
                    ) : (
                      <span className="text-xs sm:text-sm font-medium text-zinc-400">
                        Нажмите клавишу или «▶ Распевка»
                      </span>
                    )}
                  </div>

                  {/* Live Web Audio Oscilloscope & Harmonic Visualizer */}
                  <PianoOscilloscope
                    isActive={Boolean(activeNote)}
                    freqHz={lastKeyInfo ? getTransposedFreq(lastKeyInfo.freq) : 220}
                  />
                </>
              ) : (
                <div className="flex w-full items-center gap-2.5">
                  <div className="hidden sm:flex shrink-0 flex-col leading-tight">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
                      {phase === 'demo'
                        ? 'СЛУШАЙТЕ'
                        : phase === 'completed'
                          ? 'БРАВО!'
                          : 'ПОЙТЕ / ЖМИТЕ'}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-300">
                      {phase === 'completed'
                        ? `${activeSequenceNotes.length}/${activeSequenceNotes.length} OK`
                        : phase === 'practice'
                          ? `${userStepIdx}/${activeSequenceNotes.length}`
                          : `${demoStepIdx + 1}/${activeSequenceNotes.length}`}
                    </span>
                  </div>

                  {/* Horizontal Warmup Step Matrix */}
                  <div
                    className="grid flex-1 gap-1"
                    style={{
                      gridTemplateColumns: `repeat(${activeSequenceNotes.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {activeSequenceNotes.map((noteCode, idx) => {
                      const k = keyLookup(noteCode);
                      const isMatched =
                        phase === 'completed' || (phase === 'practice' && idx < userStepIdx);
                      const isDemoActive = phase === 'demo' && idx === demoStepIdx;
                      const isCurrentTarget = phase === 'practice' && idx === userStepIdx;

                      return (
                        <div
                          key={`${noteCode}-${idx}`}
                          className={`flex flex-col items-center justify-center rounded border py-1 text-center transition-all duration-150 ${
                            isMatched
                              ? 'border-[#E2A856] bg-[#E2A856]/22 text-[#FEF3C7]'
                              : isDemoActive
                                ? 'scale-105 border-[#FACC15] bg-[#FACC15]/28 text-white shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                                : isCurrentTarget
                                  ? `border-[#D97706] bg-[#D97706]/20 text-amber-200 ${
                                      wrongFlash ? 'animate-pulse border-rose-500 text-rose-400' : ''
                                    }`
                                  : 'border-[#2A2622] bg-[#141210] text-zinc-500'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-0.5">
                            {isMatched && <Check className="h-3 w-3 shrink-0" />}
                            <span className="text-xs sm:text-sm font-bold leading-none">
                              {k?.labelRu ?? noteCode}
                            </span>
                          </div>
                          <span className="mt-0.5 text-[9px] opacity-85">
                            {k?.sciLabel ?? ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SECTION: 1 Tone Knob + Start Warmup Trigger + Slide-Up Rack Button */}
          <div className="flex items-center justify-center gap-3 rounded-lg border border-[#2B2723] bg-[#11100F] px-3 py-2 shadow-inner">
            <HardwareKnob
              label="ТЕМБР"
              valueText={activeInstrumentMeta.shortLabel}
              value={activeInstrumentIdx}
              min={0}
              max={INSTRUMENTS.length - 1}
              step={1}
              steps={instrumentSteps}
              onChange={(v) => {
                const idx = Math.max(0, Math.min(INSTRUMENTS.length - 1, Math.round(v)));
                setInstrument(INSTRUMENTS[idx].id);
              }}
              size={44}
            />

            <div className="h-10 w-px bg-[#2B2723]" />

            <div className="flex items-center gap-1.5">
              {phase !== 'idle' && (
                <button
                  type="button"
                  onClick={replayCurrentWarmup}
                  disabled={phase === 'demo'}
                  title="Повторить распевку"
                  aria-label="Повторить распевку"
                  className="inline-flex h-[54px] w-8 items-center justify-center rounded-md border border-[#38332C] bg-[#1A1714] text-[#E2A856] transition-colors hover:border-[#E2A856]/65 disabled:opacity-45 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={playWarmupChallenge}
                disabled={phase === 'demo'}
                className="inline-flex h-[54px] flex-col items-center justify-center gap-1 rounded-md border border-[#E2A856]/65 bg-gradient-to-b from-[#3B2E1E] to-[#261D12] px-3 text-[11px] font-bold uppercase tracking-wider text-[#FEF3C7] shadow-[0_0_12px_rgba(226,168,86,0.22)] transition-all hover:border-[#FACC15] hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 fill-[#FACC15] text-[#FACC15]" />
                <span>{phase === 'demo' ? 'Играет' : phase === 'idle' ? 'Распевка' : 'Другая'}</span>
              </button>

              <button
                type="button"
                onClick={() => setRackOpen((v) => !v)}
                aria-expanded={rackOpen}
                title="Открыть / скрыть верхнее меню настроек"
                className={`inline-flex h-[54px] flex-col items-center justify-center gap-1 rounded-md border px-2.5 text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  rackOpen
                    ? 'border-[#E2A856] bg-[#2D2418] text-[#FEF3C7]'
                    : 'border-[#332E28] bg-[#181614] text-zinc-300 hover:border-[#4D4438] hover:text-white'
                }`}
              >
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    rackOpen ? 'rotate-180 text-[#FACC15]' : 'text-zinc-400'
                  }`}
                />
                <span>Пульт</span>
              </button>

              {!inModal && (
                <button
                  type="button"
                  onClick={() => setIsModalOpen(true)}
                  title="На весь экран"
                  aria-label="Открыть пианино на весь экран"
                  className="inline-flex h-[54px] w-8 items-center justify-center rounded-md border border-[#332E28] bg-[#181614] text-zinc-300 transition-colors hover:border-[#E2A856]/65 hover:text-[#E2A856] cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Slim VST Parameter Status Strip Directly Above Keys */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black bg-[#0E0D0C] px-3.5 py-1.5 font-mono text-[10px] text-zinc-400">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            ГОЛОС: <strong className="text-[#E2A856]">{selectedProfile.name.toUpperCase()}</strong>
          </span>
          <span className="hidden sm:inline text-zinc-600">|</span>
          <span className="hidden sm:inline">
            ДИАПАЗОН: <strong className="text-zinc-200">{selectedProfile.rangeLabel}</strong>
          </span>
          <span className="hidden md:inline text-zinc-600">|</span>
          <span className="hidden md:inline">
            ТРАНСПОЗ: <strong className="text-zinc-200">{transpose > 0 ? `+${transpose}` : transpose}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2">
          <HardwareLedSwitch
            label="Ноты голоса"
            active={showScaleDots}
            onClick={() => setShowScaleDots((v) => !v)}
          />
          <button
            type="button"
            onClick={() => setRackOpen((v) => !v)}
            className="hidden sm:inline-flex items-center gap-1 rounded border border-[#2B2723] bg-[#171513] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400 hover:border-[#E2A856]/55 hover:text-[#E2A856] cursor-pointer"
          >
            <SlidersHorizontal className="h-3 w-3" />
            <span>{rackOpen ? 'Скрыть пульт' : 'Все параметры'}</span>
          </button>
        </div>
      </div>

      {/* Clean Contrast Piano Keyboard Directly Under Parameter Rail (origin-top prevents top gaps on press) */}
      <div
        className={`relative ${inModal ? 'flex-1 min-h-[145px] touch-pan-x' : ''} overflow-x-auto rounded-b-xl bg-[#090807] p-1.5 sm:p-2 custom-scrollbar`}
      >
        <div
          className={`relative flex w-full select-none ${
            inModal ? 'h-full min-h-[155px] min-w-0' : 'h-56 sm:h-68 min-w-[560px]'
          }`}
        >
          {whiteKeys.map((wKey) => {
            const isPressed = activeNote === wKey.note;
            const isHighlighted = showScaleDots && selectedProfile.pianoNotes.includes(wKey.note);

            const wIdx = keys.findIndex((k) => k.note === wKey.note);
            const nextKey = keys[wIdx + 1];
            const hasBlackAfter = nextKey && nextKey.isBlack;

            return (
              <div key={wKey.note} className="relative flex-1">
                <button
                  type="button"
                  onPointerDown={() => handleUserPressKey(wKey)}
                  aria-label={`Нота ${wKey.labelRu} (${wKey.sciLabel})`}
                  className={`group relative flex h-full w-[calc(100%-3px)] origin-top flex-col items-center justify-end rounded-b-lg pb-2 sm:pb-3 transition-[transform,background-color,border-color,box-shadow] duration-100 cursor-pointer ${
                    isPressed
                      ? 'scale-y-[0.992] border-b-[2px] border-[#B45309] bg-gradient-to-b from-[#FEF9C3] via-[#FDE68A] to-[#E2A856] text-zinc-950 shadow-[inset_0_4px_10px_rgba(180,83,9,0.28),0_0_24px_rgba(226,168,86,0.75)] z-10'
                      : isHighlighted
                        ? 'border-b-[5px] border-[#D9B675] bg-gradient-to-b from-[#FDFBF6] to-[#FAF0D7] text-zinc-900 hover:to-[#F6E4BD]'
                        : 'border-b-[5px] border-zinc-300 bg-[#FAF7F2] text-zinc-800 hover:bg-white'
                  }`}
                >
                  {isHighlighted && !isPressed && (
                    <span className="mb-1 h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-[2px] bg-[#D97706] shadow-[0_0_5px_rgba(217,119,6,0.65)]" />
                  )}
                  <span className="text-[11px] sm:text-base font-extrabold leading-none tracking-tight">
                    {wKey.labelRu}
                  </span>
                  <span className="mt-0.5 text-[9px] sm:text-xs font-semibold text-zinc-500">
                    {wKey.sciLabel}
                  </span>
                </button>

                {hasBlackAfter && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      handleUserPressKey(nextKey);
                    }}
                    aria-label={`Нота ${nextKey.labelRu} (${nextKey.sciLabel})`}
                    className={`absolute -right-[32%] top-0 z-20 flex h-[58%] w-[62%] origin-top flex-col items-center justify-end rounded-b-md pb-1.5 sm:pb-2 transition-[transform,background-color,border-color,box-shadow] duration-100 cursor-pointer ${
                      activeNote === nextKey.note
                        ? 'scale-y-[0.985] border-b-[2px] border-[#92400E] bg-gradient-to-b from-[#FDE68A] to-[#D97706] text-zinc-950 shadow-[inset_0_3px_8px_rgba(120,53,15,0.35),0_0_20px_rgba(245,158,11,0.85)]'
                        : 'border-b-[4px] border-black bg-[#1A1816] text-zinc-200 hover:bg-[#27231F]'
                    }`}
                  >
                    <span className="text-[9px] sm:text-xs font-bold leading-none">
                      {nextKey.labelRu}
                    </span>
                    <span className="mt-0.5 text-[8px] sm:text-[10px] opacity-70">
                      {nextKey.sciLabel}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const pianoModal =
    isModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Вокальное пианино — полноэкранный режим"
            className="fixed inset-0 z-[100] flex touch-none items-center justify-center overflow-hidden overscroll-none bg-black/90 p-1.5 backdrop-blur-md sm:p-4"
          >
            <div className="animate-modal-enter relative flex h-[97dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#38332C] bg-[#121110] p-1.5 shadow-2xl sm:h-auto sm:max-h-[95dvh] sm:rounded-2xl sm:p-3">
              <div className="absolute right-2.5 top-2.5 z-30 flex items-center gap-1.5">
                <div className="hidden max-sm:portrait:flex items-center gap-1 rounded-full bg-[#E2A856]/20 px-2.5 py-1 text-[10px] font-semibold text-[#FEF3C7] backdrop-blur-sm">
                  <RotateCw className="h-3 w-3 shrink-0" />
                  <span>Поверните экран</span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  aria-label="Закрыть пианино"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white backdrop-blur-sm transition-colors hover:border-[#E2A856] hover:text-[#E2A856] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderPianoConsole(true)}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section id="vocal-piano" className="relative z-20 py-14 sm:py-20 lg:py-24">
      <div ref={ref} className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`reveal-scale relative rounded-3xl border border-zinc-900/10 bg-[#F2EDE6]/92 p-5 dark:border-white/10 dark:bg-[#16151C]/95 sm:p-8 lg:p-10 ${
            isVisible ? 'is-visible' : ''
          }`}
        >
          {/* Section Header */}
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
              <Music className="h-3.5 w-3.5" />
              Интерактивный тренажёр слуха
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold leading-tight text-zinc-900 dark:text-[#F5F3EF] sm:text-4xl">
              Вокальное пианино для распевки и настройки слуха
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300 sm:text-base">
              Выберите свой тип голоса и тембр, крутите ручки пульта и пойте распевки под живой аккомпанемент — верхний пульт раскроет тонкие настройки темпа и транспозиции.
            </p>
          </div>

          {/* Mobile Compact Launcher Card */}
          <div className="mt-5 md:hidden">
            <div className="rounded-2xl border border-[#B45309]/25 bg-[#FAF8F5]/90 p-4 dark:border-[#E2A856]/25 dark:bg-[#0D0C10]/85">
              <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
                Пианино открывается в отдельном полноэкранном окне — в горизонтальном положении телефона все клавиши и управление помещаются целиком.
              </p>
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="btn-sheen mt-3.5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#B45309] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#F3C884] cursor-pointer"
              >
                <Maximize2 className="h-4 w-4" />
                <span>Открыть вокальное пианино</span>
              </button>
            </div>
          </div>

          {/* Desktop / Tablet Embedded Piano (overflow stays visible so rack slides upward cleanly!) */}
          <div className="relative hidden md:block">{renderPianoConsole(false)}</div>
        </div>
      </div>

      {pianoModal}
    </section>
  );
}
