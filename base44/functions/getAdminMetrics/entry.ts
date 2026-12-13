import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { isAdminUser } from '../../shared/admin.ts';
import { ymd, dayKey, startOfDay, endOfDay, addDays, mondayOf, startOfMonth, all } from '../../shared/adminData.ts';

// Read-only admin analytics aggregation. Enforces admin auth server-side.
// Loads authoritative app data via the service role (bypasses RLS) and
// returns compact aggregated metrics. Never returns user emails.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (!isAdminUser(user)) return Response.json({ error: 'Admin access required' }, { status: 403 });

    let body = {};
    try { body = await req.json(); } catch {}
    const rangeKey = body.range || '30d';
    const now = new Date();
    const today = startOfDay(now);
    const weekStart = mondayOf(now);
    const monthStart = startOfMonth(now);
    let rangeStart, rangeEnd = endOfDay(now);
    let rangeDays = 30;
    if (rangeKey === 'today') { rangeStart = today; rangeDays = 1; }
    else if (rangeKey === '7d') { rangeStart = addDays(today, -6); rangeDays = 7; }
    else if (rangeKey === '90d') { rangeStart = addDays(today, -89); rangeDays = 90; }
    else if (rangeKey === 'custom') {
      rangeStart = body.from ? startOfDay(new Date(body.from)) : addDays(today, -29);
      rangeEnd = body.to ? endOfDay(new Date(body.to)) : endOfDay(now);
      rangeDays = Math.max(1, Math.round((rangeEnd - rangeStart) / 86400000) + 1);
    } else { rangeStart = addDays(today, -29); rangeDays = 30; }

    const rangeStartKey = ymd(rangeStart);
    const rangeEndKey = ymd(rangeEnd);
    const weekStartKey = ymd(weekStart);
    const todayKey = ymd(today);
    const monthStartKey = ymd(monthStart);
    const inRange = (dk) => dk && dk >= rangeStartKey && dk <= rangeEndKey;
    const inWeek = (dk) => dk && dk >= weekStartKey && dk <= todayKey;
    const inMonth = (dk) => dk && dk >= monthStartKey && dk <= todayKey;
    const isToday = (dk) => dk === todayKey;

    const [users, profiles, sessions, goals, imports, familyConns, teacherConns] = await Promise.all([
      all(base44.asServiceRole.entities.User),
      all(base44.asServiceRole.entities.Profile),
      all(base44.asServiceRole.entities.PracticeSession),
      all(base44.asServiceRole.entities.ParentGoal),
      all(base44.asServiceRole.entities.HistoricalPracticeImport),
      all(base44.asServiceRole.entities.FamilyConnection),
      all(base44.asServiceRole.entities.TeacherStudentConnection),
    ]);

    const profileByUser = new Map();
    for (const p of profiles) if (p.created_by_id) profileByUser.set(p.created_by_id, p);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const roleOf = (u) => {
      if (isAdminUser(u)) return 'admin';
      const p = profileByUser.get(u.id);
      return (p && p.role) || 'pending';
    };

    // Sessions indexed by user
    const sessionsByUser = new Map();
    const daysByUser = new Map();
    for (const s of sessions) {
      const uid = s.created_by_id;
      if (!uid) continue;
      const dk = s.date ? dayKey(s.date) : dayKey(s.created_date);
      if (!sessionsByUser.has(uid)) sessionsByUser.set(uid, []);
      sessionsByUser.get(uid).push({ dk, dur: s.duration_seconds || 0, xp: s.xp_awarded || 0 });
      if (!daysByUser.has(uid)) daysByUser.set(uid, new Set());
      if (dk) daysByUser.get(uid).add(dk);
    }

    // ---- Overview ----
    const totalUsers = users.length;
    let newUsersThisWeek = 0, newUsersThisMonth = 0, newUsersInRange = 0;
    for (const u of users) {
      const dk = dayKey(u.created_date);
      if (inWeek(dk)) newUsersThisWeek++;
      if (inMonth(dk)) newUsersThisMonth++;
      if (inRange(dk)) newUsersInRange++;
    }
    const countActive = (filter) => {
      let n = 0;
      for (const [, days] of daysByUser) {
        for (const dk of days) { if (filter(dk)) { n++; break; } }
      }
      return n;
    };
    const activeToday = countActive(isToday);
    const activeThisWeek = countActive(inWeek);
    const activeThisMonth = countActive(inMonth);
    const activeInRange = countActive(inRange);

    let practiceMinThisWeek = 0, practiceMinThisMonth = 0, practiceMinInRange = 0, sessInRange = 0;
    let xpInRange = 0, xpThisWeek = 0, xpThisMonth = 0;
    for (const s of sessions) {
      const dk = s.date ? dayKey(s.date) : dayKey(s.created_date);
      const dur = (s.duration_seconds || 0) / 60;
      const xp = s.xp_awarded || 0;
      if (inWeek(dk)) { practiceMinThisWeek += dur; xpThisWeek += xp; }
      if (inMonth(dk)) { practiceMinThisMonth += dur; xpThisMonth += xp; }
      if (inRange(dk)) { practiceMinInRange += dur; sessInRange++; xpInRange += xp; }
    }
    // Goal completion XP (5 per completion) + import XP, attributed by completion date
    const goalCompInRange = goals.filter((g) => inRange(dayKey(g.completed_at))).length;
    const goalCompThisWeek = goals.filter((g) => inWeek(dayKey(g.completed_at))).length;
    const goalCompThisMonth = goals.filter((g) => inMonth(dayKey(g.completed_at))).length;
    xpInRange += goalCompInRange * 5; xpThisWeek += goalCompThisWeek * 5; xpThisMonth += goalCompThisMonth * 5;
    for (const im of imports) {
      if (!im.completed) continue;
      const dk = dayKey(im.decided_at);
      if (inRange(dk)) xpInRange += im.xp_awarded || 0;
      if (inWeek(dk)) xpThisWeek += im.xp_awarded || 0;
      if (inMonth(dk)) xpThisMonth += im.xp_awarded || 0;
    }

    // ---- User breakdown ----
    const breakdown = {};
    const ensure = (r) => { if (!breakdown[r]) breakdown[r] = { total: 0, newInRange: 0, activeInRange: 0 }; };
    for (const u of users) { const r = roleOf(u); ensure(r); breakdown[r].total++; if (inRange(dayKey(u.created_date))) breakdown[r].newInRange++; }
    for (const [uid, days] of daysByUser) {
      let active = false;
      for (const dk of days) if (inRange(dk)) { active = true; break; }
      if (!active) continue;
      const u = userMap.get(uid);
      if (u) { const r = roleOf(u); ensure(r); breakdown[r].activeInRange++; }
    }

    // ---- Practice analytics ----
    const useWeeks = rangeDays > 35;
    const practiceSeries = [];
    if (useWeeks) {
      let w = mondayOf(rangeStart);
      while (w <= today) {
        const wk = ymd(w), wEnd = ymd(addDays(w, 6));
        let minutes = 0, sess = 0;
        for (const s of sessions) { const dk = s.date ? dayKey(s.date) : dayKey(s.created_date); if (dk && dk >= wk && dk <= wEnd) { minutes += (s.duration_seconds || 0) / 60; sess++; } }
        practiceSeries.push({ label: wk, minutes: Math.round(minutes), sessions: sess });
        w = addDays(w, 7);
      }
    } else {
      let d = startOfDay(rangeStart);
      while (d <= today) {
        const dk = ymd(d);
        let minutes = 0, sess = 0;
        for (const s of sessions) { const sdk = s.date ? dayKey(s.date) : dayKey(s.created_date); if (sdk === dk) { minutes += (s.duration_seconds || 0) / 60; sess++; } }
        practiceSeries.push({ label: dk, minutes: Math.round(minutes), sessions: sess });
        d = addDays(d, 1);
      }
    }
    const avgSessionDurationMin = sessInRange ? Math.round((practiceMinInRange / sessInRange) * 10) / 10 : 0;
    const avgPracticeMinutesPerActiveUser = activeInRange ? Math.round((practiceMinInRange / activeInRange) * 10) / 10 : 0;
    let practisedThisWeek = 0, p1 = 0, p3 = 0, p5 = 0, p7 = 0;
    for (const [, days] of daysByUser) {
      let inWeekDays = 0, inRangeDays = 0;
      for (const dk of days) { if (inWeek(dk)) inWeekDays++; if (inRange(dk)) inRangeDays++; }
      if (inWeekDays >= 1) practisedThisWeek++;
      if (inRangeDays >= 1) p1++;
      if (inRangeDays >= 3) p3++;
      if (inRangeDays >= 5) p5++;
      if (inRangeDays >= 7) p7++;
    }

    // ---- Weekly activity (last N weeks, N scaled to range) ----
    const weekCount = Math.max(4, Math.ceil(rangeDays / 7));
    const weeklyActivity = [];
    let wcur = mondayOf(today);
    for (let i = 0; i < weekCount; i++) {
      const wk = ymd(wcur), wEnd = ymd(addDays(wcur, 6));
      const wEndC = wEnd > todayKey ? todayKey : wEnd;
      const activeSet = new Set();
      let sessionsW = 0, minutesW = 0, goalsW = 0;
      for (const s of sessions) { const dk = s.date ? dayKey(s.date) : dayKey(s.created_date); if (dk && dk >= wk && dk <= wEndC) { sessionsW++; minutesW += (s.duration_seconds || 0) / 60; if (s.created_by_id) activeSet.add(s.created_by_id); } }
      for (const g of goals) { const dk = dayKey(g.completed_at); if (dk && dk >= wk && dk <= wEndC) goalsW++; }
      weeklyActivity.unshift({ weekStart: wk, activeUsers: activeSet.size, practisingUsers: activeSet.size, sessions: sessionsW, minutes: Math.round(minutesW), goalsCompleted: goalsW });
      wcur = addDays(wcur, -7);
    }

    // ---- Goals ----
    const goalsCreated = goals.length;
    const goalsCompleted = goals.filter((g) => g.completed).length;
    const completionRate = goalsCreated ? Math.round((goalsCompleted / goalsCreated) * 100) : null;
    const activeGoals = goals.filter((g) => !g.completed && dayKey(g.start_date) <= todayKey && dayKey(g.end_date) >= todayKey).length;
    const incompleteGoals = goals.filter((g) => !g.completed).length;
    const parentCreated = goals.filter((g) => g.created_by_role === 'parent').length;
    const teacherCreated = goals.filter((g) => g.created_by_role === 'teacher').length;
    const parentCompleted = goals.filter((g) => g.completed && g.created_by_role === 'parent').length;
    const teacherCompleted = goals.filter((g) => g.completed && g.created_by_role === 'teacher').length;

    // ---- Connections ----
    const activeFamily = familyConns.filter((c) => c.status === 'active').length;
    const activeTeacher = teacherConns.filter((c) => c.status === 'active').length;
    const pendingFamily = familyConns.filter((c) => c.status === 'pending').length;
    const pendingTeacher = teacherConns.filter((c) => c.status === 'pending').length;
    const familyChildSet = new Set();
    for (const c of familyConns) if (c.status === 'active' && c.child_user_id) familyChildSet.add(c.child_user_id);
    const teacherChildSet = new Set();
    for (const c of teacherConns) if (c.status === 'active' && c.student_user_id) teacherChildSet.add(c.student_user_id);
    let childrenWithBoth = 0;
    for (const cid of familyChildSet) if (teacherChildSet.has(cid)) childrenWithBoth++;

    // ---- Funnel ----
    const registered = users.length;
    const activeConnUsers = new Set();
    for (const c of familyConns) if (c.status === 'active') { activeConnUsers.add(c.parent_user_id); activeConnUsers.add(c.child_user_id); }
    for (const c of teacherConns) if (c.status === 'active') { activeConnUsers.add(c.teacher_user_id); activeConnUsers.add(c.student_user_id); }
    let onboarded = 0, connected = 0, startedPractice = 0, returned = 0, practisedAgain = 0;
    for (const u of users) {
      const p = profileByUser.get(u.id);
      if (p && p.onboarded) onboarded++;
      if (activeConnUsers.has(u.id)) connected++;
      const sess = sessionsByUser.get(u.id) || [];
      if (sess.length >= 1) startedPractice++;
      if (sess.length >= 2) practisedAgain++;
      const days = daysByUser.get(u.id);
      if (days && days.size >= 2) returned++;
    }
    const pct = (n) => registered ? Math.round((n / registered) * 100) : 0;

    // ---- Retention (signup cohorts, practice-based activity) ----
    const cohortMap = new Map();
    for (const u of users) {
      const cdk = dayKey(u.created_date); if (!cdk) continue;
      const wk = ymd(mondayOf(new Date(cdk)));
      if (!cohortMap.has(wk)) cohortMap.set(wk, []);
      cohortMap.get(wk).push(u);
    }
    const retentionCohorts = [];
    for (const [wk, ulist] of cohortMap) {
      const size = ulist.length;
      let d1 = 0, d7 = 0, w4 = 0;
      for (const u of ulist) {
        const cdk = dayKey(u.created_date); if (!cdk) continue;
        const c0 = new Date(cdk);
        const days = daysByUser.get(u.id);
        if (!days) continue;
        if (days.has(ymd(addDays(c0, 1)))) d1++;
        if (days.has(ymd(addDays(c0, 7)))) d7++;
        const w4s = ymd(addDays(c0, 22)), w4e = ymd(addDays(c0, 28));
        for (const dk of days) { if (dk >= w4s && dk <= w4e) { w4++; break; } }
      }
      retentionCohorts.push({
        cohortLabel: wk, newUsers: size, enoughData: size >= 5,
        day1: size >= 5 ? Math.round((d1 / size) * 100) : null,
        day7: size >= 5 ? Math.round((d7 / size) * 100) : null,
        week4: size >= 5 ? Math.round((w4 / size) * 100) : null,
      });
    }
    retentionCohorts.sort((a, b) => b.cohortLabel.localeCompare(a.cohortLabel));

    // ---- Practice retention ----
    const prCohortMap = new Map();
    for (const [uid, sess] of sessionsByUser) {
      let firstDay = null;
      for (const s of sess) if (s.dk && (!firstDay || s.dk < firstDay)) firstDay = s.dk;
      if (!firstDay) continue;
      const wk = ymd(mondayOf(new Date(firstDay)));
      if (!prCohortMap.has(wk)) prCohortMap.set(wk, []);
      prCohortMap.get(wk).push({ firstDay, days: daysByUser.get(uid) });
    }
    const practiceRetention = [];
    for (const [wk, arr] of prCohortMap) {
      const size = arr.length;
      let w2 = 0, w3 = 0, w4 = 0;
      for (const e of arr) {
        const f = new Date(e.firstDay);
        const inWin = (s, n) => { for (const dk of e.days) { if (dk >= ymd(addDays(f, s)) && dk <= ymd(addDays(f, n))) return true; } return false; };
        if (inWin(7, 13)) w2++;
        if (inWin(14, 20)) w3++;
        if (inWin(21, 27)) w4++;
      }
      practiceRetention.push({
        cohortLabel: wk, week1Users: size, enoughData: size >= 5,
        week2: size >= 5 ? Math.round((w2 / size) * 100) : null,
        week3: size >= 5 ? Math.round((w3 / size) * 100) : null,
        week4: size >= 5 ? Math.round((w4 / size) * 100) : null,
      });
    }
    practiceRetention.sort((a, b) => b.cohortLabel.localeCompare(a.cohortLabel));

    const rangeLabels = { today: 'Today', '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days', custom: 'Custom' };
    const rangeLabel = rangeKey === 'custom' ? `${rangeStartKey} → ${rangeEndKey}` : rangeLabels[rangeKey];

    return Response.json({
      range: { key: rangeKey, label: rangeLabel, from: rangeStartKey, to: rangeEndKey, unit: useWeeks ? 'week' : 'day' },
      overview: {
        totalUsers, newUsersThisWeek, newUsersThisMonth, newUsersInRange,
        activeToday, activeThisWeek, activeThisMonth, activeInRange,
        totalSessions: sessions.length,
        practiceMinutesThisWeek: Math.round(practiceMinThisWeek),
        practiceMinutesThisMonth: Math.round(practiceMinThisMonth),
        practiceMinutesInRange: Math.round(practiceMinInRange),
        goalsCompletedThisWeek: goalCompThisWeek,
        goalsCompletedThisMonth: goalCompThisMonth,
        goalsCompletedInRange: goalCompInRange,
        xpThisWeek: Math.round(xpThisWeek), xpThisMonth: Math.round(xpThisMonth), xpInRange: Math.round(xpInRange),
        activeFamilyConnections: activeFamily, activeTeacherConnections: activeTeacher,
      },
      userBreakdown: breakdown,
      practice: {
        series: practiceSeries, unit: useWeeks ? 'week' : 'day',
        avgSessionDurationMin, avgPracticeMinutesPerActiveUser,
        practisedThisWeek, practised1Day: p1, practised3Days: p3, practised5Days: p5, practised7Days: p7,
      },
      weeklyActivity,
      goals: {
        created: goalsCreated, completed: goalsCompleted, completionRate,
        active: activeGoals, incomplete: incompleteGoals,
        parentCreated, teacherCreated, parentCompleted, teacherCompleted,
        completedThisWeek: goalCompThisWeek, completedThisMonth: goalCompThisMonth, completedInRange: goalCompInRange,
      },
      connections: {
        activeFamily, activeTeacher, pendingFamily, pendingTeacher,
        connectedChildren: familyChildSet.size, childrenWithBoth,
      },
      funnel: {
        registered, onboarded, connected, startedPractice, returned, practisedAgain,
        percentages: { onboarded: pct(onboarded), connected: pct(connected), startedPractice: pct(startedPractice), returned: pct(returned), practisedAgain: pct(practisedAgain) },
      },
      retention: { cohorts: retentionCohorts, practiceRetention },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}