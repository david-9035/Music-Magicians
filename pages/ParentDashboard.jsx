import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { base44 } from '@/api/base44Client';
import { formatMinutes } from '@/lib/music';
import ParentGoalManager from '@/components/parent/ParentGoalManager';
import ImportApprovalList from '@/components/parent/ImportApprovalList';
import CommunicationButton from '@/components/communication/CommunicationButton';
import Avatar from '@/components/Avatar';
import {
  Loader2, Plus, Clock, Flame, Trophy, Music2, Check, X,
  Users, UserPlus, Calendar, Award, GraduationCap, Unlink, Hash, Settings as SettingsIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ParentDashboard() {
  const navigate = useNavigate();
  const { user, profile, connections, childSnapshots, managedGoals, teacherRequests, pendingImports, reload, loading } = useUserData();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedChild, setSelectedChild] = useState(null);
  const [cancelling, setCancelling] = useState(null);

  const cancelFamilyRequest = async (connId) => {
    if (!window.confirm('Cancel this connection request?')) return;
    setCancelling(connId);
    try {
      await base44.entities.FamilyConnection.update(connId, { status: 'cancelled' });
      await reload();
    } finally { setCancelling(null); }
  };

  if (loading && !profile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }

  const activeConns = connections.filter(c => c.status === 'active');
  const pendingConns = connections.filter(c => c.status === 'pending');
  const pendingTeacherReqs = teacherRequests.filter(t => t.status === 'pending');
  const approvedTeacherReqs = teacherRequests.filter(t => t.status === 'parent_approved');

  const getSnapshot = (childUserId) => childSnapshots.find(s => s.child_user_id === childUserId);

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white">
      <div className="mx-auto max-w-3xl px-5 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-display text-3xl font-extrabold text-navy">Family Dashboard</h1>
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
              className="inline-flex items-center gap-2 h-12 px-5 rounded-xl bg-brand-blue text-white font-bold text-sm active:scale-95 transition tap-highlight-none shadow-md shadow-brand-blue/25"
            >
              <UserPlus className="w-5 h-5" /> Add Child
            </button>
          </div>
        </div>

        {/* Connection code */}
        {profile?.connection_number ? (
          <div className="rounded-2xl bg-white border border-border p-4 flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center">
                <Hash className="w-5 h-5 text-brand-blue" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground font-medium">Your Connection Code</p>
                <p className="text-xs text-muted-foreground">Share with your child's teacher</p>
              </div>
            </div>
            <span className="font-display text-2xl font-extrabold text-navy tabular-nums">
              {String(profile.connection_number).padStart(4, '0')}
            </span>
          </div>
        ) : null}

        {showAdd && <AddChildForm onDone={() => { setShowAdd(false); reload(); }} />}

        {/* Pending family connections */}
        {pendingConns.length > 0 && (
          <div className="mb-6">
            <h2 className="font-display text-lg font-extrabold text-navy mb-3">Pending Family Connections</h2>
            <div className="space-y-2">
              {pendingConns.map(conn => (
                <div key={conn.id} className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-navy text-sm">{conn.child_name || 'Child'}</p>
                    <p className="text-xs text-amber-700">Waiting for child to approve</p>
                  </div>
                  <button
                    onClick={() => cancelFamilyRequest(conn.id)}
                    disabled={cancelling === conn.id}
                    className="h-9 px-3 rounded-lg bg-white border border-border text-muted-foreground font-bold text-xs flex items-center gap-1.5 active:scale-95 transition disabled:opacity-50 hover:text-destructive hover:border-destructive/30"
                  >
                    {cancelling === conn.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <><X className="w-3.5 h-3.5" /> Cancel Request</>}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Teacher requests for children */}
        {(pendingTeacherReqs.length > 0 || approvedTeacherReqs.length > 0) && (
          <div className="mb-6">
            <h2 className="font-display text-lg font-extrabold text-navy mb-3">Teacher Requests</h2>
            <div className="space-y-2">
              {pendingTeacherReqs.map(req => (
                <TeacherRequestCard key={req.id} req={req} onAction={reload} />
              ))}
              {approvedTeacherReqs.map(req => (
                <div key={req.id} className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-navy text-sm">{req.teacher_name || 'Teacher'}</p>
                    <p className="text-xs text-blue-700">Approved — waiting for student to confirm</p>
                  </div>
                  <span className="text-xs font-bold text-blue-600 bg-blue-100 px-3 py-1 rounded-full">Waiting</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <ImportApprovalList />

        {/* Active children */}
        {activeConns.length === 0 && !showAdd ? (
          <div className="rounded-3xl bg-white border border-border p-8 text-center">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="font-bold text-navy text-lg">No children connected yet</p>
            <p className="text-muted-foreground mt-1">Tap "Add Child" and enter your child's Connection Code.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeConns.map(conn => {
              const snap = getSnapshot(conn.child_user_id);
              const goals = managedGoals.filter(g => g.child_user_id === conn.child_user_id);
              const teachers = teacherRequests.filter(t => t.status === 'active' && t.student_user_id === conn.child_user_id);
              return (
                <ChildCard
                  key={conn.id}
                  conn={conn}
                  snapshot={snap}
                  goals={goals}
                  teachers={teachers}
                  childImports={pendingImports.filter((i) => i.child_user_id === conn.child_user_id)}
                  expanded={selectedChild === conn.id}
                  onToggle={() => setSelectedChild(selectedChild === conn.id ? null : conn.id)}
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

function AddChildForm({ onDone }) {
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
        setError('No child found with that Connection Code.');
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
      const existing = await base44.entities.FamilyConnection.filter({
        parent_user_id: user.id,
        child_user_id: found.child_user_id,
      });
      const hasPending = existing?.some(c => c.status === 'pending' || c.status === 'active');
      if (hasPending) {
        setError('A connection request already exists for this child.');
        setSearching(false);
        return;
      }
      await base44.entities.FamilyConnection.create({
        parent_user_id: user.id,
        parent_name: profile?.display_name || '',
        child_user_id: found.child_user_id,
        child_name: found.child_display_name,
        child_connection_number: found.connection_number,
        status: 'pending',
        requested_at: new Date().toISOString(),
      });
      onDone();
    } catch (e) {
      setError(e.message || 'Could not send request.');
      setSearching(false);
    }
  };

  return (
    <div className="rounded-2xl bg-brand-blue/5 border-2 border-brand-blue/20 p-5 mb-6 space-y-4">
      <h3 className="font-display text-lg font-extrabold text-navy">Add a Child</h3>
      <p className="text-sm text-muted-foreground">Enter your child's Connection Code. They'll need to approve the connection.</p>
      <div className="flex gap-2">
        <input
          type="number"
          value={number}
          onChange={e => setNumber(e.target.value)}
          placeholder="e.g. 1"
          className="flex-1 h-12 rounded-xl border border-input bg-white px-4 text-lg font-bold text-navy focus:outline-none focus:border-brand-blue"
          onKeyDown={e => { if (e.key === 'Enter') search(); }}
        />
        <button
          onClick={search}
          disabled={searching}
          className="h-12 px-6 rounded-xl bg-brand-blue text-white font-bold text-sm active:scale-95 transition disabled:opacity-50"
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

function TeacherRequestCard({ req, onAction }) {
  const [busy, setBusy] = useState(false);

  const approve = async () => {
    setBusy(true);
    try {
      await base44.entities.TeacherStudentConnection.update(req.id, {
        status: 'active',
        parent_approved_at: new Date().toISOString(),
      });
      await onAction();
    } finally { setBusy(false); }
  };

  const reject = async () => {
    setBusy(true);
    try {
      await base44.entities.TeacherStudentConnection.update(req.id, { status: 'rejected' });
      await onAction();
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-green/10 flex items-center justify-center">
          <GraduationCap className="w-5 h-5 text-brand-green" />
        </div>
        <div>
          <p className="font-bold text-navy text-sm">{req.teacher_name || 'Teacher'}</p>
          <p className="text-xs text-amber-700">wants to teach {req.student_name || 'your child'}</p>
        </div>
      </div>
      <div className="flex gap-2">
        <button onClick={approve} disabled={busy} className="h-9 px-4 rounded-lg bg-brand-green text-white font-bold text-xs active:scale-95 transition disabled:opacity-50">
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve'}
        </button>
        <button onClick={reject} disabled={busy} className="h-9 px-4 rounded-lg bg-white border border-border text-muted-foreground font-bold text-xs active:scale-95 transition">
          Decline
        </button>
      </div>
    </div>
  );
}

function ChildCard({ conn, snapshot, goals, teachers, childImports, expanded, onToggle, onChanged, currentUserId }) {
  const [busy, setBusy] = useState(false);
  const { profile } = useUserData();
  const navigate = useNavigate();

  const revoke = async () => {
    if (!window.confirm(`Revoke family connection with ${conn.child_name || 'child'}?`)) return;
    setBusy(true);
    try {
      await base44.entities.FamilyConnection.update(conn.id, {
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by: currentUserId,
      });
      await onChanged();
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-3xl bg-white border border-border overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full p-5 flex items-center gap-4 text-left active:bg-muted/30 transition tap-highlight-none"
      >
        <div className="w-14 h-14 rounded-2xl bg-brand-purple/10 flex items-center justify-center overflow-hidden">
          {snapshot?.avatar_style ? (
            <Avatar style={snapshot.avatar_style} hair={snapshot.avatar_hair} face={snapshot.avatar_face} accessory={snapshot.avatar_accessory} size={56} />
          ) : (
            <Music2 className="w-7 h-7 text-brand-purple" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-display text-lg font-extrabold text-navy">{snapshot?.child_display_name || conn.child_name || 'Child'}</p>
          <p className="text-sm text-muted-foreground">
            {snapshot ? `Level ${snapshot.level} · ${snapshot.total_xp} XP` : 'No data yet'}
          </p>
        </div>
        {snapshot && (
          <div className="flex items-center gap-1.5 rounded-full bg-brand-pink/10 px-3 py-1.5">
            <Flame className="w-4 h-4 text-brand-pink" />
            <span className="font-bold text-brand-pink text-sm">{snapshot.current_streak}d</span>
          </div>
        )}
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4 border-t border-border pt-4">
          {snapshot ? (
            <>
              <PracticeBreakdown snapshot={snapshot} childId={conn.child_user_id} imports={childImports} />
              <div className="grid grid-cols-3 gap-3">
                <StatBox icon={Calendar} color="#8B5CF6" label="Sessions" value={String(snapshot.sessions_count)} />
                <StatBox icon={Flame} color="#FF4F81" label="Best Streak" value={`${snapshot.longest_streak}d`} />
                <StatBox icon={Music2} color="#22C55E" label="Pieces" value={String(snapshot.pieces_count)} />
                <StatBox icon={Trophy} color="#FACC15" label="Mastered" value={String(snapshot.pieces_mastered)} />
                <StatBox icon={Award} color="#FACC15" label="Badges" value={String(snapshot.achievements_count)} />
              </div>
              {snapshot.week_minutes && snapshot.week_minutes.length >= 5 && (
                <WeekChart minutes={snapshot.week_minutes} />
              )}
            </>
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">Waiting for child's data to sync.</p>
          )}
          <button
            onClick={() => navigate(`/parent/weekly-summary/${conn.child_user_id}`)}
            className="w-full h-10 rounded-xl bg-brand-purple/10 text-brand-purple font-bold text-sm flex items-center justify-center gap-1.5 active:scale-95 transition tap-highlight-none"
          >
            <Calendar className="w-4 h-4" /> Weekly Summary
          </button>
          <ParentGoalManager conn={conn} goals={goals} onChanged={onChanged} />
          {teachers && teachers.length > 0 && (
            <div className="space-y-2">
              {teachers.map(t => (
                <CommunicationButton
                  key={t.id}
                  label={`Communication: ${t.teacher_name || 'Teacher'}`}
                  childId={conn.child_user_id}
                  childName={snapshot?.child_display_name || conn.child_name || 'Child'}
                  parentId={currentUserId}
                  parentName={profile?.display_name || 'Parent'}
                  teacherId={t.teacher_user_id}
                  teacherName={t.teacher_name || 'Teacher'}
                  viewerRole="parent"
                />
              ))}
            </div>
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

function PracticeBreakdown({ snapshot, childId, imports }) {
  // Imported practice comes straight from the authoritative HistoricalPracticeImport
  // records the parent can read (RLS: parent_user_id == me), filtered to this child
  // and to approved/completed imports — never inferred from dates or totals.
  // App practice comes from the child-authored snapshot's app-only total; if the
  // snapshot predates that field, back it out of the combined total using the real
  // imported figure (snapshot.total - imported), which is exact, not an assumption.
  const importedSeconds = (imports || [])
    .filter((i) => i.child_user_id === childId && (i.completed || i.status === 'completed'))
    .reduce((s, i) => s + (i.imported_seconds || 0), 0);
  const appSeconds = snapshot?.app_practice_seconds != null
    ? snapshot.app_practice_seconds
    : Math.max(0, (snapshot?.total_practice_seconds || 0) - importedSeconds);
  const totalSeconds = appSeconds + importedSeconds;
  const hasImported = importedSeconds > 0;
  return (
    <div className="rounded-2xl bg-white border border-border p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-lg bg-brand-blue/10 flex items-center justify-center">
          <Clock className="w-4 h-4 text-brand-blue" />
        </div>
        <h4 className="font-display font-extrabold text-navy text-sm">Practice time</h4>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-brand-blue/5 border border-brand-blue/20 p-3">
          <p className="text-[10px] uppercase font-bold text-brand-blue">Practice on app</p>
          <p className="font-display text-lg font-extrabold text-navy mt-0.5">{formatMinutes(appSeconds)}</p>
        </div>
        <div className="rounded-xl bg-brand-purple/5 border border-brand-purple/20 p-3">
          <p className="text-[10px] uppercase font-bold text-brand-purple">Imported practice</p>
          <p className="font-display text-lg font-extrabold text-navy mt-0.5">{formatMinutes(importedSeconds)}</p>
        </div>
      </div>
      {hasImported && (
        <p className="text-xs text-muted-foreground mt-2 text-center">
          Total practice: <span className="font-bold text-navy">{formatMinutes(totalSeconds)}</span>
        </p>
      )}
    </div>
  );
}

function WeekChart({ minutes }) {
  const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const padded = [...minutes, ...Array(Math.max(0, 7 - minutes.length)).fill(0)].slice(0, 7);
  const max = Math.max(...padded, 20);
  return (
    <div className="rounded-xl bg-muted/20 p-3">
      <p className="text-xs font-bold text-muted-foreground mb-2">This Week</p>
      <div className="flex items-end justify-between gap-1.5 h-20">
        {padded.map((m, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <span className="text-[9px] font-bold text-navy">{m > 0 ? `${m}m` : ''}</span>
            <div className="w-full flex-1 flex items-end">
              <div className="w-full bg-gradient-to-t from-brand-purple to-brand-blue rounded-t" style={{ height: `${Math.max((m / max) * 100, m > 0 ? 8 : 3)}%` }} />
            </div>
            <span className="text-[9px] text-muted-foreground">{labels[i]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}