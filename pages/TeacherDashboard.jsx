import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { base44 } from '@/api/base44Client';
import { formatMinutes, todayStr } from '@/lib/music';
import { snapshotByDayMinutes } from '@/lib/weeklySummary';
import TechnicalInput from '@/components/practice/TechnicalInput';
import TeacherGoalManager from '@/components/teacher/TeacherGoalManager';
import CommunicationButton from '@/components/communication/CommunicationButton';
import Avatar from '@/components/Avatar';
import {
  Loader2, Plus, Clock, Flame, Trophy, Music2, Check,
  GraduationCap, UserPlus, Calendar, Award, Unlink, Hash, Settings as SettingsIcon,
  Target,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { user, profile, connections, childSnapshots, managedTasks, managedGoals, reload, loading } = useUserData();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }

  const activeConns = connections.filter(c => c.status === 'active');
  const pendingConns = connections.filter(c => c.status === 'pending' || c.status === 'parent_approved');
  const getSnapshot = (studentUserId) => childSnapshots.find(s => s.child_user_id === studentUserId);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-3xl px-5 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-navy">Teacher Dashboard</h1>
            <p className="text-muted-foreground mt-1">{profile?.display_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/settings')}
              className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-white border border-border text-navy active:scale-95 transition tap-highlight-none"
              title="Settings"
            >
              <SettingsIcon className="w-5 h-5" />
            </button>
            <button
              onClick={() => setShowAdd(v => !v)}
              className="inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-brand-green text-white font-bold text-sm active:scale-95 transition tap-highlight-none shadow-md shadow-brand-green/25"
            >
              <UserPlus className="w-5 h-5" /> Add Student
            </button>
          </div>
        </div>

        {/* Connection code */}
        {profile?.connection_number ? (
          <div className="rounded-2xl bg-white border border-border p-4 flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center">
                <Hash className="w-5 h-5 text-brand-green" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">Your Connection Code</p>
              </div>
            </div>
            <span className="font-display text-2xl font-extrabold text-navy tabular-nums">
              {String(profile.connection_number).padStart(4, '0')}
            </span>
          </div>
        ) : null}

        {showAdd && <AddStudentForm onDone={() => { setShowAdd(false); reload(); }} />}

        {/* Pending connections */}
        {pendingConns.length > 0 && (
          <div className="mb-6">
            <h2 className="font-display text-lg font-extrabold text-navy mb-3">Pending Connections</h2>
            <div className="space-y-2">
              {pendingConns.map(conn => (
                <PendingConnectionCard key={conn.id} conn={conn} onDone={reload} />
              ))}
            </div>
          </div>
        )}

        {/* Active students */}
        {activeConns.length === 0 && !showAdd ? (
          <div className="rounded-3xl bg-white border border-border p-8 text-center">
            <GraduationCap className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="font-bold text-navy text-lg">No students connected yet</p>
            <p className="text-muted-foreground mt-1">Tap "Add Student" and enter their Connection Code.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeConns.map(conn => {
              const snap = getSnapshot(conn.student_user_id);
              const tasks = managedTasks.filter(t => t.student_user_id === conn.student_user_id);
              return (
                <StudentCard
                  key={conn.id}
                  conn={conn}
                  snapshot={snap}
                  tasks={tasks}
                  goals={managedGoals.filter(g => g.child_user_id === conn.student_user_id && g.created_by_role === 'teacher')}
                  expanded={selectedStudent === conn.id}
                  onToggle={() => setSelectedStudent(selectedStudent === conn.id ? null : conn.id)}
                  onChanged={reload}
                  currentUserId={user.id}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function AddStudentForm({ onDone }) {
  const { user, profile } = useUserData();
  const [number, setNumber] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [found, setFound] = useState(null);

  const search = async () => {
    const num = parseInt(number, 10);
    if (!num) { setError('Enter a valid number.'); return; }
    setSearching(true);
    setError('');
    setFound(null);
    try {
      const lookups = await base44.entities.ConnectionLookup.filter({ connection_number: num });
      if (!lookups || !lookups.length) {
        setError('No student found with that Connection Code.');
        return;
      }
      setFound(lookups[0]);
    } catch {
      setError('Could not search. Try again.');
    } finally {
      setSearching(false);
    }
  };

  const request = async () => {
    if (!found) return;
    setSearching(true);
    try {
      // Server-side: routes the request to the child's parent when one exists,
      // so a teacher cannot bypass a parent to reach the child directly.
      await base44.functions.invoke('requestTeacherConnection', {
        connectionNumber: found.connection_number,
      });
      onDone();
    } catch (e) {
      const msg = e?.response?.data?.error || e?.message || 'Could not send request.';
      setError(msg);
      setSearching(false);
    }
  };

  return (
    <div className="rounded-2xl bg-brand-green/5 border-2 border-brand-green/20 p-5 mb-6 space-y-4">
      <h3 className="font-display text-lg font-extrabold text-navy">Add a Student</h3>
      <p className="text-sm text-muted-foreground">Enter your student's Connection Code. If they have a connected parent, the parent must approve first.</p>
      <div className="flex gap-2">
        <input
          type="number"
          value={number}
          onChange={e => setNumber(e.target.value)}
          placeholder="e.g. 1"
          className="flex-1 h-12 rounded-xl border border-input bg-white px-4 text-lg font-bold text-navy focus:outline-none focus:border-brand-green"
          onKeyDown={e => { if (e.key === 'Enter') search(); }}
        />
        <button
          onClick={search}
          disabled={searching}
          className="h-12 px-6 rounded-xl bg-brand-green text-white font-bold text-sm active:scale-95 transition disabled:opacity-50"
        >
          {searching ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Find'}
        </button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {found && (
        <div className="rounded-xl bg-white border border-border p-4 flex items-center justify-between">
          <div>
            <p className="font-bold text-navy">{found.child_display_name}</p>
            <p className="text-xs text-muted-foreground">Code: {String(found.connection_number).padStart(4, '0')}</p>
          </div>
          <button
            onClick={request}
            disabled={searching}
            className="h-10 px-4 rounded-xl bg-brand-green text-white font-bold text-sm active:scale-95 transition disabled:opacity-50"
          >
            Send Request
          </button>
        </div>
      )}
    </div>
  );
}

function PendingConnectionCard({ conn, onDone }) {
  const [busy, setBusy] = useState(false);

  let statusText = 'Waiting for approval';
  if (conn.status === 'parent_approved') {
    statusText = 'Parent approved — waiting for student to confirm';
  } else if (conn.status === 'pending' && conn.parent_user_id) {
    statusText = 'Waiting for parent to approve';
  } else if (conn.status === 'pending') {
    statusText = 'Waiting for student to approve';
  }

  const cancel = async () => {
    if (!window.confirm('Cancel this connection request?')) return;
    setBusy(true);
    try {
      await base44.entities.TeacherStudentConnection.update(conn.id, { status: 'cancelled' });
      await onDone();
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center justify-between">
      <div>
        <p className="font-bold text-navy text-sm">{conn.student_name || 'Student'}</p>
        <p className="text-xs text-amber-700">{statusText}</p>
      </div>
      <button
        onClick={cancel}
        disabled={busy}
        className="h-9 px-3 rounded-lg bg-white border border-border text-muted-foreground font-bold text-xs flex items-center gap-1.5 active:scale-95 transition disabled:opacity-50 hover:text-destructive hover:border-destructive/30"
      >
        {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <>Cancel Request</>}
      </button>
    </div>
  );
}

function StudentCard({ conn, snapshot, tasks, goals, expanded, onToggle, onChanged, currentUserId }) {
  const [busy, setBusy] = useState(false);
  const { profile } = useUserData();

  const revoke = async () => {
    if (!window.confirm(`Revoke teaching connection with ${conn.student_name || 'student'}?`)) return;
    setBusy(true);
    try {
      await base44.entities.TeacherStudentConnection.update(conn.id, {
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by: currentUserId,
      });
      await onChanged();
    } finally { setBusy(false); }
  };

  const today = todayStr();
  const todayTasks = tasks.filter(t => t.date === today);

  return (
    <div className="rounded-3xl bg-white border border-border overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-center gap-4 text-left active:bg-muted/30 transition tap-highlight-none"
      >
        <div className="w-14 h-14 rounded-2xl bg-brand-green/10 flex items-center justify-center overflow-hidden">
          {snapshot?.avatar_style ? (
            <Avatar style={snapshot.avatar_style} hair={snapshot.avatar_hair} face={snapshot.avatar_face} accessory={snapshot.avatar_accessory} size={56} />
          ) : (
            <GraduationCap className="w-7 h-7 text-brand-green" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display text-lg font-extrabold text-navy">{snapshot?.child_display_name || conn.student_name || 'Student'}</p>
          <p className="text-sm text-muted-foreground capitalize">{snapshot?.child_instrument || 'Student'}</p>
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-border pt-4">
          <StudentOverview snapshot={snapshot} />
          <TeacherGoalManager conn={conn} goals={goals} onChanged={onChanged} />
          {conn.parent_user_id && (
            <CommunicationButton
              label="Communication"
              childId={conn.student_user_id}
              childName={snapshot?.child_display_name || conn.student_name || 'Student'}
              parentId={conn.parent_user_id}
              parentName={conn.parent_name || 'Parent'}
              teacherId={currentUserId}
              teacherName={profile?.display_name || 'Teacher'}
              viewerRole="teacher"
            />
          )}
          <button
            onClick={revoke}
            disabled={busy}
            className="w-full h-10 rounded-xl bg-white border border-border text-muted-foreground font-bold text-xs flex items-center justify-center gap-1.5 hover:text-destructive hover:border-destructive/30 transition disabled:opacity-50"
          >
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Unlink className="w-4 h-4" /> Revoke Connection</>}
          </button>
        </div>
      )}
    </div>
  );
}

function TaskManager({ conn, tasks, onChanged }) {
  const { user, profile, technicalItems } = useUserData();
  const [showForm, setShowForm] = useState(false);
  const [taskText, setTaskText] = useState('');
  const [desc, setDesc] = useState('');
  const [isTechnical, setIsTechnical] = useState(false);
  const [techResolved, setTechResolved] = useState(null);
  const [targetMins, setTargetMins] = useState(15);
  const [saving, setSaving] = useState(false);
  const today = todayStr();

  const createTask = async () => {
    if (isTechnical) {
      if (!techResolved) return;
      setSaving(true);
      try {
        await base44.entities.TeacherTask.create({
          student_user_id: conn.student_user_id,
          teacher_user_id: user.id,
          teacher_name: profile?.display_name || '',
          task_text: techResolved.label,
          description: desc.trim(),
          date: today,
          completed: false,
          xp_awarded: 0,
          technical_item_key: techResolved.searchKey,
          technical_item: techResolved.label,
          target_minutes: targetMins,
          current_minutes: 0,
        });
        setDesc(''); setTargetMins(15); setTechResolved(null); setIsTechnical(false); setShowForm(false);
        await onChanged();
      } finally { setSaving(false); }
      return;
    }
    if (!taskText.trim()) return;
    setSaving(true);
    try {
      await base44.entities.TeacherTask.create({
        student_user_id: conn.student_user_id,
        teacher_user_id: user.id,
        teacher_name: profile?.display_name || '',
        task_text: taskText.trim(),
        description: desc.trim(),
        date: today,
        completed: false,
        xp_awarded: 0,
      });
      setTaskText(''); setDesc(''); setIsTechnical(false); setShowForm(false);
      await onChanged();
    } finally { setSaving(false); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-display font-extrabold text-navy text-sm">Tasks for Today</h4>
        <button onClick={() => setShowForm(v => !v)} className="text-sm font-bold text-brand-green flex items-center gap-1">
          <Plus className="w-4 h-4" /> Assign Task
        </button>
      </div>
      {showForm && (
        <div className="rounded-xl bg-muted/30 border border-border p-3 space-y-2 mb-2">
          <div className="flex gap-2">
            <button type="button" onClick={() => setIsTechnical(false)} className={cn('flex-1 h-10 rounded-lg border-2 text-xs font-bold', !isTechnical ? 'border-brand-purple bg-brand-purple/10 text-brand-purple' : 'border-border bg-white text-muted-foreground')}>Task</button>
            <button type="button" onClick={() => setIsTechnical(true)} className={cn('flex-1 h-10 rounded-lg border-2 text-xs font-bold', isTechnical ? 'border-brand-green bg-brand-green/10 text-brand-green' : 'border-border bg-white text-muted-foreground')}>Technical goal</button>
          </div>
          {isTechnical ? (
            <>
              <TechnicalInput
                items={technicalItems}
                value={techResolved}
                onChange={(res) => setTechResolved(res)}
              />
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground">Target</span>
                <input type="number" value={targetMins} onChange={e => setTargetMins(parseInt(e.target.value) || 0)} min={1} className="w-20 h-10 rounded-lg border border-input bg-white px-3 text-sm font-bold" />
                <span className="text-xs text-muted-foreground">minutes</span>
              </div>
            </>
          ) : (
            <input value={taskText} onChange={e => setTaskText(e.target.value)} placeholder="Task (e.g. Practise bars 12-20 at 60 BPM)" maxLength={120} className="w-full h-10 rounded-lg border border-input bg-white px-3 text-sm" />
          )}
          <input value={desc} onChange={e => setDesc(e.target.value)} placeholder="Description (optional)" maxLength={200} className="w-full h-10 rounded-lg border border-input bg-white px-3 text-sm" />
          <button onClick={createTask} disabled={saving || (isTechnical ? !techResolved : !taskText.trim())} className="w-full h-10 rounded-lg bg-brand-green text-white font-bold text-sm disabled:opacity-50">
            {saving ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : isTechnical ? 'Assign Goal' : 'Assign Task'}
          </button>
        </div>
      )}
      {tasks.length === 0 ? (
        <p className="text-xs text-muted-foreground">No tasks assigned yet.</p>
      ) : (
        <div className="space-y-1.5">
          {tasks.map(t => (
            <div key={t.id} className={cn('rounded-lg border p-2.5 flex items-center justify-between', t.completed ? 'bg-brand-green/5 border-brand-green/20' : 'bg-muted/20 border-border')}>
              <div className="min-w-0">
                <p className={cn('text-sm font-semibold', t.completed ? 'text-muted-foreground line-through' : 'text-navy')}>{t.task_text}</p>
                {t.description && <p className="text-xs text-muted-foreground truncate">{t.description}</p>}
              </div>
              {t.technical_item_key ? (
                <span className="text-xs font-bold text-brand-purple whitespace-nowrap shrink-0">{t.current_minutes || 0}/{t.target_minutes} min</span>
              ) : t.completed ? (
                <Check className="w-4 h-4 text-brand-green shrink-0" />
              ) : (
                <span className="text-xs font-bold text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full shrink-0">Pending</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StudentOverview({ snapshot }) {
  const todaySeconds = snapshot?.today_seconds || 0;
  const weekSeconds = snapshotByDayMinutes(snapshot).reduce((a, b) => a + b, 0) * 60;
  const repertoire = snapshot?.repertoire_practice || [];
  const technical = snapshot?.technical_practice || [];

  return (
    <>
      <OverviewBlock icon={Clock} title="Practice Time">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[10px] uppercase text-muted-foreground font-bold">Today</p>
            <p className="font-display text-xl font-extrabold text-navy">{formatMinutes(todaySeconds)}</p>
          </div>
          <div className="w-px h-8 bg-border" />
          <div>
            <p className="text-[10px] uppercase text-muted-foreground font-bold">This week</p>
            <p className="font-display text-xl font-extrabold text-navy">{formatMinutes(weekSeconds)}</p>
          </div>
        </div>
      </OverviewBlock>

      <OverviewBlock icon={Music2} title="Repertoire">
        {repertoire.length === 0 ? (
          <p className="text-xs text-muted-foreground">No repertoire practice yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {repertoire.map((r, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <span className="text-navy truncate pr-2">{r.title}</span>
                <span className="font-bold text-brand-blue whitespace-nowrap">{formatMinutes(r.seconds)}</span>
              </li>
            ))}
          </ul>
        )}
      </OverviewBlock>

      <OverviewBlock icon={Target} title="Technical">
        {technical.length === 0 ? (
          <p className="text-xs text-muted-foreground">No technical practice yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {technical.map((r, i) => (
              <li key={i} className="flex items-center justify-between text-sm">
                <span className="text-navy truncate pr-2">{r.label}</span>
                <span className="font-bold text-brand-green whitespace-nowrap">{formatMinutes(r.seconds)}</span>
              </li>
            ))}
          </ul>
        )}
      </OverviewBlock>
    </>
  );
}

function OverviewBlock({ icon: Icon, title, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <div className="w-7 h-7 rounded-lg bg-brand-green/10 flex items-center justify-center">
          <Icon className="w-4 h-4 text-brand-green" />
        </div>
        <h4 className="font-display font-extrabold text-navy text-sm">{title}</h4>
      </div>
      {children}
    </div>
  );
}

function StatBox({ icon: Icon, color, label, value }) {
  return (
    <div className="rounded-xl bg-muted/30 p-3 text-center">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center mx-auto mb-1.5" style={{ background: `${color}1A` }}>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <p className="font-display font-extrabold text-navy text-sm">{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}