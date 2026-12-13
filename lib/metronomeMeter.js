// Single source of truth for metronome metre / accent logic.
// Pure music theory — given (top, bottom, grouping, accents) it produces a
// flat pulse list with accent levels and visual groups. Used by the scheduler
// (audio) and the BeatVisualizer (visual) so the two can never disagree.
//
// Accent levels (selectable, per main beat):
//   'primary'   — strongest  (purple)
//   'secondary' — medium      (blue)
//   'normal'    — unaccented (grey)
// Compound subdivisions are a non-selectable 'sub' level (smallest grey).

export const ACCENT_LEVELS = ['primary', 'secondary', 'normal'];

// Audio mapping per level. freq 0 = silent.
export const ACCENT_AUDIO = {
  primary:   { freq: 1500, vol: 0.30 },
  secondary: { freq: 1200, vol: 0.22 },
  normal:    { freq: 1000, vol: 0.18 },
  sub:       { freq: 800,  vol: 0.08 },
  silent:    { freq: 0,    vol: 0 },
};

// Tap cycle: Grey → Blue → Purple → Grey.
const CYCLE = ['normal', 'secondary', 'primary'];
export function cycleAccentLevel(level) {
  const idx = CYCLE.indexOf(level);
  return idx < 0 ? 'normal' : CYCLE[(idx + 1) % CYCLE.length];
}

// Grouping options for irregular metres, keyed by top number.
export const IRREGULAR_GROUPINGS = {
  5: [[2, 3], [3, 2]],
  7: [[2, 2, 3], [2, 3, 2], [3, 2, 2]],
};

export function isCompoundMeter(top, bottom) {
  return [6, 9, 12].includes(top) && [2, 4, 8, 16].includes(bottom);
}

export function isIrregularMeter(top) {
  return !!IRREGULAR_GROUPINGS[top];
}

export function getGroupingOptions(top) {
  return IRREGULAR_GROUPINGS[top] || null;
}

export function defaultGrouping(top) {
  const opts = IRREGULAR_GROUPINGS[top];
  return opts ? opts[0] : null;
}

// Accent pattern for a simple/compound main-beat count (2, 3, 4, …).
export function mainBeatAccents(mainBeats) {
  if (mainBeats === 2) return ['primary', 'normal'];
  if (mainBeats === 3) return ['primary', 'normal', 'normal'];
  if (mainBeats === 4) return ['primary', 'normal', 'secondary', 'normal'];
  const acc = Array.from({ length: mainBeats }, () => 'normal');
  acc[0] = 'primary';
  if (mainBeats >= 4 && mainBeats % 2 === 0) acc[mainBeats / 2] = 'secondary';
  return acc;
}

// Accent pattern from an irregular grouping (e.g. [2, 3]).
export function accentsFromGrouping(grouping) {
  const accents = [];
  let groupIdx = 0;
  for (const g of grouping) {
    for (let i = 0; i < g; i++) {
      if (i === 0) accents.push(groupIdx === 0 ? 'primary' : 'secondary');
      else accents.push('normal');
    }
    groupIdx++;
  }
  return accents;
}

// The sensible default accent pattern (one entry per main beat) for a metre.
export function defaultAccents(top, bottom, grouping) {
  if (isCompoundMeter(top, bottom)) return mainBeatAccents(top / 3);
  const irregular = isIrregularMeter(top);
  const effectiveGrouping =
    grouping && Array.isArray(grouping) && grouping.length > 1
      ? grouping
      : irregular ? defaultGrouping(top) : null;
  if (irregular && effectiveGrouping) return accentsFromGrouping(effectiveGrouping);
  return mainBeatAccents(top);
}

function noteLabel(bottom) {
  return ({ 2: 'half', 4: 'quarter', 8: 'eighth', 16: '16th' }[bottom]) || `${bottom}th`;
}

function normalizeAccents(accents, defaultLen) {
  if (!Array.isArray(accents) || accents.length !== defaultLen) return null;
  return accents.map((l) => (l === 'primary' || l === 'secondary' ? l : 'normal'));
}

// Build the full metre plan. `accents` is an optional per-main-beat override;
// when omitted or length-mismatched, the sensible default is generated.
export function buildMeterPlan(top, bottom, grouping, accents) {
  const def = defaultAccents(top, bottom, grouping);
  const mainLevels = normalizeAccents(accents, def.length) || def;

  if (isCompoundMeter(top, bottom)) {
    const mainBeats = top / 3;
    const subsPerBeat = 3;
    const pulses = [];
    for (let m = 0; m < mainBeats; m++) {
      for (let s = 0; s < subsPerBeat; s++) {
        pulses.push({
          index: m * subsPerBeat + s,
          mainIndex: m,
          subIndex: s,
          group: m,
          isMain: s === 0,
          level: s === 0 ? mainLevels[m] : 'sub',
        });
      }
    }
    const groups = Array.from({ length: mainBeats }, (_, m) => ({
      index: m,
      level: mainLevels[m],
      beats: pulses.filter((p) => p.group === m),
    }));
    return {
      category: 'compound',
      mainBeats,
      subsPerBeat,
      totalPulses: pulses.length,
      pulses,
      groups,
      beatUnitLabel: `dotted ${noteLabel(bottom)}`,
      subLabel: noteLabel(bottom),
      grouping: null,
      groupingOptions: null,
      accents: mainLevels,
    };
  }

  const irregular = isIrregularMeter(top);
  const groupingOptions = getGroupingOptions(top);
  const effectiveGrouping =
    grouping && Array.isArray(grouping) && grouping.length > 1
      ? grouping
      : irregular ? defaultGrouping(top) : null;

  let groups;
  if (irregular && effectiveGrouping) {
    groups = [];
    let beat = 0;
    effectiveGrouping.forEach((g, gi) => {
      const beats = [];
      for (let i = 0; i < g; i++) {
        beats.push({ index: beat, mainIndex: beat, subIndex: 0, group: gi, isMain: true, level: mainLevels[beat] });
        beat++;
      }
      groups.push({ index: gi, level: gi === 0 ? 'primary' : 'secondary', beats });
    });
  } else {
    groups = [{
      index: 0,
      level: 'primary',
      beats: mainLevels.map((lvl, i) => ({ index: i, mainIndex: i, subIndex: 0, group: 0, isMain: true, level: lvl })),
    }];
  }

  const pulses = groups.flatMap((g) => g.beats);
  return {
    category: irregular ? 'irregular' : 'simple',
    mainBeats: top,
    subsPerBeat: 1,
    totalPulses: pulses.length,
    pulses,
    groups,
    beatUnitLabel: noteLabel(bottom),
    subLabel: noteLabel(bottom),
    grouping: effectiveGrouping,
    groupingOptions,
    accents: mainLevels,
  };
}