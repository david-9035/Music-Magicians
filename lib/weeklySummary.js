// Shared Weekly Practice Summary calculations — built on the app's existing
// Monday–Sunday week helpers and authoritative records. Used by both the
// Child (from live sessions) and the Parent (from the child-authored
// ChildDataSnapshot), so both roles see the same underlying numbers.

import { getWeekdays } from '@/lib/music';
import {
  isGoalActive, goalCreatorRole, metricUnitShort,
} from '@/lib/parentGoals';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export { DAY_LABELS };

function isoToDateStr(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// Practice half of the summary, from a child's own PracticeSessions.
export function buildWeekPractice(sessions = []) {
  const weekDays = getWeekdays();
  const weekSet = new Set(weekDays);
  const weekSessions = (sessions || []).filter((s) => weekSet.has(s.date));

  const byDaySeconds = weekDays.map((d) =>
    weekSessions.filter((s) => s.date === d).reduce((a, s) => a + (s.duration_seconds || 0), 0)
  );
  const byDayMinutes = byDaySeconds.map((s) => Math.round(s / 60));
  const totalSeconds = byDaySeconds.reduce((a, s) => a + s, 0);
  const totalMinutes = Math.round(totalSeconds / 60);

  const pieceMap = new Map();
  const techMap = new Map();
  let weekXp = 0;
  for (const s of weekSessions) {
    weekXp += (s.xp_awarded || 0);
    if (s.practice_type === 'repertoire' && s.repertoire_title) {
      pieceMap.set(s.repertoire_title, (pieceMap.get(s.repertoire_title) || 0) + (s.duration_seconds || 0));
    } else if (s.practice_type === 'technical' && s.technical_item) {
      const k = s.technical_item_key || s.technical_item;
      const cur = techMap.get(k);
      if (cur) cur.seconds += (s.duration_seconds || 0);
      else techMap.set(k, { key: k, label: s.technical_item, seconds: s.duration_seconds || 0 });
    }
  }
  const pieces = Array.from(pieceMap.entries())
    .map(([title, seconds]) => ({ title, seconds }))
    .sort((a, b) => b.seconds - a.seconds);
  const technical = Array.from(techMap.values()).sort((a, b) => b.seconds - a.seconds);

  return {
    weekDays,
    byDayMinutes,
    totalSeconds,
    totalMinutes,
    sessionsCount: weekSessions.length,
    pieces,
    technical,
    weekXp,
  };
}

// Goals half of the summary — from ParentGoal records (already synced with
// current_progress / completed / completed_at). Works for Child and Parent
// since both read the same goal records.
export function buildWeekGoals(goals = []) {
  const weekDays = getWeekdays();
  const weekSet = new Set(weekDays);
  const inWeek = (iso) => weekSet.has(isoToDateStr(iso));

  const enrich = (g) => ({
    title: g.title,
    role: goalCreatorRole(g),
    target: g.target_value || 0,
    progress: g.current_progress || 0,
    unit: metricUnitShort(g),
    completed: !!g.completed,
    completedAt: g.completed_at,
    parent_name: g.parent_name || '',
  });

  const goalsCompleted = (goals || [])
    .filter((g) => g.completed && inWeek(g.completed_at))
    .map(enrich);
  const goalsInProgress = (goals || [])
    .filter((g) => !g.completed && isGoalActive(g))
    .map(enrich);
  const goalsNotCompleted = (goals || [])
    .filter((g) => !g.completed && !isGoalActive(g))
    .map(enrich);

  return { goalsCompleted, goalsInProgress, goalsNotCompleted };
}

// Normalise a snapshot's stored week_minutes (may be shorter than 7) back to a
// full Mon–Sun minute array, matching buildWeekPractice's byDayMinutes.
export function snapshotByDayMinutes(snap) {
  const wm = (snap && snap.week_minutes) || [];
  return Array.from({ length: 7 }, (_, i) => wm[i] || 0);
}

export function weekRangeLabel(weekDays) {
  if (!weekDays || weekDays.length < 7) return '';
  const fmt = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${fmt(weekDays[0])} – ${fmt(weekDays[6])}`;
}