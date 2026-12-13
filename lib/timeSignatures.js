// Time signature database and helpers for the metronome.
// Based on proper music theory — compound, irregular, and advanced meters.

export const FALLBACK_TIME_SIGNATURES = [
  // Grade 1-2: Simple time (core basics)
  { top_number: 2, bottom_number: 4, display: '2/4', name: '2/4 Simple Duple', beats_per_bar: 2, beat_value: 4, category: 'simple', main_beats: 2, subdivisions_per_beat: 1, default_grouping: null, grade_level: 1, notation: null },
  { top_number: 3, bottom_number: 4, display: '3/4', name: '3/4 Simple Triple', beats_per_bar: 3, beat_value: 4, category: 'simple', main_beats: 3, subdivisions_per_beat: 1, default_grouping: null, grade_level: 1, notation: null },
  { top_number: 4, bottom_number: 4, display: '4/4', name: '4/4 Common Time', beats_per_bar: 4, beat_value: 4, category: 'simple', main_beats: 4, subdivisions_per_beat: 1, default_grouping: null, grade_level: 1, notation: 'C' },
  { top_number: 2, bottom_number: 2, display: '2/2', name: '2/2 Cut Time (Alla Breve)', beats_per_bar: 2, beat_value: 2, category: 'simple', main_beats: 2, subdivisions_per_beat: 1, default_grouping: null, grade_level: 2, notation: '\u00A2' },
  // Additional simple time signatures
  { top_number: 3, bottom_number: 2, display: '3/2', name: '3/2 Simple Triple', beats_per_bar: 3, beat_value: 2, category: 'simple', main_beats: 3, subdivisions_per_beat: 1, default_grouping: null, grade_level: 3, notation: null },
  { top_number: 4, bottom_number: 2, display: '4/2', name: '4/2 Simple Quadruple', beats_per_bar: 4, beat_value: 2, category: 'simple', main_beats: 4, subdivisions_per_beat: 1, default_grouping: null, grade_level: 3, notation: null },
  { top_number: 2, bottom_number: 8, display: '2/8', name: '2/8 Simple Duple', beats_per_bar: 2, beat_value: 8, category: 'simple', main_beats: 2, subdivisions_per_beat: 1, default_grouping: null, grade_level: 3, notation: null },
  // Grade 3-4: Compound time
  { top_number: 6, bottom_number: 8, display: '6/8', name: '6/8 Compound Duple', beats_per_bar: 6, beat_value: 8, category: 'compound', main_beats: 2, subdivisions_per_beat: 3, default_grouping: null, grade_level: 3, notation: null },
  { top_number: 9, bottom_number: 8, display: '9/8', name: '9/8 Compound Triple', beats_per_bar: 9, beat_value: 8, category: 'compound', main_beats: 3, subdivisions_per_beat: 3, default_grouping: null, grade_level: 3, notation: null },
  { top_number: 12, bottom_number: 8, display: '12/8', name: '12/8 Compound Quadruple', beats_per_bar: 12, beat_value: 8, category: 'compound', main_beats: 4, subdivisions_per_beat: 3, default_grouping: null, grade_level: 4, notation: null },
  { top_number: 6, bottom_number: 4, display: '6/4', name: '6/4 Compound Duple', beats_per_bar: 6, beat_value: 4, category: 'compound', main_beats: 2, subdivisions_per_beat: 3, default_grouping: null, grade_level: 4, notation: null },
  { top_number: 9, bottom_number: 4, display: '9/4', name: '9/4 Compound Triple', beats_per_bar: 9, beat_value: 4, category: 'compound', main_beats: 3, subdivisions_per_beat: 3, default_grouping: null, grade_level: 4, notation: null },
  // Grade 5: Irregular / less common
  { top_number: 5, bottom_number: 4, display: '5/4', name: '5/4 Irregular', beats_per_bar: 5, beat_value: 4, category: 'mixed', main_beats: 5, subdivisions_per_beat: 1, default_grouping: [2, 3], grade_level: 5, notation: null },
  { top_number: 5, bottom_number: 8, display: '5/8', name: '5/8 Irregular', beats_per_bar: 5, beat_value: 8, category: 'mixed', main_beats: 5, subdivisions_per_beat: 1, default_grouping: [2, 3], grade_level: 5, notation: null },
  { top_number: 7, bottom_number: 4, display: '7/4', name: '7/4 Irregular', beats_per_bar: 7, beat_value: 4, category: 'mixed', main_beats: 7, subdivisions_per_beat: 1, default_grouping: [2, 2, 3], grade_level: 5, notation: null },
  { top_number: 7, bottom_number: 8, display: '7/8', name: '7/8 Irregular', beats_per_bar: 7, beat_value: 8, category: 'mixed', main_beats: 7, subdivisions_per_beat: 1, default_grouping: [2, 2, 3], grade_level: 5, notation: null },
  { top_number: 3, bottom_number: 8, display: '3/8', name: '3/8 Simple Triple', beats_per_bar: 3, beat_value: 8, category: 'simple', main_beats: 3, subdivisions_per_beat: 1, default_grouping: null, grade_level: 5, notation: null },
  // Grade 6-8: Advanced
  { top_number: 12, bottom_number: 16, display: '12/16', name: '12/16 Compound Quadruple', beats_per_bar: 12, beat_value: 16, category: 'compound', main_beats: 4, subdivisions_per_beat: 3, default_grouping: null, grade_level: 6, notation: null },
  { top_number: 9, bottom_number: 16, display: '9/16', name: '9/16 Compound Triple', beats_per_bar: 9, beat_value: 16, category: 'compound', main_beats: 3, subdivisions_per_beat: 3, default_grouping: null, grade_level: 6, notation: null },
];

