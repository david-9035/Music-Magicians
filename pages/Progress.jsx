import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { formatMinutes, todayStr, getWeekdays, formatClock } from '@/lib/music';

import XpBar from '@/components/XpBar';
import StreakBadge from '@/components/StreakBadge';
import PullToRefresh from '@/components/PullToRefresh';

import { Flame, Clock, Music2, Calendar, Award, Loader2, Coffee } from 'lucide-react';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function Progress() {
  const { profile, sessions, repertoire, stats, piecesMastered, unlockedKeys, restDays, markRestDay, loading, reload } = useUserData();

  const week = useMemo(() => {
    const days = getWeekdays();
    return days.map((d, i) => {
      const mins = sessions.filter((s) => s.date === d).reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / 60;
      return { date: d, label: DAY_LABELS[i], mins: Math.round(mins) };
    });
  }, [sessions]);

  const weekTotal = week.reduce((sum, d) => sum + d.mins, 0);
  const weekMax = Math.max(...week.map((d) => d.mins), 0);
  // Dynamic Y-axis: scale to this week's highest day with ~15% headroom so the
  // tallest bar reaches near the top. Falls back to a default scale for an empty week.
  const maxMins = weekMax > 0 ? weekMax * 1.15 : 20;
  const today = todayStr();
  const isRestingToday = (restDays || []).some(r => r.date === today);

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }

  const level = stats.level;

  return (
    <PullToRefresh onRefresh={reload}>
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold text-navy">Progress</h1>
          <p className="text-muted-foreground mt-1">You're getting better every day.</p>
        </div>
        <Link
          to="/weekly-summary"
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-brand-purple/10 text-brand-purple font-bold text-sm active:scale-95 transition tap-highlight-none whitespace-nowrap"
        >
          <Calendar className="w-4 h-4" /> Weekly Summary
        </Link>
      </div>

      {/* level */}
      <div className="rounded-3xl bg-gradient-to-br from-brand-purple to-brand-blue p-5 text-white shadow-lg shadow-brand-purple/20">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white/80 text-sm font-medium">Level</p>
            <p className="font-display text-4xl font-extrabold">{level.level}</p>
          </div>
          <div className="text-right">
            <p className="text-white/80 text-sm font-medium">Total XP</p>
            <p className="font-display text-2xl font-extrabold">{stats.totalXp}</p>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-white/80 mb-1.5">
            <span>{level.xpIntoLevel} XP</span>
            <span>{level.xpForNext} XP to next level</span>
          </div>
          <div className="h-3 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full bg-white rounded-full transition-[width] duration-700" style={{ width: `${level.progress * 100}%` }} />
          </div>
        </div>
      </div>

      {/* stat grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard icon={Flame} color="#FF4F81" label="Current streak" value={`${stats.streak} day${stats.streak === 1 ? '' : 's'}`} />
        <StatCard icon={Award} color="#FACC15" label="Longest streak" value={`${stats.longestStreak} day${stats.longestStreak === 1 ? '' : 's'}`} />
        <StatCard icon={Clock} color="#3B82F6" label="Total practice" value={formatMinutes(stats.totalSeconds)} />
        <StatCard icon={Calendar} color="#8B5CF6" label="Sessions" value={String(stats.sessionsCount)} />
        <StatCard icon={Music2} color="#22C55E" label="Pieces mastered" value={String(piecesMastered)} />
      </div>

      {/* rest day */}
      <div className="rounded-2xl bg-white border border-border p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center">
            <Coffee className="w-5 h-5 text-brand-blue" />
          </div>
          <div>
            <p className="font-bold text-navy text-sm">Need a break?</p>
            <p className="text-xs text-muted-foreground">Mark today as a rest day to protect your streak.</p>
          </div>
        </div>
        <button
          onClick={() => markRestDay(today)}
          disabled={isRestingToday}
          className="h-10 px-4 rounded-xl bg-brand-blue/10 text-brand-blue font-bold text-xs active:scale-95 transition disabled:opacity-50 tap-highlight-none"
        >
          {isRestingToday ? 'Resting ✓' : 'Rest day'}
        </button>
      </div>

      {/* weekly chart */}
      <div className="rounded-3xl bg-white border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-lg font-extrabold text-navy">This Week</h2>
          <span className="font-display text-xl font-extrabold text-brand-purple">{weekTotal} min</span>
        </div>
        <div className="flex items-end justify-between gap-2 h-40">
          {week.map((d) => {
            const h = maxMins > 0 ? (d.mins / maxMins) * 100 : 0;
            const isToday = d.date === today;
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-xs font-bold text-navy">{d.mins > 0 ? `${d.mins}m` : ''}</span>
                <div className="w-full flex-1 flex items-end">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 min-h-[3px] ${isToday ? 'bg-gradient-to-t from-brand-purple to-brand-pink' : 'bg-gradient-to-t from-brand-purple to-brand-blue'}`}
                    style={{ height: `${Math.max(h, d.mins > 0 ? 8 : 3)}%` }}
                    title={`${d.mins} min`}
                  />
                </div>
                <span className={`text-xs font-bold ${isToday ? 'text-brand-purple' : 'text-muted-foreground'}`}>{d.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* piece progress */}
      {repertoire.length > 0 && (
        <div>
          <h2 className="font-display text-lg font-extrabold text-navy mb-3">Piece Progress</h2>
          <div className="space-y-2">
            {repertoire.map(piece => {
              const pieceSessions = sessions.filter(s => s.repertoire_piece_id === piece.id);
              const totalTime = pieceSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
              const lastSession = pieceSessions[0];
              return (
                <div key={piece.id} className="rounded-2xl bg-white border border-border p-3.5">
                  <p className="font-bold text-navy text-sm">{piece.title}</p>
                  <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                    <span className="font-semibold text-brand-purple">{formatMinutes(totalTime)}</span>
                    <span>·</span>
                    <span>{pieceSessions.length} session{pieceSessions.length === 1 ? '' : 's'}</span>
                    {lastSession && (
                      <>
                        <span>·</span>
                        <span>Last: {new Date(lastSession.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* history */}
      <div>
        <h2 className="font-display text-lg font-extrabold text-navy mb-3">Practice history</h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-muted-foreground rounded-2xl bg-muted/40 border border-border p-4">No sessions yet. Start your first practice today.</p>
        ) : (
          <div className="space-y-2">
            {sessions.slice(0, 3).map((s) => (
              <div key={s.id} className="rounded-2xl bg-white border border-border p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-navy text-sm">{s.repertoire_title || 'Free practice'}</p>
                    {s.practice_type === 'technical' && <span className="text-[10px] font-bold bg-brand-green/10 text-brand-green px-1.5 py-0.5 rounded-full whitespace-nowrap">Technical</span>}
                  </div>
                  <p className="text-xs text-muted-foreground">{new Date(s.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
                  {s.note && <p className="text-xs text-muted-foreground mt-1.5 italic line-clamp-2">"{s.note}"</p>}
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-navy text-sm">{formatClock(s.duration_seconds)}</p>
                  <p className="text-xs text-brand-purple font-semibold">+{s.xp_awarded} XP</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
    </PullToRefresh>
  );
}

function StatCard({ icon: Icon, color, label, value }) {
  return (
    <div className="rounded-2xl bg-white border border-border p-4">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-2" style={{ background: `${color}1A` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="font-display text-xl font-extrabold text-navy leading-none">{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}