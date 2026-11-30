export type ViewMode = 'atlas' | 'neon' | 'xray';

export type CameraPreset = 'general' | 'larynx' | 'profile' | 'top';

export type ControlTab = 'modes' | 'folds' | 'larynx' | 'mouth';

export type VowelId = 'A' | 'O' | 'U' | 'E' | 'I' | 'Y';

export type OrganId =
  | 'nasal'
  | 'oral'
  | 'velum'
  | 'tongue'
  | 'pharynx'
  | 'epiglottis'
  | 'larynx'
  | 'folds'
  | 'trachea'
  | 'lungs'
  | 'diaphragm';

export interface AnatomicalOrganInfo {
  id: OrganId;
  label: string;
  hint: string;
  color: string;
  emissiveHex: number;
}

export interface VocalApparatusState {
  activeVowel: VowelId;
  activePresetId: string | null;
  // Гортань
  larynxHeight: number; // -10..10 мм
  twang: number; // 0..100 % (сужение входа в гортань / звонкость)
  falseFolds: number; // 0..100 % (раскрыты -> сжаты)
  // Рот и язык
  tongueX: number; // 0..1 (назад -> вперёд)
  tongueY: number; // 0..1 (низко -> высоко)
  mouthOpening: number; // 2..22 мм
  lipRounding: number; // -1..1 (улыбка -> трубочка)
  softPalate: number; // 0..1 (поднято -> в нос)
  pharynxWidth: number; // 10..100 % (узко -> зевок)
  // Связки и дыхание
  foldTensionPitch: number; // 98..523 Гц
  subglotticPressure: number; // 2..24 см вод. ст.
  foldClosure: number; // 10..100 %
  foldThickness: number; // 15..100 %
  vibratoDepth: number; // 0..80 центов
  vibratoRate: number; // 3.5..7.5 Гц
}

export interface VowelPreset {
  id: VowelId;
  label: string;
  tongueX: number;
  tongueY: number;
  mouthOpening: number;
  lipRounding: number;
  f1Base: number;
  f2Base: number;
  f3Base: number;
}

export interface VocalModePreset {
  id: string;
  label: string;
  description: string;
  patch: Partial<VocalApparatusState>;
}

export interface ComputedFormants {
  f1: number;
  f2: number;
  f3: number;
  f4: number;
  twangBoostDb: number;
  nasality: number;
}

export interface ComputedVocalMetrics {
  twangScore: number; // 0..100
  vocalLoadScore: number; // 0..100
  loadStatus: 'safe' | 'moderate' | 'high';
  mechanismLabel: string;
  noteLabel: string;
}