export const BOTTOM_NUMBER_OPTIONS = [2, 4, 8, 16];

// Subdivisions MUST appear in this exact order:
// 1/4 (basic single-click) -> Minim -> Crotchet -> Quaver -> Semiquaver
export const SUBDIVISIONS = [
  { value: 'minim', label: 'Minim', subTicks: 0, skipBeats: 2, description: 'Click every 2 beats' },
  { value: 'crotchet', label: 'Crotchet', subTicks: 0, skipBeats: 1, description: '1 click per beat' },
  { value: 'quaver', label: 'Quaver', subTicks: 1, skipBeats: 1, description: '2 clicks per beat' },
  { value: 'semiquaver', label: 'Semiquaver', subTicks: 3, skipBeats: 1, description: '4 clicks per beat' },
];

export const SUB_CONFIG = Object.fromEntries(
  SUBDIVISIONS.map((s) => [s.value, { subTicks: s.subTicks, skipBeats: s.skipBeats }])
);

export const EMPHASIS_CYCLE = ['accent', 'normal', 'silent'];

export const EMPHASIS_STYLE = {
  accent: { bg: 'bg-brand-purple', text: 'text-white', label: 'Accent', ring: 'ring-brand-purple' },
  normal: { bg: 'bg-brand-blue', text: 'text-white', label: 'Normal', ring: 'ring-brand-blue' },
  silent: { bg: 'bg-slate-200', text: 'text-slate-400', label: 'Silent', ring: 'ring-slate-300' },
  subdivision: { bg: 'bg-slate-100', text: 'text-slate-400', label: 'Sub', ring: 'ring-slate-300' },
};

// Grouping options for irregular meters
export const GROUPING_OPTIONS = {
  5: [[2, 3], [3, 2]],
  7: [[2, 2, 3], [3, 2, 2], [2, 3, 2]],
};

export function getGroupingOptions(topNumber) {
  return GROUPING_OPTIONS[topNumber] || null;
}

export function findTimeSignature(signatures, top, bottom) {
  return signatures.find((s) => s.top_number === top && s.bottom_number === bottom) || null;
}

export function defaultEmphases(ts) {
  if (!ts) return ['accent'];
  if (ts.category === 'compound') {
    return Array.from({ length: ts.main_beats || 2 }, (_, i) => (i === 0 ? 'accent' : 'normal'));
  }
  const grouping = ts.default_grouping;
  if (grouping && grouping.length > 1) {
    const emphases = [];
    for (const groupSize of grouping) {
      for (let i = 0; i < groupSize; i++) {
        emphases.push(i === 0 ? 'accent' : 'normal');
      }
    }
    return emphases;
  }
  return Array.from({ length: ts.main_beats || ts.beats_per_bar || 4 }, (_, i) => (i === 0 ? 'accent' : 'normal'));
}

export function clampBpm(v) {
  const n = parseInt(v, 10);
  if (isNaN(n)) return 80;
  return Math.min(240, Math.max(40, n));
}