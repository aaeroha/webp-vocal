import { useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  frequencyToNoteInfo,
  VOCAL_MODE_PRESETS,
  VOWEL_LIST,
} from './constants';
import type { ControlTab, VocalApparatusState, VowelId } from './types';
import { FormantSpectrumPlot, VocalLoadIndicator } from './VocalLoadIndicator';

interface ControlPanelProps {
  state: VocalApparatusState;
  onPatchState: (patch: Partial<VocalApparatusState>, clearPreset?: boolean) => void;
  onSelectVowel: (vowel: VowelId) => void;
  onSelectPreset: (presetId: string) => void;
  onReset: () => void;
}

const TABS: { id: ControlTab; label: string }[] = [
  { id: 'modes', label: 'Режимы' },
  { id: 'folds', label: 'Связки' },
  { id: 'larynx', label: 'Гортань' },
  { id: 'mouth', label: 'Рот и язык' },
];

interface SliderFieldProps {
  label: string;
  sublabel?: string;
  valueText: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  leftHint: string;
  rightHint: string;
  onChange: (val: number) => void;
}

function SliderField({
  label,
  sublabel,
  valueText,
  min,
  max,
  step = 1,
  value,
  leftHint,
  rightHint,
  onChange,
}: SliderFieldProps) {
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-semibold text-zinc-100">
          {label}
          {sublabel && <span className="ml-1.5 font-normal text-zinc-400">{sublabel}</span>}
        </span>
        <span className="shrink-0 font-mono text-[11px] font-semibold text-[#E2A856]">
          {valueText}
        </span>
      </div>
      <div className="relative flex items-center py-1">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          style={{
            background: `linear-gradient(to right, #E2A856 0%, #fb7185 ${pct}%, rgba(255,255,255,0.12) ${pct}%, rgba(255,255,255,0.12) 100%)`,
          }}
          className="h-1.5 w-full cursor-pointer appearance-none rounded-full accent-white [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-zinc-900 [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md"
        />
      </div>
      <div className="flex justify-between text-[10px] text-zinc-400">
        <span>{leftHint}</span>
        <span>{rightHint}</span>
      </div>
    </div>
  );
}

