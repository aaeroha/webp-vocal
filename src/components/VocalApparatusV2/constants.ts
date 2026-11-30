import type {
  AnatomicalOrganInfo,
  CameraPreset,
  ComputedFormants,
  ComputedVocalMetrics,
  ViewMode,
  VocalApparatusState,
  VocalModePreset,
  VowelId,
  VowelPreset,
} from './types';

export const ANATOMICAL_ORGANS: AnatomicalOrganInfo[] = [
  {
    id: 'nasal',
    label: 'Носовая полость и пазухи',
    hint: 'Верхний резонатор и носовая «маска»',
    color: '#facc15',
    emissiveHex: 0xfacc15,
  },
  {
    id: 'oral',
    label: 'Ротовая полость и твёрдое нёбо',
    hint: 'Артикуляционный купол и отражение F1/F2',
    color: '#f97316',
    emissiveHex: 0xf97316,
  },
  {
    id: 'velum',
    label: 'Мягкое нёбо',
    hint: 'Нёбная занавеска: регулирует носовой ход',
    color: '#c084fc',
    emissiveHex: 0xc084fc,
  },
  {
    id: 'tongue',
    label: 'Язык',
    hint: 'Главный артикулятор формант гласных',
    color: '#fb7185',
    emissiveHex: 0xfb7185,
  },
  {
    id: 'pharynx',
    label: 'Глотка',
    hint: 'Резонаторный канал от гортани до нёба',
    color: '#38bdf8',
    emissiveHex: 0x38bdf8,
  },
  {
    id: 'epiglottis',
    label: 'Надгортанник и подъязычная кость',
    hint: 'Вход в гортань и звонкость (твэнг)',
    color: '#f59e0b',
    emissiveHex: 0xf59e0b,
  },
  {
    id: 'larynx',
    label: 'Гортань и щитовидный хрящ',
    hint: 'Защитный каркас и высота гортани',
    color: '#fb923c',
    emissiveHex: 0xfb923c,
  },
  {
    id: 'folds',
    label: 'Голосовые складки',
    hint: 'Источник основного тона (F0) и тембра',
    color: '#fde047',
    emissiveHex: 0xfde047,
  },
  {
    id: 'trachea',
    label: 'Трахея и бронхи',
    hint: 'Воздуховодные кольца и разветвление',
    color: '#2dd4bf',
    emissiveHex: 0x2dd4bf,
  },
  {
    id: 'lungs',
    label: 'Лёгкие',
    hint: 'Правое и левое лёгкое: воздушный резервуар',
    color: '#10b981',
    emissiveHex: 0x10b981,
  },
  {
    id: 'diaphragm',
    label: 'Диафрагма',
    hint: 'Главная дыхательная мышца вокальной опоры',
    color: '#34d399',
    emissiveHex: 0x34d399,
  },
];

export const VIEW_MODES: { id: ViewMode; label: string }[] = [
  { id: 'atlas', label: 'Атлас' },
  { id: 'neon', label: 'Неон' },
  { id: 'xray', label: 'Рентген' },
];

export const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'general', label: 'Общий' },
  { id: 'larynx', label: 'Гортань' },
  { id: 'profile', label: 'Профиль' },
  { id: 'top', label: 'Сверху' },
];

