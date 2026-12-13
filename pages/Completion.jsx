import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { computeLevel } from '@/lib/music';
import { ACHIEVEMENT_MAP } from '@/lib/achievements';
import XpBar from '@/components/XpBar';
import { Flame, Sparkles, ArrowRight, Music2, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function Completion() {
  const navigate = useNavigate();
  const location = useLocation();
  const data = location.state;
  const celebrated = useRef(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!data) { navigate('/', { replace: true }); return; }
    if (celebrated.current) return;
    celebrated.current = true;
    const burst = () => {
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 }, colors: ['#8B5CF6', '#3B82F6', '#22C55E', '#FACC15', '#FF4F81'] });
      if (data.leveledUp) setTimeout(() => confetti({ particleCount: 120, spread: 100, origin: { y: 0.5 }, colors: ['#8B5CF6', '#FACC15', '#FF4F81'] }), 250);
    };
    burst();
  }, [data, navigate]);

  if (!data) return null;

  const level = computeLevel(data.newXp);
  const minutes = Math.max(1, Math.round(data.durationSeconds / 60));

  const handleContinue = async () => {
    if (data.sessionId && note.trim()) {
      setSaving(true);
      try {
        await base44.entities.PracticeSession.update(data.sessionId, { note: note.trim() });
      } catch { /* non-critical */ }
      setSaving(false);
    }
    navigate('/', { replace: true });
  };

  return (
    <div className="h-screen bg-background flex flex-col">
      <div className="flex-1 overflow-y-auto flex flex-col items-center justify-center px-6 text-center py-8">
        {data.leveledUp ? (
          <div className="animate-[fadeIn_0.5s_ease]">
            <div className="text-6xl mb-4">🎉</div>
            <p className="text-brand-purple font-bold uppercase tracking-widest text-sm">Level up!</p>
            <h1 className="font-display text-5xl font-extrabold text-navy mt-2">Level {data.newLevel}</h1>
            <p className="text-muted-foreground mt-3 max-w-xs">Keep practising. Your musical journey is growing.</p>
          </div>
        ) : (
          <div className="animate-[fadeIn_0.5s_ease]">
            <div className="text-6xl mb-4">🎉</div>
            <h1 className="font-display text-4xl font-extrabold text-navy">Practice complete!</h1>
            <p className="text-muted-foreground mt-2">You practised for {minutes} minute{minutes === 1 ? '' : 's'}.</p>
          </div>
        )}

        {/* Piece info */}
        {data.pieceTitle && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-purple/10 px-4 py-2">
            <Music2 className="w-4 h-4 text-brand-purple" />
            <span className="font-bold text-brand-purple text-sm">{data.pieceTitle}</span>
          </div>
        )}

        {/* XP reward */}
        <div className="mt-6 w-full max-w-xs rounded-3xl bg-gradient-to-br from-brand-purple to-brand-blue p-6 text-white shadow-lg shadow-brand-purple/25">
          <p className="text-white/80 text-sm font-medium">You earned</p>
          <p className="font-display text-5xl font-extrabold mt-1">+{data.xpAwarded} XP</p>
          {data.missionBonus > 0 && (
            <p className="text-white/80 text-xs mt-2">Includes +{data.missionBonus} daily mission bonus</p>
          )}
        </div>

        {/* streak */}
        {data.streak > 0 && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-pink/10 px-4 py-2">
            <Flame className="w-5 h-5 text-brand-pink" />
            <span className="font-bold text-brand-pink">{data.streak} day streak</span>
          </div>
        )}

        {/* xp progress */}
        <div className="mt-6 w-full max-w-xs">
          <div className="flex justify-between text-xs text-muted-foreground mb-1.5">
            <span>Level {level.level}</span>
            <span>{level.xpRemaining} XP to Level {level.level + 1}</span>
          </div>
          <XpBar progress={level.progress} height="h-3" />
          <p className="text-xs text-muted-foreground mt-1.5">
            {data.oldXp} → {data.newXp} XP
          </p>
        </div>

        {/* new achievements */}
        {data.newAchievements && data.newAchievements.length > 0 && (
          <div className="mt-6 w-full max-w-xs space-y-2">
            <p className="text-sm font-bold text-navy flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-brand-yellow" /> New achievement unlocked</p>
            {data.newAchievements.map((k) => {
              const a = ACHIEVEMENT_MAP[k];
              return (
                <div key={k} className="rounded-2xl bg-white border border-border p-3.5 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl flex items-center justify-center text-2xl" style={{ background: `${a.color}1A` }}>{a.icon}</div>
                  <div className="text-left">
                    <p className="font-bold text-navy text-sm">{a.title}</p>
                    <p className="text-xs text-muted-foreground">{a.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Session note */}
        <div className="mt-6 w-full max-w-xs text-left">
          <label className="text-sm font-bold text-navy">What did you work on?</label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write a short note about your practice session..."
            maxLength={500}
            rows={3}
            className="w-full mt-2 rounded-2xl border border-input bg-background px-4 py-3 text-sm resize-none focus:outline-none focus:border-brand-purple"
          />
        </div>
      </div>

      <div className="shrink-0 px-6 pb-10 pt-4 safe-bottom bg-background">
        <button
          onClick={handleContinue}
          disabled={saving}
          className="w-full h-14 rounded-2xl bg-brand-purple text-white font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none shadow-lg shadow-brand-purple/30"
        >
          {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Continue <ArrowRight className="w-5 h-5" /></>}
        </button>
      </div>
    </div>
  );
}