// Dynamic scale-engine: derives a scale's one-octave notes from its
// stored root + scale_type with *correct enharmonic spelling*
// (e.g. F# major spells E# — never F natural — and Db natural minor
// spells Bbb, not A). No scale is hard-coded; every scale in the
// TechnicalItem database is handled purely from root + scaleType.

const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PITCH = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Accidental display, including doubles so future-added keys (e.g. a
// rooted-on-black-key harmonic minor requiring Fx) still spell correctly.
const ACC_DISPLAY = { '-2': '♭♭', '-1': '♭', '0': '', '1': '♯', '2': '♯♯' };

const SCALE_INTERVALS = {
  major: [0, 2, 4, 5, 7, 9, 11],
  natural_minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic_minor: [0, 2, 3, 5, 7, 8, 11],
  melodic_minor: [0, 2, 3, 5, 7, 9, 11],
};

function normalizeSymbols(t) {
  return String(t || '').replace(/♯/g, '#').replace(/♭/g, 'b').trim();
}

// Parse a stored root like "F#", "Bb", "C", "F♯" into { letter, acc (semitones) }.
export function parseRoot(root) {
  const s = normalizeSymbols(root);
  const m = s.match(/^([A-Ga-g])(#{1,2}|b{1,2}|x)?/);
  if (!m) return { letter: 'C', acc: 0 };
  const letter = m[1].toUpperCase();
  let acc = 0;
  const a = m[2] || '';
  if (a === '#') acc = 1;
  else if (a === '##' || a === 'x') acc = 2;
  else if (a === 'b') acc = -1;
  else if (a === 'bb') acc = -2;
  return { letter, acc };
}

// Build one octave of a scale: 7 diatonic notes + octave, each with a
// correctly-spelled name, its pitch class, and offset-from-tonic map.
export function buildScale(root, scaleType) {
  const { letter, acc } = parseRoot(root);
  const rootPitch = (((NATURAL_PITCH[letter] ?? 0) + acc) % 12 + 12) % 12;
  const intervals = SCALE_INTERVALS[scaleType] || SCALE_INTERVALS.major;
  const startIdx = LETTERS.indexOf(letter);

  const notes = [];
  for (let i = 0; i < 7; i++) {
    // Each scale degree must use the next letter up — guarantees correct
    // diatonic spelling and one of each letter A–G.
    const L = LETTERS[(startIdx + i) % 7];
    const nat = NATURAL_PITCH[L];
    const target = (rootPitch + intervals[i]) % 12;
    // Adjust the natural letter's pitch by the smallest accidental to land
    // on the required pitch — yields the correct enharmonic spelling.
    let delta = (target - nat) % 12;
    if (delta > 6) delta -= 12;
    if (delta < -6) delta += 12;
    const name = L + ACC_DISPLAY[String(delta)];
    notes.push({ letter: L, delta, pitch: ((nat + delta) % 12 + 12) % 12, name });
  }

  const tonic = notes[0];
  const octaveName = tonic.name;
  const spelling = [...notes.map((n) => n.name), octaveName];

  const nameByOffset = new Map();
  notes.forEach((n, i) => nameByOffset.set(intervals[i], n.name));
  nameByOffset.set(0, tonic.name);
  nameByOffset.set(12, octaveName);

  const noteOffsets = new Set([0, ...intervals, 12]);

  return { rootPitch, intervals, spelling, nameByOffset, noteOffsets, tonicName: tonic.name };
}

// Resolve a TechnicalItem record to a scale spec. Returns null for
// arpeggios (not scales). Falls back to parsing search_key if the
// optional root/scale_type fields are missing, so it auto-works for
// any DB record, present or future.
export function buildScaleFromItem(item) {
  if (!item || item.category !== 'scale') return null;

  let scaleType = item.scale_type;
  if (!scaleType || !SCALE_INTERVALS[scaleType]) {
    const k = normalizeSymbols(item.search_key || item.label || '');
    if (k.includes('harmonic')) scaleType = 'harmonic_minor';
    else if (k.includes('melodic')) scaleType = 'melodic_minor';
    else if (k.includes('minor')) scaleType = 'natural_minor';
    else scaleType = 'major';
  }

  const root =
    item.root ||
    normalizeSymbols(item.search_key || '').split(/\s+/)[0] ||
    'C';

  return buildScale(root, scaleType);
}

// Returns the one-octave "form(s)" to display for a TechnicalItem scale.
// Melodic minor needs two keyboards: ascending uses the raised 6th/7th;
// descending reverts to the natural-minor notes (played high → low).
// Every other scale type returns a single ascending form. Nothing is
// hard-coded — derived purely from the DB record's root + scale_type.
export function getScaleForms(item) {
  if (!item || item.category !== 'scale') return null;

  let scaleType = item.scale_type;
  if (!scaleType || !SCALE_INTERVALS[scaleType]) {
    const k = normalizeSymbols(item.search_key || item.label || '');
    if (k.includes('harmonic')) scaleType = 'harmonic_minor';
    else if (k.includes('melodic')) scaleType = 'melodic_minor';
    else if (k.includes('minor')) scaleType = 'natural_minor';
    else scaleType = 'major';
  }
  const root = item.root || normalizeSymbols(item.search_key || '').split(/\s+/)[0] || 'C';

  if (scaleType === 'melodic_minor') {
    return {
      isMelodic: true,
      root,
      forms: [
        { label: 'Ascending', descending: false, form: buildScale(root, 'melodic_minor') },
        { label: 'Descending', descending: true, form: buildScale(root, 'natural_minor') },
      ],
    };
  }
  return {
    isMelodic: false,
    root,
    forms: [{ label: '', reversed: false, form: buildScale(root, scaleType) }],
  };
}