export const VOWEL_PRESETS: Record<VowelId, VowelPreset> = {
  A: {
    id: 'A',
    label: 'А',
    tongueX: 0.44,
    tongueY: 0.14,
    mouthOpening: 14,
    lipRounding: 0.0,
    f1Base: 710,
    f2Base: 1180,
    f3Base: 2550,
  },
  O: {
    id: 'O',
    label: 'О',
    tongueX: 0.16,
    tongueY: 0.46,
    mouthOpening: 10,
    lipRounding: 0.72,
    f1Base: 480,
    f2Base: 860,
    f3Base: 2450,
  },
  U: {
    id: 'U',
    label: 'У',
    tongueX: 0.12,
    tongueY: 0.88,
    mouthOpening: 5,
    lipRounding: 0.94,
    f1Base: 310,
    f2Base: 670,
    f3Base: 2380,
  },
  E: {
    id: 'E',
    label: 'Э',
    tongueX: 0.82,
    tongueY: 0.44,
    mouthOpening: 11,
    lipRounding: -0.38,
    f1Base: 510,
    f2Base: 1850,
    f3Base: 2620,
  },
  I: {
    id: 'I',
    label: 'И',
    tongueX: 0.92,
    tongueY: 0.90,
    mouthOpening: 6,
    lipRounding: -0.68,
    f1Base: 290,
    f2Base: 2280,
    f3Base: 2960,
  },
  Y: {
    id: 'Y',
    label: 'Ы',
    tongueX: 0.48,
    tongueY: 0.86,
    mouthOpening: 7,
    lipRounding: -0.22,
    f1Base: 335,
    f2Base: 1520,
    f3Base: 2540,
  },
};

export const VOWEL_LIST: VowelPreset[] = [
  VOWEL_PRESETS.A,
  VOWEL_PRESETS.O,
  VOWEL_PRESETS.U,
  VOWEL_PRESETS.E,
  VOWEL_PRESETS.I,
  VOWEL_PRESETS.Y,
];

export const VOCAL_MODE_PRESETS: VocalModePreset[] = [
  {
    id: 'neutral',
    label: 'Спокойный режим',
    description:
      'Сбалансированное смыкание связок, нейтральная гортань и мягкое подсвязочное давление без перегрузки.',
    patch: {
      larynxHeight: 0,
      twang: 18,
      falseFolds: 22,
      softPalate: 0.05,
      pharynxWidth: 42,
      subglotticPressure: 10,
      foldTensionPitch: 220,
      foldClosure: 58,
      foldThickness: 58,
      vibratoDepth: 28,
      vibratoRate: 5.5,
    },
  },
  {
    id: 'cry',
    label: 'Режим плача (Cry)',
    description:
      'Гортань слегка опущена и наклонена вперёд, связки эластично утончаются, глотка мягко расширяется — снятие зажима на верхних нотах.',
    patch: {
      larynxHeight: -3.5,
      twang: 28,
      falseFolds: 14,
      softPalate: 0.08,
      pharynxWidth: 68,
      subglotticPressure: 11,
      foldTensionPitch: 294,
      foldClosure: 52,
      foldThickness: 44,
      vibratoDepth: 34,
      vibratoRate: 5.4,
    },
  },
  {
    id: 'twang',
    label: 'Твэнг (Звонкость)',
    description:
      'Умеренное сужение надгортанника фокусирует спектр в области 2.5–3.2 кГц и даёт полетный звук без лишнего давления.',
    patch: {
      larynxHeight: 2.5,
      twang: 78,
      falseFolds: 16,
      softPalate: 0.14,
      pharynxWidth: 40,
      subglotticPressure: 12,
      foldTensionPitch: 262,
      foldClosure: 68,
      foldThickness: 52,
      vibratoDepth: 22,
      vibratoRate: 5.8,
    },
  },
  {
    id: 'belting',
    label: 'Бэлтинг',
    description:
      'Высокая плотность смыкания и утолщённая масса связок при мощной опоре диафрагмы и акценте на звонкости.',
    patch: {
      larynxHeight: 3.5,
      twang: 72,
      falseFolds: 34,
      softPalate: 0.0,
      pharynxWidth: 36,
      subglotticPressure: 19,
      foldTensionPitch: 330,
      foldClosure: 86,
      foldThickness: 78,
      vibratoDepth: 18,
      vibratoRate: 6.0,
    },
  },
  {
    id: 'falsetto',
    label: 'Фальцет',
    description:
      'Тонкие края связок при неполном смыкании и мягком давлении воздуха — воздушный головной тембр.',
    patch: {
      larynxHeight: 0.5,
      twang: 12,
      falseFolds: 10,
      softPalate: 0.12,
      pharynxWidth: 55,
      subglotticPressure: 7,
      foldTensionPitch: 392,
      foldClosure: 32,
      foldThickness: 22,
      vibratoDepth: 36,
      vibratoRate: 5.6,
    },
  },
  {
    id: 'opera',
    label: 'Оперное звучание',
    description:
      'Пониженная гортань, широкий «зевок» глотки и выраженная певческая форманта для объёмного классического звука.',
    patch: {
      larynxHeight: -6.0,
      twang: 56,
      falseFolds: 12,
      softPalate: 0.0,
      pharynxWidth: 86,
      subglotticPressure: 16,
      foldTensionPitch: 294,
      foldClosure: 72,
      foldThickness: 66,
      vibratoDepth: 52,
      vibratoRate: 5.3,
    },
  },
  {
    id: 'breathy',
    label: 'Субтон / Придыхание',
    description:
      'Неплотное смыкание связок с треугольной щелью сзади — в тембре появляется тёплый воздушный поток.',
    patch: {
      larynxHeight: -1.0,
      twang: 6,
      falseFolds: 10,
      softPalate: 0.2,
      pharynxWidth: 52,
      subglotticPressure: 8,
      foldTensionPitch: 196,
      foldClosure: 24,
      foldThickness: 36,
      vibratoDepth: 24,
      vibratoRate: 5.2,
    },
  },
  {
    id: 'fry',
    label: 'Вокальный фрай',
    description:
      'Минимальное давление и очень низкое натяжение связок — мягкое расслабленное смыкание для снятия зажимов.',
    patch: {
      larynxHeight: -1.5,
      twang: 20,
      falseFolds: 28,
      softPalate: 0.05,
      pharynxWidth: 38,
      subglotticPressure: 4,
      foldTensionPitch: 104,
      foldClosure: 76,
      foldThickness: 92,
      vibratoDepth: 0,
      vibratoRate: 4.5,
    },
  },
];

