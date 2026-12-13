import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { computeStats, todayStr, normalizeStatus, getWeekdays } from '@/lib/music';
import { evaluateAchievements, ACHIEVEMENT_MAP } from '@/lib/achievements';
import { computeGoalProgress } from '@/lib/parentGoals';
import { buildWeekPractice, buildWeekGoals } from '@/lib/weeklySummary';
import { toast } from '@/components/ui/use-toast';

const UserDataContext = createContext(null);

export function UserDataProvider({ children }) {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [repertoire, setRepertoire] = useState([]);
  const [userAchievements, setUserAchievements] = useState([]);
  const [mission, setMission] = useState(null);
  const [allMissions, setAllMissions] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [teacherTasks, setTeacherTasks] = useState([]);
  const [parentGoals, setParentGoals] = useState([]);
  const [familyConnections, setFamilyConnections] = useState([]);
  const [teacherConnections, setTeacherConnections] = useState([]);
  const [connections, setConnections] = useState([]);
  const [childSnapshots, setChildSnapshots] = useState([]);
  const [managedGoals, setManagedGoals] = useState([]);
  const [managedTasks, setManagedTasks] = useState([]);
  const [restDays, setRestDays] = useState([]);
  const [teacherRequests, setTeacherRequests] = useState([]);
  const [technicalItems, setTechnicalItems] = useState([]);
  const [imports, setImports] = useState([]);
  const [pendingImports, setPendingImports] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  async function ensureConnectionNumber(p) {
    if (p.connection_number) return p;
    try {
      const lookups = await base44.entities.ConnectionLookup.list('-connection_number', 1);
      const maxNum = lookups && lookups.length ? (lookups[0].connection_number || 0) : 0;
      const newNum = maxNum + 1;
      await base44.entities.Profile.update(p.id, { connection_number: newNum });
      await base44.entities.ConnectionLookup.create({
        child_user_id: user.id, connection_number: newNum, child_display_name: p.display_name,
      });
      return { ...p, connection_number: newNum };
    } catch { return p; }
  }

  const loadAll = useCallback(async () => {
    if (!user?.id) return;
    try {
      setLoading(true);
      // Admin is recognised server-side by email. Check first so the admin
      // bypasses onboarding and normal role loading. The email itself never
      // reaches the frontend — only this boolean does.
      try {
        const adminRes = await base44.functions.invoke('getMyAdminStatus', {});
        if (adminRes.data?.isAdmin) {
          setProfile({ id: null, display_name: 'Admin', role: 'admin', onboarded: true });
          setIsAdmin(true);
          setError(null);
          setLoading(false);
          return;
        }
      } catch { /* non-critical — treat as non-admin */ }
      setIsAdmin(false);
      // Load the global technical-exercise catalogue (read-open).
      try { setTechnicalItems(await base44.entities.TechnicalItem.list('-label', 200) || []); } catch { /* non-critical */ }
      const profiles = await base44.entities.Profile.filter({ created_by_id: user.id });
      const p = profiles && profiles.length ? profiles[0] : null;
      if (!p) { setProfile(null); setLoading(false); return; }

      let currentProfile = p;
      if (!p.connection_number) {
        currentProfile = await ensureConnectionNumber(p);
      }
      setProfile(currentProfile);

      if (!currentProfile.role || currentProfile.role === 'child' || currentProfile.role === 'adult') {
        await loadChildData(currentProfile);
      } else if (currentProfile.role === 'parent') {
        await loadParentData();
      } else if (currentProfile.role === 'teacher') {
        await loadTeacherData();
      }
      setError(null);
    } catch (e) {
      setError(e.message || 'Could not load your data');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  async function loadChildData(p) {
    // Core child data — must never be blocked by the optional HistoricalPracticeImport fetch.
    const [sess, rep, achs, missions, tks, ttasks, pgoals, famConns, teachConns, restDaysData] = await Promise.all([
      base44.entities.PracticeSession.filter({ created_by_id: user.id }, '-date'),
      base44.entities.RepertoirePiece.filter({ created_by_id: user.id }, '-created_date'),
      base44.entities.UserAchievement.filter({ created_by_id: user.id }),
      base44.entities.DailyMission.filter({ created_by_id: user.id }, '-date'),
      base44.entities.TodoTask.filter({ created_by_id: user.id }, '-created_date'),
      base44.entities.TeacherTask.filter({ student_user_id: user.id }, '-date'),
      base44.entities.ParentGoal.filter({ child_user_id: user.id }, '-created_date'),
      base44.entities.FamilyConnection.filter({ child_user_id: user.id }),
      base44.entities.TeacherStudentConnection.filter({ student_user_id: user.id }),
      base44.entities.RestDay.filter({ created_by_id: user.id }),
    ]);

    setSessions(sess || []);
    setRepertoire(rep || []);
    setUserAchievements(achs || []);
    setAllMissions(missions || []);
    setTasks(tks || []);
    setTeacherTasks(ttasks || []);
    setParentGoals(pgoals || []);
    setFamilyConnections(famConns || []);
    setTeacherConnections(teachConns || []);
    setRestDays(restDaysData || []);

    // Optional Previous-Practice-Import records — load resiliently so a failure
    // here can never prevent the core child data above from displaying.
    let histImports = [];
    try {
      histImports = await base44.entities.HistoricalPracticeImport.filter({ created_by_id: user.id }, '-requested_at') || [];
    } catch { /* entity/query unavailable — non-critical */ }
    setImports(histImports);

    // Authoritative goal-progress write-back: derive each goal's progress from
    // this child's actual PracticeSessions and persist it, so Parent/Teacher
    // dashboards read the same authoritative values (RLS blocks them from
    // reading the child's sessions). Runs on every load (mount, refresh,
    // login, reload after practice) — no separate per-role progress is kept.
    let goalXpJustAwarded = 0;
    try {
      const sArr = sess || [];
      let goalsChanged = false;
      const synced = (pgoals || []).map((g) => {
        const p = computeGoalProgress(g, sArr);
        const desired = {
          current_progress: p.progress,
          completed: p.completed,
          completed_at: p.completed_at || null,
          first_activity_at: p.first_activity_at || null,
          sessions_in_period: p.sessions_in_period || 0,
        };
        const same =
          (g.current_progress || 0) === desired.current_progress &&
          !!g.completed === desired.completed &&
          (g.completed_at || null) === desired.completed_at &&
          (g.first_activity_at || null) === desired.first_activity_at &&
          (g.sessions_in_period || 0) === desired.sessions_in_period;
        // Goal-completion XP: award +5 once per new completion. The completed_at
        // timestamp is unique per completed period, so storing it as the
        // last-awarded marker guarantees refresh / re-sync never re-awards the
        // same completion; a new period (recurring goal) yields a new completed_at.
        let xpAwarded = g.xp_awarded || 0;
        let lastXpAt = g.last_xp_awarded_completion_at || null;
        let justAwarded = 0;
        if (p.completed && p.completed_at && p.completed_at !== lastXpAt) {
          justAwarded = 5;
          xpAwarded += 5;
          lastXpAt = p.completed_at;
        }
        if (!same || justAwarded) {
          goalsChanged = true;
          base44.entities.ParentGoal.update(g.id, {
            ...desired,
            xp_awarded: xpAwarded,
            last_xp_awarded_completion_at: lastXpAt,
          }).catch(() => {});
        }
        if (justAwarded) goalXpJustAwarded += justAwarded;
        return { ...g, ...desired, xp_awarded: xpAwarded, last_xp_awarded_completion_at: lastXpAt };
      });
      if (goalsChanged) setParentGoals(synced);
      if (goalXpJustAwarded > 0) {
        toast({ title: 'Goal completed! ✓', description: `+${goalXpJustAwarded} XP` });
      }
    } catch { /* non-critical */ }

    // Sync parent_user_id on pending teacher connections if child has active family connection
    const activeFam = (famConns || []).filter(c => c.status === 'active');
    if (activeFam.length > 0 && teachConns && teachConns.length > 0) {
      for (const tc of teachConns) {
        if (tc.status === 'pending' && !tc.parent_user_id) {
          try {
            await base44.entities.TeacherStudentConnection.update(tc.id, {
              parent_user_id: activeFam[0].parent_user_id,
              parent_name: activeFam[0].parent_name || '',
            });
          } catch { /* non-critical */ }
        }
      }
    }

    // Ensure today's mission exists
    const t = todayStr();
    let m = (missions || []).find((x) => x.date === t);
    if (!m) {
      m = await base44.entities.DailyMission.create({
        date: t, mission_text: '', completed: false, bonus_awarded: false, xp_awarded: 0,
      });
    }
    setMission(m);

    // Update ChildDataSnapshot
    await updateSnapshotFromData(p, sess || [], rep || [], achs || [], tks || [], missions || [], famConns || [], teachConns || [], restDaysData || [], histImports || [], (pgoals || []).reduce((s, g) => s + (g.xp_awarded || 0), 0) + goalXpJustAwarded, pgoals || []);
  }

  async function loadParentData() {
    const [conns, goals, teacherReqs] = await Promise.all([
      base44.entities.FamilyConnection.filter({ parent_user_id: user.id }),
      base44.entities.ParentGoal.filter({ parent_user_id: user.id }, '-created_date'),
      base44.entities.TeacherStudentConnection.filter({ parent_user_id: user.id }),
    ]);
    setConnections(conns || []);
    setManagedGoals(goals || []);
    setTeacherRequests(teacherReqs || []);
    let pendingImp = [];
    try {
      pendingImp = await base44.entities.HistoricalPracticeImport.filter({ parent_user_id: user.id }, '-requested_at') || [];
    } catch { /* entity/query unavailable — non-critical */ }
    setPendingImports(pendingImp);
    const snapshots = await base44.entities.ChildDataSnapshot.list();
    setChildSnapshots(snapshots || []);
  }

  async function loadTeacherData() {
    const [conns, ttasks, goals] = await Promise.all([
      base44.entities.TeacherStudentConnection.filter({ teacher_user_id: user.id }),
      base44.entities.TeacherTask.filter({ teacher_user_id: user.id }, '-date'),
      base44.entities.ParentGoal.filter({ parent_user_id: user.id }, '-created_date'),
    ]);
    setConnections(conns || []);
    setManagedTasks(ttasks || []);
    setManagedGoals(goals || []);
    const snapshots = await base44.entities.ChildDataSnapshot.list();
    setChildSnapshots(snapshots || []);
  }

  async function updateSnapshotFromData(p, sess, rep, achs, tks, missions, famConns, teachConns, restDaysArr = [], importsArr = [], goalXpVal = 0, pgoalsArr = []) {
    try {
      const importXpVal = (importsArr || []).reduce((s, i) => s + (i.xp_awarded || 0), 0);
      const importSecondsVal = (importsArr || []).filter((i) => i.completed).reduce((s, i) => s + (i.imported_seconds || 0), 0);
      const extraXpVal = tks.reduce((s, t) => s + (t.xp_awarded || 0), 0)
        + missions.reduce((s, m) => s + (m.xp_awarded || 0), 0)
        + achs.reduce((s, ua) => s + (ACHIEVEMENT_MAP[ua.achievement_key]?.xp || 0), 0)
        + importXpVal
        + (goalXpVal || 0);
      const stats = computeStats(sess, extraXpVal, restDaysArr);
      const piecesMasteredCount = rep.filter((r) => normalizeStatus(r.status) === 'mastered').length;
      const activeFam = famConns.filter(c => c.status === 'active');
      const activeTeach = teachConns.filter(c => c.status === 'active');
      const visibleTo = [
        ...activeFam.map(c => c.parent_user_id),
        ...activeTeach.map(c => c.teacher_user_id),
      ];

      const weekMinutes = getWeekdays().map(d =>
        sess.filter(s => s.date === d).reduce((sum, s) => sum + (s.duration_seconds || 0), 0) / 60
      );

      const weekPr = buildWeekPractice(sess);
      const weekGoals = buildWeekGoals(pgoalsArr);
      const data = {
        child_user_id: user.id,
        child_display_name: p.display_name,
        child_instrument: p.instrument,
        avatar_style: p.avatar_style,
        avatar_hair: p.avatar_hair,
        avatar_face: p.avatar_face,
        avatar_accessory: p.avatar_accessory,
        level: stats.level.level,
        total_xp: stats.totalXp,
        current_streak: stats.streak,
        longest_streak: stats.longestStreak,
        app_practice_seconds: stats.totalSeconds,
        imported_practice_seconds: importSecondsVal,
        total_practice_seconds: stats.totalSeconds + importSecondsVal,
        sessions_count: stats.sessionsCount,
        pieces_count: rep.length,
        pieces_mastered: piecesMasteredCount,
        achievements_count: achs.length,
        week_minutes: weekMinutes.map(m => Math.round(m)),
        week_sessions_count: weekPr.sessionsCount,
        week_pieces: weekPr.pieces,
        week_technical: weekPr.technical,
        week_xp: weekPr.weekXp,
        week_goals_completed: weekGoals.goalsCompleted,
        week_goals_in_progress: weekGoals.goalsInProgress,
        week_goals_not_completed: weekGoals.goalsNotCompleted,
        today_seconds: sess.filter((s) => s.date === todayStr()).reduce((a, s) => a + (s.duration_seconds || 0), 0),
        repertoire_practice: (() => {
          const m = new Map();
          for (const s of sess) {
            if (s.practice_type !== 'repertoire' || !s.repertoire_title) continue;
            m.set(s.repertoire_title, (m.get(s.repertoire_title) || 0) + (s.duration_seconds || 0));
          }
          return Array.from(m.entries())
            .map(([title, seconds]) => ({ title, seconds }))
            .sort((a, b) => b.seconds - a.seconds);
        })(),
        technical_practice: (() => {
          const m = new Map();
          for (const s of sess) {
            if (s.practice_type !== 'technical' || !s.technical_item) continue;
            const k = s.technical_item_key || s.technical_item;
            const cur = m.get(k);
            if (cur) cur.seconds += s.duration_seconds || 0;
            else m.set(k, { label: s.technical_item, key: k, seconds: s.duration_seconds || 0 });
          }
          return Array.from(m.values()).sort((a, b) => b.seconds - a.seconds);
        })(),
        visible_to: visibleTo,
      };

      const snapshots = await base44.entities.ChildDataSnapshot.filter({ created_by_id: user.id });
      if (snapshots && snapshots.length) {
        await base44.entities.ChildDataSnapshot.update(snapshots[0].id, data);
      } else {
        await base44.entities.ChildDataSnapshot.create(data);
      }
    } catch { /* non-critical */ }
  }

  useEffect(() => { loadAll(); }, [loadAll]);

  // Live-sync HistoricalPracticeImport records so a child sees a parent's
  // approval (and a parent sees a child's request) without a manual refresh.
  useEffect(() => {
    if (!user?.id) return;
    const upsert = (list, rec, evt) => {
      if (evt.type === 'delete') return list.filter((i) => i.id !== rec.id);
      const idx = list.findIndex((i) => i.id === rec.id);
      if (idx < 0) return evt.type === 'create' ? [rec, ...list] : list;
      const next = list.slice();
      next[idx] = { ...next[idx], ...rec };
      return next;
    };
    let unsubscribe;
    try {
      if (!base44.entities.HistoricalPracticeImport || typeof base44.entities.HistoricalPracticeImport.subscribe !== 'function') return;
      unsubscribe = base44.entities.HistoricalPracticeImport.subscribe((event) => {
        const rec = event && event.data;
        if (!rec) return;
        if (rec.created_by_id === user.id) setImports((prev) => upsert(prev, rec, event));
        if (rec.parent_user_id === user.id) setPendingImports((prev) => upsert(prev, rec, event));
      });
    } catch { /* entity unavailable — non-critical */ }
    return () => { try { if (unsubscribe) unsubscribe(); } catch { /* non-critical */ } };
  }, [user?.id]);

  // Live-sync ParentGoal progress so the Parent/Teacher dashboard reflects
  // the progress, completion status and timing the child writes back to a
  // goal. The goal record is the single authoritative source — no second
  // locally-stored progress is kept on the parent side.
  useEffect(() => {
    if (!user?.id) return;
    const unsubscribe = base44.entities.ParentGoal.subscribe((event) => {
      const rec = event && event.data;
      if (!rec) return;
      // Only goals owned by this user (as parent or teacher, by parent_user_id).
      if (rec.parent_user_id !== user.id) return;
      setManagedGoals((prev) => {
        if (event.type === 'delete') return prev.filter((g) => g.id !== event.id);
        const idx = prev.findIndex((g) => g.id === event.id);
        if (event.type === 'create' && idx < 0) return [rec, ...prev];
        if (idx < 0) return prev;
        const next = prev.slice();
        next[idx] = { ...next[idx], ...rec };
        return next;
      });
    });
    return unsubscribe;
  }, [user?.id]);

  const piecesMastered = useMemo(
    () => repertoire.filter((r) => normalizeStatus(r.status) === 'mastered').length,
    [repertoire]
  );

  const extraXp = useMemo(() => {
    const todoXp = tasks.reduce((s, t) => s + (t.xp_awarded || 0), 0);
    const missionXp = allMissions.reduce((s, m) => s + (m.xp_awarded || 0), 0);
    const achievementXp = userAchievements.reduce((s, ua) => {
      const def = ACHIEVEMENT_MAP[ua.achievement_key];
      return s + (def?.xp || 0);
    }, 0);
    const importXp = imports.reduce((s, i) => s + (i.xp_awarded || 0), 0);
    const goalXp = parentGoals.reduce((s, g) => s + (g.xp_awarded || 0), 0);
    return todoXp + missionXp + achievementXp + importXp + goalXp;
  }, [tasks, allMissions, userAchievements, imports, parentGoals]);

  const stats = useMemo(() => computeStats(sessions, extraXp, restDays), [sessions, extraXp, restDays]);
  const unlockedKeys = useMemo(() => new Set(userAchievements.map((a) => a.achievement_key)), [userAchievements]);

  const checkAchievements = useCallback(async () => {
    const should = evaluateAchievements({ stats, piecesCompleted: piecesMastered, piecesCount: repertoire.length });
    const newKeys = should.filter((k) => !unlockedKeys.has(k));
    for (const k of newKeys) {
      await base44.entities.UserAchievement.create({
        achievement_key: k, unlocked_date: new Date().toISOString(),
      });
    }
    if (newKeys.length > 0) await loadAll();
    return newKeys;
  }, [stats, piecesMastered, repertoire, unlockedKeys, loadAll]);

  const markRestDay = useCallback(async (dateStr) => {
    try {
      const existing = restDays.find(r => r.date === dateStr);
      if (existing) return;
      await base44.entities.RestDay.create({ date: dateStr });
      await loadAll();
    } catch { /* non-critical */ }
  }, [restDays, loadAll]);

  const value = {
    user, profile, sessions, repertoire, userAchievements, mission, allMissions, tasks,
    teacherTasks, parentGoals, familyConnections, teacherConnections,
    connections, childSnapshots, managedGoals, managedTasks, teacherRequests,
    stats, piecesMastered, piecesCompleted: piecesMastered, extraXp, restDays, markRestDay,
    unlockedKeys, technicalItems, imports, pendingImports,
    loading, error, reload: loadAll,
    setProfile, setMission, setTasks, checkAchievements,
    isAdmin,
  };

  return <UserDataContext.Provider value={value}>{children ?? <Outlet />}</UserDataContext.Provider>;
}

export const useUserData = () => useContext(UserDataContext);