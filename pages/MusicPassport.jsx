import React, { useMemo } from 'react';
import { useUserData } from '@/lib/UserDataContext';
import { formatMinutes, normalizeStatus } from '@/lib/music';
import { ACHIEVEMENTS, ACHIEVEMENT_MAP } from '@/lib/achievements';
import Avatar from '@/components/Avatar';
import PassportStamp from '@/components/PassportStamp';
import PassportStampsBook from '@/components/passport/PassportStampsBook';
import { Flame, Clock, Trophy, Music2, Calendar, Star, BookOpen, Award, Zap } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getInstrumentIcon } from '@/lib/instrumentIcons';

export default function MusicPassport() {
  const { profile, sessions, repertoire, stats, unlockedKeys, userAchievements } = useUserData();

  const unlockDates = useMemo(() => {
    const map = {};
    (userAchievements || []).forEach(a => {
      map[a.achievement_key] = a.unlocked_date || a.created_date;
    });
    return map;
  }, [userAchievements]);

  const isNewStamp = (key) => {
    const date = unlockDates[key];
    if (!date) return false;
    return (Date.now() - new Date(date).getTime()) < 5 * 60 * 1000;
  };

  if (!profile) return null;

  const avatar = {
    style: profile.avatar_style, hair: profile.avatar_hair, face: profile.avatar_face, accessory: profile.avatar_accessory,
  };

  const masteredPieces = repertoire.filter((r) => normalizeStatus(r.status) === 'mastered');
  const practisingPieces = repertoire.filter((r) => normalizeStatus(r.status) === 'practising');
  const learningPieces = repertoire.filter((r) => normalizeStatus(r.status) === 'learning');

  const memberSince = profile.created_date
    ? new Date(profile.created_date).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
    : '';

  const earnedCount = ACHIEVEMENTS.filter(a => unlockedKeys.has(a.key)).length;
  const InstrumentIcon = getInstrumentIcon(profile.instrument);

  return (
    <div className="space-y-5 pb-4">
      {/* === Passport Cover === */}
      <div className="relative rounded-3xl overflow-hidden shadow-xl border-4 border-amber-900/30 dark:border-amber-700/40">
        <div className="bg-gradient-to-br from-navy via-[#1a2744] to-[#0f1828] p-6 text-white">
          {/* Gold border accent */}
          <div className="absolute inset-2 border-2 border-amber-500/30 rounded-2xl pointer-events-none" />

          <div className="relative flex items-center justify-between mb-5">
            <div className="inline-flex items-center gap-1.5">
              <InstrumentIcon className="w-5 h-5 text-amber-400" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-400">Music Passport</span>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400/60">{profile.instrument || 'Piano'}</span>
          </div>

          <div className="relative flex items-center gap-4">
            <div className="w-20 h-20 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center overflow-hidden shrink-0">
              <Avatar {...avatar} size={76} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-amber-400/60 font-semibold">Musician</p>
              <h1 className="font-display text-2xl font-extrabold truncate text-white">{profile.display_name}</h1>
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 border border-amber-500/30 px-2 py-0.5">
                <Zap className="w-3 h-3 text-amber-400" />
                <span className="text-xs font-bold text-amber-300">Level {stats.level.level} · {stats.totalXp} XP</span>
              </div>
              {memberSince && <p className="text-amber-400/40 text-[10px] mt-1">Member since {memberSince}</p>}
            </div>
          </div>
        </div>
      </div>

      {/* === Practice Journey Page === */}
      <div className="relative rounded-2xl bg-[#fdfcf7] dark:bg-[#16203a] border border-amber-900/15 dark:border-amber-700/30 shadow-md overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 28px, #000 28px, #000 29px)' }} />
        <div className="relative p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-navy dark:bg-[#2a3a66] flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-amber-400" />
            </div>
            <h2 className="font-display text-lg font-extrabold text-navy">Practice Journey</h2>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <PassportStat icon={Clock} color="#3B82F6" label="Total Practice" value={formatMinutes(stats.totalSeconds)} />
            <PassportStat icon={Calendar} color="#8B5CF6" label="Sessions" value={String(stats.sessionsCount)} />
            <PassportStat icon={Flame} color="#FF4F81" label="Current Streak" value={`${stats.streak} days`} />
            <PassportStat icon={Award} color="#FACC15" label="Longest Streak" value={`${stats.longestStreak} days`} />
          </div>
        </div>
      </div>

      {/* === Stamp Pages (paginated passport book) === */}
      <PassportStampsBook
        achievements={ACHIEVEMENTS}
        unlockedKeys={unlockedKeys}
        unlockDates={unlockDates}
        isNewStamp={isNewStamp}
        earnedCount={earnedCount}
      />

      {/* === Repertoire Visa Page === */}
      <div className="relative rounded-2xl bg-[#fdfcf7] dark:bg-[#16203a] border border-amber-900/15 dark:border-amber-700/30 shadow-md overflow-hidden">
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 28px, #000 28px, #000 29px)' }} />
        <div className="relative p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-brand-green flex items-center justify-center">
              <Music2 className="w-4 h-4 text-white" />
            </div>
            <h2 className="font-display text-lg font-extrabold text-navy">Repertoire</h2>
          </div>
          {repertoire.length === 0 ? (
            <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 border-dashed p-6 text-center">
              <Music2 className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Add pieces to start building your repertoire.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {masteredPieces.length > 0 && (
                <RepertoireGroup title="Mastered" pieces={masteredPieces} sessions={sessions} color="#22C55E" icon={Trophy} />
              )}
              {practisingPieces.length > 0 && (
                <RepertoireGroup title="Practising" pieces={practisingPieces} sessions={sessions} color="#FACC15" icon={Music2} />
              )}
              {learningPieces.length > 0 && (
                <RepertoireGroup title="Learning" pieces={learningPieces} sessions={sessions} color="#3B82F6" icon={BookOpen} />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PassportStat({ icon: Icon, color, label, value }) {
  return (
    <div className="rounded-xl bg-white dark:bg-[#1e2a4a] border border-amber-900/10 dark:border-amber-700/20 p-3.5">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: `${color}1A` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="font-display text-lg font-extrabold text-navy leading-none">{value}</p>
      <p className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wide">{label}</p>
    </div>
  );
}

function RepertoireGroup({ title, pieces, sessions, color, icon: Icon }) {
  return (
    <div className="rounded-xl bg-white dark:bg-[#1e2a4a] border border-amber-900/10 dark:border-amber-700/20 p-3">
      <div className="flex items-center gap-2 mb-2">
        <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ background: `${color}1A` }}>
          <Icon className="w-3.5 h-3.5" style={{ color }} />
        </div>
        <h3 className="font-bold text-navy text-sm">{title}</h3>
        <span className="text-xs text-muted-foreground font-medium ml-auto">{pieces.length}</span>
      </div>
      <div className="space-y-1.5">
        {pieces.map((p) => {
          const pieceSessions = sessions.filter(s => s.repertoire_piece_id === p.id);
          const totalTime = pieceSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
          return (
            <div key={p.id} className="flex items-center gap-2 py-1">
              <Star className="w-3.5 h-3.5 shrink-0" style={{ color }} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-navy truncate">{p.title}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {p.composer || 'Unknown composer'}
                  {pieceSessions.length > 0 && ` · ${formatMinutes(totalTime)} · ${pieceSessions.length} session${pieceSessions.length === 1 ? '' : 's'}`}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}