export const INITIAL_APPARATUS_STATE: VocalApparatusState = {
  activeVowel: 'A',
  activePresetId: 'neutral',
  larynxHeight: 0,
  twang: 18,
  falseFolds: 22,
  tongueX: VOWEL_PRESETS.A.tongueX,
  tongueY: VOWEL_PRESETS.A.tongueY,
  mouthOpening: VOWEL_PRESETS.A.mouthOpening,
  lipRounding: VOWEL_PRESETS.A.lipRounding,
  softPalate: 0.05,
  pharynxWidth: 42,
  foldTensionPitch: 220,
  subglotticPressure: 11,
  foldClosure: 58,
  foldThickness: 58,
  vibratoDepth: 28,
  vibratoRate: 5.6,
};

const NOTE_NAMES_RU = ['До', 'До♯', 'Ре', 'Ми♭', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Си♭', 'Си'];
const NOTE_NAMES_LAT = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

export function frequencyToNoteInfo(freq: number): { ru: string; lat: string; label: string } {
  const midi = Math.round(69 + 12 * Math.log2(Math.max(40, freq) / 440));
  const octave = Math.floor(midi / 12) - 1;
  const pc = ((midi % 12) + 12) % 12;
  const ru = `${NOTE_NAMES_RU[pc]} ${octave}`;
  const lat = `${NOTE_NAMES_LAT[pc]}${octave}`;
  return { ru, lat, label: `${ru} · ${Math.round(freq)} Гц · ${lat}` };
}

export function computeFormants(state: VocalApparatusState): ComputedFormants {
  // F1: inversely correlated with tongue height (0 = open/low ~780 Hz, 1 = close/high ~270 Hz), boosted by mouth opening
  const openFactor = (state.mouthOpening - 2) / 20;
  const baseF1 = 760 - state.tongueY * 460 + (openFactor - 0.5) * 140;

  // F2: directly correlated with tongue frontness (0 = back ~680 Hz, 1 = front ~2320 Hz)
  const baseF2 = 720 + state.tongueX * 1580 - state.tongueY * 110;

  // F3: front vowel lift + pharynx narrowing / twang brightening
  const baseF3 = 2380 + state.tongueX * 480 + (state.twang / 100) * 260;

  // Lip rounding lowers all formants (especially F2 and F3)
  const lipFactor = 1 - state.lipRounding * 0.14;
  // Larynx height shifts vocal tract length: +10mm raises formants ~9%, -10mm lowers ~9%
  const larynxScale = 1 + (state.larynxHeight / 10) * 0.095;
  // Pharynx yawn ("зевок") widens pharyngeal cavity and deepens F1/F2 slightly
  const pharynxFactor = 1 - ((state.pharynxWidth - 45) / 100) * 0.06;

  const f1 = Math.max(220, Math.min(980, Math.round(baseF1 * lipFactor * larynxScale * pharynxFactor)));
  const f2 = Math.max(550, Math.min(2650, Math.round(baseF2 * (1 - state.lipRounding * 0.2) * larynxScale)));
  const f3 = Math.max(2100, Math.min(3450, Math.round(baseF3 * (1 - state.lipRounding * 0.08) * larynxScale)));
  const f4 = Math.round(f3 + 520 + (state.twang / 100) * 140);

  return {
    f1,
    f2,
    f3,
    f4,
    twangBoostDb: (state.twang / 100) * 13,
    nasality: state.softPalate,
  };
}

export function computeVocalMetrics(state: VocalApparatusState): ComputedVocalMetrics {
  const note = frequencyToNoteInfo(state.foldTensionPitch);

  let mechanismLabel = 'грудной';
  if (state.foldTensionPitch < 125 && state.foldThickness > 78) {
    mechanismLabel = 'штробас (фрай)';
  } else if (state.foldClosure < 38 && state.foldThickness < 38) {
    mechanismLabel = 'фальцет / субтон';
  } else if (state.foldTensionPitch >= 370 && state.foldThickness < 52) {
    mechanismLabel = 'головной';
  } else if (state.foldTensionPitch >= 270) {
    mechanismLabel = state.foldThickness > 65 ? 'плотный микст / бэлт' : 'микст';
  }

  // Звонкость (0..100)
  const twangScore = Math.round(
    Math.min(
      100,
      Math.max(
        0,
        state.twang * 0.72 +
          state.foldClosure * 0.16 +
          Math.max(0, state.larynxHeight) * 1.2
      )
    )
  );

  // Нагрузка (1..100): high pressure + high closure + compressed false folds + extreme larynx displacement + high pitch + thick folds
  const pressureStress = Math.max(0, state.subglotticPressure - 9) * 2.4;
  const closureStress = Math.max(0, state.foldClosure - 66) * 0.9;
  const falseFoldStress = Math.max(0, state.falseFolds - 25) * 0.55;
  const larynxStress = Math.abs(state.larynxHeight) * 1.8;
  const thicknessPitchConflict =
    state.foldTensionPitch > 310 && state.foldThickness > 65
      ? ((state.foldTensionPitch - 310) / 213) * ((state.foldThickness - 65) / 35) * 28
      : 0;

  const rawLoad =
    4 + pressureStress + closureStress + falseFoldStress + larynxStress + thicknessPitchConflict;
  const vocalLoadScore = Math.round(Math.min(100, Math.max(1, rawLoad)));

  let loadStatus: ComputedVocalMetrics['loadStatus'] = 'safe';
  if (vocalLoadScore >= 72) loadStatus = 'high';
  else if (vocalLoadScore >= 42) loadStatus = 'moderate';

  return {
    twangScore,
    vocalLoadScore,
    loadStatus,
    mechanismLabel,
    noteLabel: note.label,
  };
}
