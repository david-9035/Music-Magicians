// Canonicalisation engine for technical exercises (scales / arpeggios).
// The TechnicalItem database stores canonical entries with a `search_key`.
// User input is normalised to a `search_key`; an exact DB match means recognised.

const ABBR = {
  maj: 'major', maj7: 'major',
  min: 'minor',
  nat: 'natural',
  harm: 'harmonic',
  mel: 'melodic',
  arp: 'arpeggio', arps: 'arpeggio',
};

// Canonical spelling per note token (flattened spelling chosen for flat keys).
const CANON_ROOT = {
  c: 'C', 'c#': 'Db', db: 'Db',
  d: 'D', 'd#': 'Eb', eb: 'Eb',
  e: 'E',
  f: 'F', 'f#': 'F#', gb: 'F#',
  g: 'G', 'g#': 'Ab', ab: 'Ab',
  a: 'A', 'a#': 'Bb', bb: 'Bb',
  b: 'B',
};

const RECOGNIZED = new Set([
  'scale', 'arpeggio', 'major', 'minor', 'natural', 'harmonic', 'melodic',
  ...Object.keys(ABBR),
  ...Object.values(ABBR),
  ...Object.keys(CANON_ROOT),
]);

function normSymbols(t) {
  return t.replace(/♯/g, '#').replace(/♭/g, 'b');
}

// Lowercase + symbol-normalised, whitespace-collapsed.
function normalizeInput(input) {
  if (!input) return '';
  return normSymbols(input.toLowerCase().trim()).replace(/\s+/g, ' ');
}

// Returns a canonical search key (e.g. "c harmonic minor scale") for valid
// grammar input, or null when input can't be confidently parsed or contains
// unknown tokens (strict — never silently maps "c weird scale" to something).
export function canonicalTechnicalKey(input) {
  const norm = normalizeInput(input);
  if (!norm) return null;
  const tokens = norm.split(/\s+/).map((t) => ABBR[t] || t);
  for (const t of tokens) {
    if (!RECOGNIZED.has(t)) return null;
  }
  let root = null;
  for (const t of tokens) {
    if (CANON_ROOT[t]) { root = CANON_ROOT[t]; break; }
  }
  if (!root) return null;

  let scaleType = 'major';
  if (tokens.includes('harmonic')) scaleType = 'harmonic minor';
  else if (tokens.includes('melodic')) scaleType = 'melodic minor';
  else if (tokens.includes('natural')) scaleType = 'natural minor';
  else if (tokens.includes('minor')) scaleType = 'natural minor';
  else if (tokens.includes('major')) scaleType = 'major';

  const exercise = tokens.includes('arpeggio') ? 'arpeggio' : 'scale';
  return `${root.toLowerCase()} ${scaleType} ${exercise}`;
}

// Human-friendly display title for a search key.
export function prettyLabel(searchKey) {
  if (!searchKey) return '';
  const parts = searchKey.split(' ');
  const root = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
  let suffix = parts.slice(1).join(' ');
  suffix = suffix.replace('natural minor arpeggio', 'minor arpeggio');
  return `${root} ${suffix}`;
}

// Resolve user input against a loaded list of TechnicalItem records.
// Returns { searchKey, label } when recognised, else null.
export function matchTechnicalInput(input, items) {
  const key = canonicalTechnicalKey(input);
  if (!key) return null;
  const item = (items || []).find((i) => i.search_key === key);
  return item ? { searchKey: item.search_key, label: item.label } : null;
}

// Lightweight prefix suggestions (display only) for the autocomplete dropdown.
export function suggestTechnical(input, items, limit = 5) {
  const norm = normalizeInput(input);
  if (!norm) return [];
  return (items || [])
    .filter((i) => i.search_key.startsWith(norm) || i.label.toLowerCase().startsWith(norm))
    .slice(0, limit);
}