export function ControlPanel({
  state,
  onPatchState,
  onSelectVowel,
  onSelectPreset,
  onReset,
}: ControlPanelProps) {
  const [activeTab, setActiveTab] = useState<ControlTab>('modes');
  const padRef = useRef<HTMLDivElement | null>(null);
  const draggingPadRef = useRef(false);

  const updateTongueFromPointer = (clientX: number, clientY: number) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const y = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    onPatchState({ tongueX: Number(x.toFixed(2)), tongueY: Number(y.toFixed(2)) }, true);
  };

  const activePreset = VOCAL_MODE_PRESETS.find((p) => p.id === state.activePresetId);
  const noteInfo = frequencyToNoteInfo(state.foldTensionPitch);

  const lipLabel =
    state.lipRounding < -0.25
      ? 'улыбка'
      : state.lipRounding > 0.25
        ? 'трубочка'
        : 'нейтрально';

  const palateLabel =
    state.softPalate < 0.2
      ? 'поднято'
      : state.softPalate > 0.6
        ? 'открыто в нос'
        : 'смешанно';

  const falseFoldsLabel =
    state.falseFolds < 30 ? 'раскрыты' : state.falseFolds > 65 ? 'сжаты' : 'умеренно';

  return (
    <aside className="flex h-full flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#121722] p-3.5 text-zinc-100 sm:p-4">
      {/* Top Row: Vowel Quick-Select + Meters */}
      <div className="space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px] lg:grid-cols-1 xl:grid-cols-[1fr_140px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {VOWEL_LIST.map((v) => {
              const selected = state.activeVowel === v.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => onSelectVowel(v.id)}
                  className={`flex h-9 w-9 items-center justify-center rounded-xl border text-sm font-bold transition-all ${
                    selected
                      ? 'border-[#E2A856] bg-[#E2A856] text-zinc-950 shadow-md shadow-[#E2A856]/25'
                      : 'border-white/15 bg-white/5 text-zinc-200 hover:border-white/30 hover:bg-white/10'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
          <VocalLoadIndicator state={state} compact />
        </div>

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Параметры голосового аппарата"
          className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#0B0F17] p-1"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-white text-zinc-950 shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active Tab Content */}
        <div className="min-h-[295px] space-y-3.5 pt-1">
          {activeTab === 'modes' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {VOCAL_MODE_PRESETS.map((preset) => {
                  const selected = state.activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onSelectPreset(preset.id)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-all ${
                        selected
                          ? 'border-[#E2A856] bg-[#E2A856]/18 text-[#FDE68A]'
                          : 'border-white/12 bg-white/5 text-zinc-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="rounded-xl border border-white/12 bg-[#0B0F17]/90 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-white">
                    {activePreset ? activePreset.label : 'Своя настройка'}
                  </h4>
                  <button
                    type="button"
                    onClick={onReset}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2 py-1 text-[11px] text-zinc-400 transition-colors hover:border-white/25 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Сброс</span>
                  </button>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                  {activePreset
                    ? activePreset.description
                    : 'Ползунки настроены вручную. Переключайтесь между вкладками «Связки», «Гортань» и «Рот и язык», чтобы наблюдать изменения в 3D, в стробоскопии и в реальном звучании.'}
                </p>
              </div>
            </div>
          )}

          {activeTab === 'folds' && (
            <div className="space-y-2.5">
              <SliderField
                label="Натяжение связок"
                sublabel="нота"
                valueText={`${noteInfo.ru} · ${Math.round(state.foldTensionPitch)} Гц`}
                min={98}
                max={523}
                step={1}
                value={state.foldTensionPitch}
                leftHint="ниже"
                rightHint="выше"
                onChange={(v) => onPatchState({ foldTensionPitch: v }, true)}
              />
              <SliderField
                label="Подсвязочное давление"
                sublabel="дыхание"
                valueText={`${state.subglotticPressure} см вод. ст.`}
                min={2}
                max={24}
                step={0.5}
                value={state.subglotticPressure}
                leftHint="тихо (меньше опора)"
                rightHint="громко (активнее лёгкие)"
                onChange={(v) => onPatchState({ subglotticPressure: v }, true)}
              />
              <SliderField
                label="Смыкание связок"
                valueText={`${Math.round(state.foldClosure)}%`}
                min={10}
                max={100}
                step={1}
                value={state.foldClosure}
                leftHint="с придыханием"
                rightHint="плотно"
                onChange={(v) => onPatchState({ foldClosure: v }, true)}
              />
              <SliderField
                label="Толщина связок"
                valueText={`${Math.round(state.foldThickness)}%`}
                min={15}
                max={100}
                step={1}
                value={state.foldThickness}
                leftHint="тонкие"
                rightHint="массивные"
                onChange={(v) => onPatchState({ foldThickness: v }, true)}
              />
              <div className="grid grid-cols-2 gap-3">
                <SliderField
                  label="Вибрато"
                  valueText={`±${Math.round(state.vibratoDepth)} ц`}
                  min={0}
                  max={80}
                  step={1}
                  value={state.vibratoDepth}
                  leftHint="ровный"
                  rightHint="широкое"
                  onChange={(v) => onPatchState({ vibratoDepth: v }, true)}
                />
                <SliderField
                  label="Частота"
                  valueText={`${state.vibratoRate.toFixed(1)} Гц`}
                  min={3.5}
                  max={7.5}
                  step={0.1}
                  value={state.vibratoRate}
                  leftHint="медленно"
                  rightHint="быстро"
                  onChange={(v) => onPatchState({ vibratoRate: v }, true)}
                />
              </div>
            </div>
          )}

          {activeTab === 'larynx' && (
            <div className="space-y-3.5">
              <p className="text-xs leading-relaxed text-zinc-400">
                Положение гортани меняет длину резонаторного тракта, а вход в гортань отвечает за сфокусированную звонкость (твэнг).
              </p>
              <SliderField
                label="Высота гортани"
                valueText={`${state.larynxHeight > 0 ? '+' : ''}${state.larynxHeight.toFixed(1)} мм`}
                min={-10}
                max={10}
                step={0.5}
                value={state.larynxHeight}
                leftHint="ниже / темнее"
                rightHint="выше / ярче"
                onChange={(v) => onPatchState({ larynxHeight: v }, true)}
              />
              <SliderField
                label="Звонкость"
                sublabel="сужение входа в гортань"
                valueText={`${Math.round(state.twang)}%`}
                min={0}
                max={100}
                step={1}
                value={state.twang}
                leftHint="без звонкости"
                rightHint="полная (твэнг)"
                onChange={(v) => onPatchState({ twang: v }, true)}
              />
              <SliderField
                label="Ложные складки"
                valueText={falseFoldsLabel}
                min={0}
                max={100}
                step={1}
                value={state.falseFolds}
                leftHint="раскрыты (свободно)"
                rightHint="сжаты (зажим)"
                onChange={(v) => onPatchState({ falseFolds: v }, true)}
              />
            </div>
          )}

          {activeTab === 'mouth' && (
            <div className="space-y-2.5">
              {/* 2D XY Tongue Control Pad */}
              <div className="flex items-center gap-3">
                <div
                  ref={padRef}
                  role="application"
                  aria-label="2D-координаты положения языка"
                  onPointerDown={(e) => {
                    draggingPadRef.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    updateTongueFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerMove={(e) => {
                    if (!draggingPadRef.current) return;
                    updateTongueFromPointer(e.clientX, e.clientY);
                  }}
                  onPointerUp={() => {
                    draggingPadRef.current = false;
                  }}
                  className="relative h-[108px] w-[132px] shrink-0 cursor-crosshair touch-none select-none overflow-hidden rounded-xl border border-white/15 bg-[#1B1F2B]"
                >
                  {/* Crosshair axes */}
                  <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/12" />
                  <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/12" />

                  {/* Vowel landmarks inside XY space */}
                  {VOWEL_LIST.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onSelectVowel(v.id);
                      }}
                      style={{
                        left: `${v.tongueX * 100}%`,
                        bottom: `${v.tongueY * 100}%`,
                      }}
                      className="absolute -translate-x-1/2 translate-y-1/2 text-[10px] font-bold text-zinc-400 hover:text-white"
                    >
                      {v.label}
                    </button>
                  ))}

                  {/* Active draggable tongue marker */}
                  <div
                    style={{
                      left: `${state.tongueX * 100}%`,
                      bottom: `${state.tongueY * 100}%`,
                    }}
                    className="pointer-events-none absolute flex h-5 w-5 -translate-x-1/2 translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-rose-500 text-[9px] font-bold text-white shadow-md"
                  >
                    {state.activeVowel}
                  </div>
                </div>

                <div className="text-[11px] leading-relaxed text-zinc-400">
                  <span className="font-semibold text-zinc-100">Положение языка.</span>{' '}
                  Тяните точку: вправо — вперёд, вверх — выше. Буквы показывают артикуляцию гласных.
                </div>
              </div>

              <SliderField
                label="Форма рта / Раскрытие"
                valueText={`${Math.round(state.mouthOpening)} мм`}
                min={2}
                max={22}
                step={1}
                value={state.mouthOpening}
                leftHint="закрыт"
                rightHint="широко"
                onChange={(v) => onPatchState({ mouthOpening: v }, true)}
              />
              <SliderField
                label="Губы"
                valueText={lipLabel}
                min={-1}
                max={1}
                step={0.05}
                value={state.lipRounding}
                leftHint="улыбка"
                rightHint="трубочка"
                onChange={(v) => onPatchState({ lipRounding: v }, true)}
              />
              <div className="grid grid-cols-2 gap-3">
                <SliderField
                  label="Мягкое нёбо"
                  valueText={palateLabel}
                  min={0}
                  max={1}
                  step={0.05}
                  value={state.softPalate}
                  leftHint="поднято"
                  rightHint="в нос"
                  onChange={(v) => onPatchState({ softPalate: v }, true)}
                />
                <SliderField
                  label="Ширина глотки"
                  valueText={`${Math.round(state.pharynxWidth)}%`}
                  min={10}
                  max={100}
                  step={1}
                  value={state.pharynxWidth}
                  leftHint="узко"
                  rightHint="«зевок»"
                  onChange={(v) => onPatchState({ pharynxWidth: v }, true)}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Live Formant Spectrum Visualization */}
      <FormantSpectrumPlot state={state} />
    </aside>
  );
}
