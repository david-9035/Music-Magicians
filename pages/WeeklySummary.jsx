import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { getWeekdays } from '@/lib/music';
import { buildWeekPractice, buildWeekGoals, snapshotByDayMinutes } from '@/lib/weeklySummary';
import WeeklySummaryView from '@/components/weekly/WeeklySummaryView';
import { ArrowLeft, Loader2 } from 'lucide-react';

export default function WeeklySummary() {
  const navigate = useNavigate();
  const { childId } = useParams();
  const { profile, sessions, parentGoals, stats, childSnapshots, loading } = useUserData();

  // Parent view: summary for a specific connected child, read from the
  // child-authored ChildDataSnapshot (same authoritative data the child sees).
  if (childId) {
    const snap = childSnapshots.find((s) => s.child_user_id === childId);
    if (!snap) {
      return (
        <Shell onBack={() => navigate('/parent')}>
          <div className="rounded-3xl bg-white border border-border p-8 text-center">
            <Loader2 className="w-7 h-7 text-brand-purple animate-spin mx-auto mb-3" />
            <p className="font-bold text-navy">Waiting for child's data to sync</p>
            <p className="text-sm text-muted-foreground mt-1">The weekly summary appears once your child has opened the app.</p>
          </div>
        </Shell>
      );
    }
    const weekDays = getWeekdays();
    const byDayMinutes = snapshotByDayMinutes(snap);
    const totalMinutes = byDayMinutes.reduce((a, b) => a + b, 0);
    const summary = {
      weekDays,
      byDayMinutes,
      totalMinutes,
      totalSeconds: totalMinutes * 60,
      sessionsCount: snap.week_sessions_count || 0,
      pieces: snap.week_pieces || [],
      technical: snap.week_technical || [],
      weekXp: snap.week_xp || 0,
      streak: snap.current_streak || 0,
      childName: snap.child_display_name || 'Child',
      goalsCompleted: snap.week_goals_completed || [],
      goalsInProgress: snap.week_goals_in_progress || [],
      goalsNotCompleted: snap.week_goals_not_completed || [],
    };
    return (
      <Shell onBack={() => navigate('/parent')}>
        <WeeklySummaryView summary={summary} />
      </Shell>
    );
  }

  // Child / Adult view: from the child's own live authoritative records.
  if (loading || !profile) {
    return (
      <Shell onBack={() => navigate('/progress')}>
        <div className="flex items-center justify-center min-h-[50vh]">
          <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
        </div>
      </Shell>
    );
  }

  const wp = buildWeekPractice(sessions);
  const summary = {
    ...wp,
    streak: stats.streak,
    childName: profile.display_name,
    ...buildWeekGoals(parentGoals),
  };
  return (
    <Shell onBack={() => navigate('/progress')}>
      <WeeklySummaryView summary={summary} />
    </Shell>
  );
}

function Shell({ onBack, children }) {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-2xl px-5 py-6">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 h-10 px-3 mb-4 rounded-xl bg-white border border-border text-navy font-bold text-sm active:scale-95 transition tap-highlight-none"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        {children}
      </div>
    </div>
  );
}