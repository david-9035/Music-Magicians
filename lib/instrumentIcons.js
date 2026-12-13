import { Piano, Music2 } from 'lucide-react';

// Maps a user's selected instrument (lowercased) to a lucide-react icon.
// Add new entries here as additional instruments are supported, e.g.
//   guitar: Guitar, violin: Violin
export const INSTRUMENT_ICONS = {
  piano: Piano,
};

// Fallback icon for instruments that aren't mapped yet.
export const DEFAULT_INSTRUMENT_ICON = Music2;

export function getInstrumentIcon(instrument) {
  const key = (instrument || '').trim().toLowerCase();
  return INSTRUMENT_ICONS[key] || DEFAULT_INSTRUMENT_ICON;
}