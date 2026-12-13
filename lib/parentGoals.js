// Shared scheduling + progress helpers for ParentGoal.
// All date handling uses YYYY-MM-DD strings and the existing PracticeSession
// records — no separate practice-tracking system is created here.

export function parseDate(s) {
  if (!s) return null;
  const parts = String(s).split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function toISODate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Monday-anchored start of the week containing `ref`.
export function startOfWeek(ref = new Date()) {
  const d = new Date(ref);
  d.setHours(0, 0, 0, 0);
  const day = d.getDay(); // 0 Sun .. 6 Sat
  const diff = day === 0 ? 6 : day - 1;
  d.setDate(d.getDate() - diff);
  return d;
}

function endOfWeek(ref = new Date()) {
  const s = startOfWeek(ref);
  const e = new Date(s);
  e.setDate(s.getDate() + 6);
  e.setHours(23, 59, 59, 999);
  return e;
}

// --- accessors with graceful fallback for legacy `target_type` records ---

export function goalMetric(g) {
  if (g.metric) return g.metric;
  if (g.target_type && String(g.target_type).startsWith('minutes')) return 'minutes';
  if (g.target_type) return 'sessions';
  return 'minutes';
}

export function goalFrequency(g) {
  return g.frequency || (g.target_type && String(g.target_type).includes('total') ? 'week' : 'week');
}

export function goalDurationWeeks(g) {
  return Math.max(1, Number(g.duration_weeks) || 1);
}

export function goalStartDate(g) {
  const explicit = parseDate(g.start_date);
  if (explicit) return startOfWeek(explicit);
  return startOfWeek(new Date());
}

export function goalEndDate(g) {
  const start = new Date(goalStartDate(g));
  start.setDate(start.getDate() + goalDurationWeeks(g) * 7 - 1);
  start.setHours(23, 59, 59, 999);
  return start;
}

// --- date pair used when creating / editing a goal ---

export function computeGoalDates(startISO, weeks) {
  const anchored = startOfWeek(parseDate(startISO) || new Date());
  const end = new Date(anchored);
  end.setDate(anchored.getDate() + Math.max(1, weeks) * 7 - 1);
  return { start_date: toISODate(anchored), end_date: toISODate(end) };
}

// --- current period (the window the progress bar reflects) ---

export function currentPeriodRange(g, ref = new Date()) {
  if (goalFrequency(g) === 'day') {
    const d = new Date(ref); d.setHours(0, 0, 0, 0);
    const e = new Date(ref); e.setHours(23, 59, 59, 999);
    return { start: d, end: e };
  }
  return { start: startOfWeek(ref), end: endOfWeek(ref) };
}

export function periodLabel(g) {
  return goalFrequency(g) === 'day' ? 'today' : 'this week';
}

export function isGoalActive(g, ref = new Date()) {
  const today = new Date(ref); today.setHours(0, 0, 0, 0);
  const s = new Date(goalStartDate(g)); s.setHours(0, 0, 0, 0);
  const e = new Date(goalEndDate(g)); e.setHours(23, 59, 59, 999);
  return today >= s && today <= e;
}

export function isGoalEnded(g, ref = new Date()) {
  const today = new Date(ref); today.setHours(0, 0, 0, 0);
  const e = new Date(goalEndDate(g)); e.setHours(23, 59, 59, 999);
  return today > e;
}

export function isGoalUpcoming(g, ref = new Date()) {
  const today = new Date(ref); today.setHours(0, 0, 0, 0);
  const s = new Date(goalStartDate(g)); s.setHours(0, 0, 0, 0);
  return today < s;
}

export function goalWeekIndex(g, ref = new Date()) {
  const today = new Date(ref); today.setHours(0, 0, 0, 0);
  const s = new Date(goalStartDate(g)); s.setHours(0, 0, 0, 0);
  if (today < s) return 0;
  const weeks = Math.floor((today - s) / (7 * 24 * 3600 * 1000)) + 1;
  return Math.min(Math.max(weeks, 1), goalDurationWeeks(g));
}

// --- progress computation from the child's existing sessions ---

export function getGoalTechnicalItems(g) {
  if (Array.isArray(g.technical_items) && g.technical_items.length) {
    return g.technical_items.filter((t) => t && t.key).map((t) => ({ key: t.key, label: t.label || '' }));
  }
  if (g.technical_item_key) return [{ key: g.technical_item_key, label: g.technical_item || '' }];
  return [];
}

export function filterSessionsForGoal(g, pool) {
  if (g.goal_target_type === 'technical') {
    const keys = new Set(getGoalTechnicalItems(g).map((t) => t.key));
    if (keys.size) return pool.filter((s) => keys.has(s.technical_item_key));
  }
  return pool;
}

export function computeGoalProgress(g, sessions, ref = new Date()) {
  const metric = goalMetric(g);
  const { start, end } = currentPeriodRange(g, ref);
  const inPeriod = (sessions || []).filter((s) => {
    const d = parseDate(s.date);
    return d && d >= start && d <= end;
  });
  // Earliest-first so the "first qualifying practice" is the very first session.
  const pool = filterSessionsForGoal(g, inPeriod)
    .slice()
    .sort((a, b) => String(a.start_time || '').localeCompare(String(b.start_time || '')));

  const target = g.target_value || 0;
  const first_activity_at = pool.length ? (pool[0].start_time || pool[0].end_time || null) : null;
  const sessions_in_period = pool.length;
  let progress = 0;
  let completed = false;
  let completed_at = null;

  if (metric === 'minutes') {
    progress = Math.round(pool.reduce((a, s) => a + (s.duration_seconds || 0), 0) / 60);
    let cumulative = 0;
    for (const s of pool) {
      cumulative += s.duration_seconds || 0;
      if (target > 0 && cumulative >= target * 60) {
        completed = true;
        completed_at = s.end_time || s.start_time || null;
        break;
      }
    }
  } else {
    progress = pool.length;
    if (target > 0 && pool.length >= target) {
      completed = true;
      const crossing = pool[target - 1];
      completed_at = crossing ? (crossing.end_time || crossing.start_time || null) : null;
    }
  }

  return {
    progress,
    raw: progress,
    target,
    metric,
    first_activity_at,
    completed_at,
    completed,
    sessions_in_period,
  };
}

export function metricUnitShort(g) {
  return goalMetric(g) === 'minutes' ? 'min' : 'sessions';
}

export function goalSummary(g) {
  const unit = goalMetric(g) === 'minutes' ? 'min' : 'sessions';
  return `${g.target_value} ${unit} / ${goalFrequency(g) === 'day' ? 'day' : 'week'}`;
}

// Identifies who created a goal — both Parent and Teacher goals live in the
// same entity, distinguished only by this field.
export function goalCreatorRole(g) {
  return g.created_by_role === 'teacher' ? 'teacher' : 'parent';
}

export function formatTimeShort(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
}

// Elapsed wall-clock time between the first qualifying practice and the
// moment the target is reached. Kept fully separate from practice time.
export function formatElapsed(fromIso, toIso) {
  if (!fromIso || !toIso) return '—';
  const a = new Date(fromIso);
  const b = new Date(toIso);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return '—';
  let ms = b - a;
  if (ms < 0) ms = 0;
  const totalMin = Math.round(ms / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return '0m';
}