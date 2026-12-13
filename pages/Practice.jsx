import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useUserData } from '@/lib/UserDataContext';
import {
  todayStr, formatClock, computeSessionXp, computeStats, computeLevel, normalizeStatus,
} from '@/lib/music';
import { evaluateAchievements } from '@/lib/achievements';
import { Play, Pause, Check, Loader2, Plus, Minus, Timer, X, Maximize } from 'lucide-react';
import { cn } from '@/lib/utils';
import MetronomePanel from '@/components/MetronomePanel';
import PracticeSelector from '@/components/practice/PracticeSelector';
import FullscreenTimer from '@/components/practice/FullscreenTimer';

export default function Practice() {
  const navigate = useNavigate();
  const { profile, sessions, repertoire, stats, unlockedKeys, extraXp, restDays, reload, technicalItems } = useUserData();

  const [status, setStatus] = useState('idle');
  const [elapsed, setElapsed] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState(null);
  const [targetMinutes, setTargetMinutes] = useState(20);
  const [mode, setMode] = useState('timed');
  const [metronomeFullscreen, setMetronomeFullscreen] = useState(false);
  const [timerFullscreen, setTimerFullscreen] = useState(false);

  const accumulatedRef = useRef(0);
  const startRef = useRef(0);
  const startTimestampRef = useRef(null);
  const statusRef = useRef('idle');
  const elapsedRef = useRef(0);
  const finishingRef = useRef(false);
  const metronomeSettingsRef = useRef(null);
  const metronomeWasOpenedRef = useRef(false);
  const handleMetronomeSettingsChange = useCallback((settings) => {
    metronomeSettingsRef.current = settings;
  }, []);

  // Derived value — must be before the auto-complete useEffect that references it
  const targetSeconds = targetMinutes * 60;

  useEffect(() => { statusRef.current = status; }, [status]);
  useEffect(() => {
    if (profile && !selection) {
      const initialId = profile.current_piece_id || repertoire[0]?.id || '';
      setSelection(initialId ? { type: 'repertoire', repertoireId: initialId } : { type: 'free' });
    }
  }, [profile, repertoire, selection]);

  useEffect(() => {
    if (status !== 'running') return;
    const id = setInterval(() => {
      const e = accumulatedRef.current + (Date.now() - startRef.current) / 1000;
      elapsedRef.current = e;
      setElapsed(e);
    }, 200);
    return () => clearInterval(id);
  }, [status]);

  const finish = async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    let total = accumulatedRef.current;
    if (statusRef.current === 'running') total += (Date.now() - startRef.current) / 1000;
    const durationSeconds = Math.round(total);
    if (durationSeconds < 1) {
      setError('Practice for at least a few seconds before finishing.');
      finishingRef.current = false;
      return;
    }
    setSaving(true);
    setError('');
    try {
      const today = todayStr();
      const todays = sessions.filter((s) => s.date === today);
      const practiceXpToday = todays.reduce((sum, s) => sum + (s.xp_awarded || 0), 0);
      const sessionXp = computeSessionXp(durationSeconds, practiceXpToday);
      const oldTotalXp = stats.totalXp;
      const newTotalXp = oldTotalXp + sessionXp;
      const oldLevel = stats.level.level;
      const newLevelData = computeLevel(newTotalXp);
      const leveledUp = newLevelData.level > oldLevel;

      let practiceType = 'repertoire';
      let technicalItem = null;
      let technicalItemKey = '';
      let sessionPiece = null;
      let sessionTitle = 'Free practice';

      if (selection?.type === 'technical') {
        practiceType = 'technical';
        technicalItemKey = selection.resolved?.searchKey || '';
        technicalItem = selection.resolved?.label || selection.text || 'Technical practice';
        sessionTitle = technicalItem;
      } else if (selection?.type === 'random') {
        if (repertoire.length > 0) {
          sessionPiece = repertoire[Math.floor(Math.random() * repertoire.length)];
          sessionTitle = sessionPiece.title;
        }
      } else if (selection?.type === 'repertoire') {
        sessionPiece = repertoire.find((r) => r.id === selection.repertoireId) || null;
        sessionTitle = sessionPiece?.title || 'Free practice';
      }

      const metroSettings = metronomeWasOpenedRef.current ? metronomeSettingsRef.current : null;
      const session = await base44.entities.PracticeSession.create({
        date: today,
        start_time: startTimestampRef.current || new Date().toISOString(),
        end_time: new Date().toISOString(),
        duration_seconds: durationSeconds,
        repertoire_piece_id: sessionPiece?.id || '',
        repertoire_title: sessionTitle,
        practice_type: practiceType,
        technical_item: technicalItem,
        technical_item_key: technicalItemKey,
        xp_awarded: sessionXp,
        mission_bonus: false,
        ...(metroSettings ? {
          metronome_bpm: metroSettings.bpm,
          metronome_time_signature_top: metroSettings.topNumber,
          metronome_time_signature_bottom: metroSettings.bottomNumber,
          metronome_subdivision: metroSettings.subdivision,
        } : {}),
      });
      if (metroSettings && sessionPiece) {
        try {
          await base44.entities.RepertoirePiece.update(sessionPiece.id, {
            last_bpm: metroSettings.bpm,
            last_time_signature_top: metroSettings.topNumber,
            last_time_signature_bottom: metroSettings.bottomNumber,
            last_subdivision: metroSettings.subdivision,
          });
        } catch { /* non-critical */ }
      }

      const newSessions = [...sessions, session];
      const newStats = computeStats(newSessions, extraXp, restDays);
      const piecesMastered = repertoire.filter((r) => normalizeStatus(r.status) === 'mastered').length;
      const should = evaluateAchievements({ stats: newStats, piecesCompleted: piecesMastered, piecesCount: repertoire.length });
      const newAch = should.filter((k) => !unlockedKeys.has(k));
      for (const k of newAch) {
        await base44.entities.UserAchievement.create({ achievement_key: k, unlocked_date: new Date().toISOString() });
      }

      navigate('/completion', {
        replace: true,
        state: {
          sessionId: session.id,
          pieceTitle: sessionTitle,
          durationSeconds, xpAwarded: sessionXp, sessionXp,
          missionBonus: 0, missionCompleted: false,
          streak: newStats.streak,
          leveledUp, oldLevel, newLevel: newLevelData.level,
          oldXp: oldTotalXp, newXp: newTotalXp,
          newAchievements: newAch,
        },
      });
      reload();
    } catch (e) {
      setError(e.message || 'Could not save your session. Please try again.');
      setSaving(false);
      finishingRef.current = false;
    }
  };

  // Auto-complete when countdown reaches zero (timed mode only)
  useEffect(() => {
    if (mode === 'timed' && status === 'running' && targetSeconds > 0 && elapsed >= targetSeconds && !finishingRef.current) {
      finish();
    }
  }, [elapsed, status, targetSeconds, mode]);

  if (!profile) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }

  const activePiece = selection?.type === 'repertoire' ? (repertoire.find((r) => r.id === selection.repertoireId) || null) : null;
  const progress = targetSeconds > 0 ? Math.min(1, elapsed / targetSeconds) : 0;
  const potentialXp = computeSessionXp(targetSeconds, 0);

  const start = () => {
    finishingRef.current = false;
    accumulatedRef.current = 0;
    startRef.current = Date.now();
    startTimestampRef.current = new Date().toISOString();
    setElapsed(0);
    elapsedRef.current = 0;
    setStatus('running');
    setError('');
  };

  const pause = () => {
    accumulatedRef.current += (Date.now() - startRef.current) / 1000;
    setElapsed(accumulatedRef.current);
    elapsedRef.current = accumulatedRef.current;
    setStatus('paused');
  };

  const resume = () => {
    startRef.current = Date.now();
    setStatus('running');
  };

  const handleSelect = async (sel) => {
    setSelection(sel);
    if (sel.type === 'repertoire' && sel.repertoireId) {
      try { await base44.entities.Profile.update(profile.id, { current_piece_id: sel.repertoireId }); } catch { /* non-critical */ }
    }
  };

  return (
    <>
      <div className="max-w-md mx-auto space-y-4 pb-2">
        <div className="space-y-4">
            {/* Practice selector */}
            <PracticeSelector
              repertoire={repertoire}
              selection={selection}
              onSelect={handleSelect}
              technicalItems={technicalItems}
            />

            {/* Mode toggle (idle only) */}
            {status === 'idle' && (
              <div className="flex gap-2">
                <button
                  onClick={() => setMode('timed')}
                  className={cn('flex-1 h-10 rounded-xl font-bold text-sm transition tap-highlight-none', mode === 'timed' ? 'bg-brand-purple text-white' : 'bg-white border border-border text-muted-foreground')}
                >
                  Timed
                </button>
                <button
                  onClick={() => setMode('stopwatch')}
                  className={cn('flex-1 h-10 rounded-xl font-bold text-sm transition tap-highlight-none', mode === 'stopwatch' ? 'bg-brand-purple text-white' : 'bg-white border border-border text-muted-foreground')}
                >
                  Stopwatch
                </button>
              </div>
            )}

            {/* Timer circle */}
            <div className="rounded-3xl bg-white border border-border p-6 shadow-sm flex flex-col items-center">
              <div className={cn(
                'w-48 h-48 rounded-full flex flex-col items-center justify-center transition-colors duration-500',
                status === 'running' ? 'bg-gradient-to-br from-brand-purple/10 to-brand-blue/10' : 'bg-muted/40'
              )}>
                <div className="font-display text-5xl font-extrabold text-navy tabular-nums tracking-tight">
                  {mode === 'stopwatch' ? formatClock(elapsed) : formatClock(Math.max(0, targetSeconds - elapsed))}
                </div>
                <div className="text-muted-foreground text-sm font-medium mt-1">
                  {mode === 'stopwatch' ? 'stopwatch' : <>of {formatClock(targetSeconds)}</>}
                </div>
                {mode === 'timed' && (
                  <div className="mt-4 w-32">
                    <div className="h-1.5 rounded-full bg-border overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-brand-purple to-brand-blue rounded-full transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
                    </div>
                  </div>
                )}
              </div>

              {/* Duration selector (idle, timed mode only) */}
              {status === 'idle' && mode === 'timed' && (
                <div className="w-full mt-4">
                  <p className="text-center text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">Practice for</p>
                  <div className="flex items-center justify-center gap-6">
                    <button
                      onClick={() => setTargetMinutes(m => Math.max(5, m - 5))}
                      className="w-14 h-14 rounded-full bg-muted hover:bg-muted/70 flex items-center justify-center active:scale-90 transition tap-highlight-none"
                    >
                      <Minus className="w-7 h-7 text-navy" />
                    </button>
                    <div className="text-center min-w-[100px]">
                      <div className="font-display text-4xl font-extrabold text-navy tabular-nums leading-none">{targetMinutes}</div>
                      <p className="text-sm text-muted-foreground font-medium mt-1">minutes</p>
                    </div>
                    <button
                      onClick={() => setTargetMinutes(m => Math.min(120, m + 5))}
                      className="w-14 h-14 rounded-full bg-muted hover:bg-muted/70 flex items-center justify-center active:scale-90 transition tap-highlight-none"
                    >
                      <Plus className="w-7 h-7 text-navy" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* XP preview */}
            {status === 'idle' && mode === 'timed' && (
              <div className="rounded-2xl bg-brand-purple/5 border border-brand-purple/20 p-3 text-center">
                <p className="text-sm font-bold text-brand-purple">+{potentialXp} XP for {targetMinutes} min</p>
              </div>
            )}
            {status === 'idle' && mode === 'stopwatch' && (
              <div className="rounded-2xl bg-brand-blue/5 border border-brand-blue/20 p-3 text-center">
                <p className="text-sm font-bold text-brand-blue">2 XP per minute practised</p>
              </div>
            )}

            {/* Controls */}
            {status === 'idle' && (
              <button
                onClick={start}
                className="w-full h-16 rounded-2xl bg-brand-purple text-white font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none shadow-lg shadow-brand-purple/25"
              >
                <Play className="w-6 h-6 fill-current" /> {mode === 'stopwatch' ? 'Start Stopwatch' : 'Start Practice'}
              </button>
            )}
            {status === 'running' && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={pause}
                  className="h-16 rounded-2xl bg-white border-2 border-border text-navy font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none"
                >
                  <Pause className="w-6 h-6 fill-current" /> Pause
                </button>
                <button
                  onClick={finish}
                  disabled={saving}
                  className="h-16 rounded-2xl bg-brand-green text-white font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none shadow-lg shadow-brand-green/25"
                >
                  {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Check className="w-6 h-6" /> Finish</>}
                </button>
              </div>
            )}
            {status === 'paused' && (
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={resume}
                  className="h-16 rounded-2xl bg-brand-purple text-white font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none shadow-lg shadow-brand-purple/25"
                >
                  <Play className="w-6 h-6 fill-current" /> Resume
                </button>
                <button
                  onClick={finish}
                  disabled={saving}
                  className="h-16 rounded-2xl bg-brand-green text-white font-display text-lg font-extrabold flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none shadow-lg shadow-brand-green/25"
                >
                  {saving ? <Loader2 className="w-6 h-6 animate-spin" /> : <><Check className="w-6 h-6" /> Finish</>}
                </button>
              </div>
            )}

            {(status === 'running' || status === 'paused') && (
              <button
                onClick={() => setTimerFullscreen(true)}
                className="w-full h-12 rounded-2xl bg-white border border-border text-navy font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none"
              >
                <Maximize className="w-5 h-5 text-brand-purple" /> Full Screen
              </button>
            )}

            {error && <p className="text-sm text-destructive text-center">{error}</p>}

            {/* Compact Metronome button */}
            <button
              onClick={() => { metronomeWasOpenedRef.current = true; setMetronomeFullscreen(true); }}
              className="w-full h-12 rounded-2xl bg-white border border-border text-navy font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none"
            >
              <Timer className="w-5 h-5 text-brand-purple" /> Metronome
            </button>
          </div>
        </div>

      {/* Full-screen timer / stopwatch overlay */}
      {timerFullscreen && (
        <FullscreenTimer
          mode={mode}
          status={status}
          elapsed={elapsed}
          targetSeconds={targetSeconds}
          progress={progress}
          saving={saving}
          onPause={pause}
          onResume={resume}
          onFinish={finish}
          onExit={() => setTimerFullscreen(false)}
        />
      )}

      {/* Full-screen Metronome overlay */}
      {metronomeFullscreen && (
        <div className="fixed inset-0 z-50 bg-gradient-to-br from-violet-50 via-white to-sky-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 flex flex-col">
          <div className="px-5 pt-6 pb-2 flex items-center justify-between">
            <span className="font-display font-bold text-brand-purple">Metronome</span>
            <div className="flex items-center gap-3">
              {(status === 'running' || status === 'paused') && (
                <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white border border-brand-purple/30 font-display text-base font-extrabold text-navy tabular-nums shadow-sm">
                  {formatClock(elapsed)}
                </span>
              )}
              <button
                onClick={() => setMetronomeFullscreen(false)}
                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-muted hover:bg-muted/70 text-navy font-bold text-xs transition active:scale-95 tap-highlight-none"
              >
                <X className="w-4 h-4" /> Exit
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto px-5 pb-8">
            <MetronomePanel
              fullScreen
              onSettingsChange={handleMetronomeSettingsChange}
              pieceSettings={activePiece && activePiece.last_bpm ? {
                last_bpm: activePiece.last_bpm,
                last_time_signature_top: activePiece.last_time_signature_top,
                last_time_signature_bottom: activePiece.last_time_signature_bottom,
                last_subdivision: activePiece.last_subdivision,
              } : null}
            />
          </div>
        </div>
      )}
    </>
  );
}