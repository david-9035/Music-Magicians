import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { formatMinutes, todayStr } from '@/lib/music';
import { ACHIEVEMENTS } from '@/lib/achievements';
import XpBar from '@/components/XpBar';
import StreakBadge from '@/components/StreakBadge';
import AchievementCard from '@/components/AchievementCard';
import Avatar from '@/components/Avatar';
import MissionCard from '@/components/MissionCard';
import TodoList from '@/components/TodoList';
import PullToRefresh from '@/components/PullToRefresh';

import TeacherTaskList from '@/components/child/TeacherTaskList';
import ParentGoalList from '@/components/child/ParentGoalList';
import { Flame, Clock, Music2, Play, Loader2, Trophy } from 'lucide-react';
import { cn } from '@/lib/utils';

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function Home() {
  const navigate = useNavigate();
  const { profile, sessions, repertoire, stats, unlockedKeys, loading, reload } = useUserData();

  const today = todayStr();
  const todaySeconds = useMemo(
    () => sessions.filter((s) => s.date === today).reduce((sum, s) => sum + (s.duration_seconds || 0), 0),
    [sessions, today]
  );

  if (loading || !profile) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }

  const level = stats.level;
  const avatar = {
    style: profile.avatar_style, hair: profile.avatar_hair, face: profile.avatar_face, accessory: profile.avatar_accessory,
  };
  const recentAchievements = ACHIEVEMENTS.filter((a) => unlockedKeys.has(a.key)).slice(0, 2);

  return (
    <PullToRefresh onRefresh={reload}>
    <div className="space-y-6 animate-[fadeIn_0.4s_ease]">
      {/* header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-muted/40 flex items-center justify-center overflow-hidden">
            <Avatar {...avatar} size={48} />
          </div>
          <div>
            <p className="text-muted-foreground text-sm">{greeting()},</p>
            <h1 className="font-display text-2xl font-extrabold text-navy leading-tight">{profile.display_name}</h1>
          </div>
        </div>
        <StreakBadge count={stats.streak} />
      </div>

      {/* level card */}
      <div className="rounded-3xl bg-white border border-border p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-brand-purple/10 flex items-center justify-center">
              <span className="font-display font-extrabold text-brand-purple text-sm">L{level.level}</span>
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">Level {level.level}</p>
              <p className="text-sm font-bold text-navy">{level.xpIntoLevel} / {level.xpForNext} XP</p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{level.xpRemaining} XP to go</p>
        </div>
        <XpBar progress={level.progress} height="h-2.5" />
      </div>

      {/* start practice */}
      <button
        onClick={() => navigate('/practice')}
        className="w-full h-16 rounded-2xl bg-gradient-to-r from-brand-purple to-brand-blue text-white font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none shadow-lg shadow-brand-purple/25"
      >
        <Play className="w-6 h-6 fill-current" /> Start Practice
      </button>

      {/* today's mission */}
      <MissionCard />

      {/* todo list */}
      <TodoList />

      <TeacherTaskList />
      <ParentGoalList />

      {/* mini stats */}
      <div>
        <h2 className="font-display text-lg font-extrabold text-navy mb-3">Your progress</h2>
        <div className="grid grid-cols-3 gap-3">
          <MiniStat icon={Clock} label="Today" value={formatMinutes(todaySeconds)} color="#3B82F6" />
          <MiniStat icon={Flame} label="Streak" value={`${stats.streak}d`} color="#FF4F81" />
          <MiniStat icon={Music2} label="Pieces" value={String(repertoire.length)} color="#22C55E" />
        </div>
      </div>

      {/* recent achievements */}
      {recentAchievements.length > 0 ? (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-lg font-extrabold text-navy">Achievements</h2>
            <button onClick={() => navigate('/progress')} className="text-sm font-semibold text-brand-purple">See all</button>
          </div>
          <div className="space-y-2">
            {recentAchievements.map((a) => (
              <AchievementCard key={a.key} achievementKey={a.key} unlocked />
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-muted/40 border border-border p-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-yellow/15 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-brand-yellow" />
          </div>
          <p className="text-sm text-muted-foreground">Complete your first practice to unlock an achievement.</p>
        </div>
      )}
    </div>
    </PullToRefresh>
  );
}

function MiniStat({ icon: Icon, label, value, color }) {
  return (
    <div className="rounded-2xl bg-white border border-border p-3.5">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: `${color}1A` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="font-bold text-navy text-sm leading-tight">{value}</p>
      <p className="text-[11px] text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}