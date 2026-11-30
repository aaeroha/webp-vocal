import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import {
  INITIAL_APPARATUS_STATE,
  VOCAL_MODE_PRESETS,
  VOWEL_PRESETS,
} from './constants';
import { ControlPanel } from './ControlPanel';
import { FormantSynth } from './FormantSynth';
import type {
  CameraPreset,
  ViewMode,
  VocalApparatusState,
  VowelId,
} from './types';
import { VocalFoldsPiP } from './VocalFoldsPiP';
import { VocalScene3D } from './VocalScene3D';

/**
 * Isolated Variant 2 ("Голосовой аппарат 3D"):
 * Complete upper vocal tract + lower respiratory tract (lungs, trachea, diaphragm),
 * top-down stroboscopy PiP overlay, real-time sliders, and Web Audio formant synthesis.
 */
export function VocalApparatusV2() {
  const [state, setState] = useState<VocalApparatusState>(INITIAL_APPARATUS_STATE);
  const [viewMode, setViewMode] = useState<ViewMode>('atlas');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('general');
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);

  const synthRef = useRef<FormantSynth | null>(null);

  useEffect(() => {
    const synth = new FormantSynth();
    synthRef.current = synth;
    return () => {
      synth.dispose();
      synthRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (isAudioPlaying) {
      synthRef.current?.update(state);
    }
  }, [state, isAudioPlaying]);

  const handleToggleAudio = () => {
    const synth = synthRef.current;
    if (!synth) return;
    if (isAudioPlaying) {
      synth.stop();
      setIsAudioPlaying(false);
    } else {
      synth.start(state);
      setIsAudioPlaying(true);
    }
  };

  const handlePatchState = (
    patch: Partial<VocalApparatusState>,
    clearPreset = false
  ) => {
    setState((prev) => ({
      ...prev,
      ...patch,
      activePresetId: clearPreset ? null : prev.activePresetId,
    }));
  };

  const handleSelectVowel = (vowelId: VowelId) => {
    const preset = VOWEL_PRESETS[vowelId];
    setState((prev) => ({
      ...prev,
      activeVowel: vowelId,
      tongueX: preset.tongueX,
      tongueY: preset.tongueY,
      mouthOpening: preset.mouthOpening,
      lipRounding: preset.lipRounding,
    }));
  };

  const handleSelectPreset = (presetId: string) => {
    const preset = VOCAL_MODE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setState((prev) => ({
      ...prev,
      ...preset.patch,
      activePresetId: preset.id,
    }));
  };

  const handleReset = () => {
    setState(INITIAL_APPARATUS_STATE);
    setCameraPreset('general');
  };

  return (
    <div className="mt-6 space-y-2.5">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)] lg:items-stretch">
        {/* Left: 3D Scene + Anatomical Legend + PiP Vocal Folds + Sound Toggle */}
        <div className="relative">
          <VocalScene3D
            state={state}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            cameraPreset={cameraPreset}
            onChangeCameraPreset={setCameraPreset}
            isAudioPlaying={isAudioPlaying}
          />

          <VocalFoldsPiP
            state={state}
            isAudioPlaying={isAudioPlaying}
            onFocusTopView={() =>
              setCameraPreset((prev) => (prev === 'top' ? 'general' : 'top'))
            }
          />

          <button
            type="button"
            onClick={handleToggleAudio}
            className={`absolute right-3.5 bottom-3.5 z-20 inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-bold shadow-xl backdrop-blur-md transition-all sm:text-sm ${
              isAudioPlaying
                ? 'border-emerald-400/50 bg-emerald-500 text-zinc-950 shadow-emerald-500/30 hover:bg-emerald-400'
                : 'border-rose-400/40 bg-rose-500 text-white shadow-rose-500/30 hover:bg-rose-400'
            }`}
          >
            {isAudioPlaying ? (
              <>
                <VolumeX className="h-4 w-4" />
                <span>Выключить звук</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" />
                <span>Включить звук</span>
              </>
            )}
          </button>
        </div>

        {/* Right: Controls Sidebar */}
        <ControlPanel
          state={state}
          onPatchState={handlePatchState}
          onSelectVowel={handleSelectVowel}
          onSelectPreset={handleSelectPreset}
          onReset={handleReset}
        />
      </div>

      <p className="text-right text-[11px] text-zinc-500 dark:text-zinc-400">
        3D: &ldquo;Human Lungs Trachea and Larynx&rdquo; by slung2 (CC BY 4.0), Head scan by Lee Perry-Smith, Skull by Vladimir Petkovic (CC0)
      </p>
    </div>
  );
}

export default VocalApparatusV2;
