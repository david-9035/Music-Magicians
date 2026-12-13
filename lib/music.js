// Core progression rules for the practice companion.
// Centralised so values can be tuned in one place.

export const XP_PER_MINUTE = 2;
export const DAILY_XP_CAP = 500;           // generous cap — prevents abuse, allows frequent rewards
export const XP_PER_TODO = 5;              // small reward per completed to-do task
export const XP_PER_MISSION = 20;          // reward for completing the daily mission
export const MISSION_BONUS = 20;           // legacy alias (old sessions may reference this)
export const DEFAULT_TARGET_MINUTES = 20;

// Cumulative XP required to REACH each level.
const BASE_LEVELS = [0, 100, 250, 450, 700, 1000];

export function levelThreshold(level) {
  if (level <= 1) return 0;
  if (level < BASE_LEVELS.length) return BASE_LEVELS[level];
  // Beyond level 6: +400 XP per level.
  return 1000 + (level - 6) * 400;
}

export function computeLevel(totalXp) {
  let level = 1;
  while (levelThreshold(level + 1) <= totalXp) level += 1;
  const currentBase = levelThreshold(level);
  const nextBase = levelThreshold(level + 1);
  const xpIntoLevel = totalXp - currentBase;
  const xpForNext = nextBase - currentBase;
  const progress = xpForNext > 0 ? Math.min(1, xpIntoLevel / xpForNext) : 1;
  return {
    level,
    xpIntoLevel,
    xpForNext,
    xpRemaining: Math.max(0, nextBase - totalXp),
    progress,
    currentBase,
    nextBase,
  };
}

export function todayStr(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function dateStr(d) {
  return todayStr(d);
}

export function addDays(dateStrValue, delta) {
  const d = new Date(dateStrValue + 'T00:00:00');
  d.setDate(d.getDate() + delta);
  return todayStr(d);
}

// Compute current streak from a set of practice date strings.
// Streak counts consecutive days ending today (if practised today) or yesterday.
export function computeStreak(dateSet, restDaySet = new Set()) {
  const today = todayStr();
  const yesterday = addDays(today, -1);
  let cursor;
  if (dateSet.has(today)) cursor = today;
  else if (dateSet.has(yesterday)) cursor = yesterday;
  else return 0;
  let streak = 0;
  while (dateSet.has(cursor) || restDaySet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function computeLongestStreak(dateArr, restDaySet = new Set()) {
  if (!dateArr.length) return 0;
  const allDays = new Set([...dateArr, ...restDaySet]);
  const sorted = [...allDays].sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    if (addDays(sorted[i - 1], 1) === sorted[i]) {
      run += 1;
      longest = Math.max(longest, run);
    } else {
      run = 1;
    }
  }
  return longest;
}

// Monday-based week utilities (week = Mon–Sun).
export function getMondayOfWeek(d = new Date()) {
  const date = new Date(d);
  const day = date.getDay(); // 0 = Sunday, 1 = Monday, …
  const diff = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diff);
  return todayStr(date);
}

export function getWeekdays(d = new Date()) {
  const monday = getMondayOfWeek(d);
  return [0, 1, 2, 3, 4, 5, 6].map((i) => addDays(monday, i));
}

// Aggregate stats from a list of PracticeSession records.
// extraXp = XP earned from todos, missions and achievements (not stored on sessions).
export function computeStats(sessions = [], extraXp = 0, restDays = []) {
  const totalSeconds = sessions.reduce((s, x) => s + (x.duration_seconds || 0), 0);
  const sessionXp = sessions.reduce((s, x) => s + (x.xp_awarded || 0), 0);
  const totalXp = sessionXp + extraXp;
  const dateSet = new Set(sessions.map((s) => s.date).filter(Boolean));
  const dateArr = [...dateSet];
  const restDaySet = new Set((restDays || []).map((r) => r.date || r).filter(Boolean));
  const streak = computeStreak(dateSet, restDaySet);
  const longestStreak = computeLongestStreak(dateArr, restDaySet);
  return {
    totalSeconds,
    totalXp,
    sessionsCount: sessions.length,
    streak,
    longestStreak,
    practiceDates: dateArr,
    level: computeLevel(totalXp),
  };
}

export function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function formatMinutes(totalSeconds) {
  const m = Math.round(totalSeconds / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

export function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

// XP awarded for a session of given seconds, respecting the daily cap from
// already-earned practice XP today.
export function computeSessionXp(durationSeconds, xpAlreadyEarnedToday) {
  const minutes = Math.floor(durationSeconds / 60);
  const raw = minutes * XP_PER_MINUTE;
  const remaining = Math.max(0, DAILY_XP_CAP - (xpAlreadyEarnedToday || 0));
  return Math.min(raw, remaining);
}

// Repertoire status helpers.
export const REPERTOIRE_STATUSES = [
  { value: 'learning', label: 'Learning', color: '#3B82F6' },
  { value: 'practising', label: 'Practising', color: '#FACC15' },
  { value: 'mastered', label: 'Mastered', color: '#22C55E' },
];

export function normalizeStatus(status) {
  if (status === 'completed') return 'mastered';
  return status || 'learning';
}

export function getStatusInfo(status) {
  const normalized = normalizeStatus(status);
  return REPERTOIRE_STATUSES.find((s) => s.value === normalized) || REPERTOIRE_STATUSES[0];
}