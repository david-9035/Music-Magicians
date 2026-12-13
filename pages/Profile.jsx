import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import { formatMinutes, normalizeStatus, REPERTOIRE_STATUSES, getStatusInfo } from '@/lib/music';
import Avatar from '@/components/Avatar';
import XpBar from '@/components/XpBar';
import {
  Plus, Check, Trash2, Star, LogOut, Loader2, Pencil, X, Music2, BookOpen, Settings,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  AVATAR_STYLES, AVATAR_HAIR, AVATAR_FACES, AVATAR_ACCESSORIES,
} from '@/lib/avatarOptions';
import ConnectionRequests from '@/components/child/ConnectionRequests';
import PreviousPracticeImport from '@/components/profile/PreviousPracticeImport';
import SelectSheet from '@/components/ui/SelectSheet';

const GRADES = ['', 'Beginner', 'ABRSM Grade 1', 'ABRSM Grade 2', 'ABRSM Grade 3', 'ABRSM Grade 4', 'ABRSM Grade 5+'];

export default function Profile() {
  const { user } = useAuth();
  const { profile, repertoire, stats, sessions, piecesMastered, loading, reload } = useUserData();
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [editingAvatar, setEditingAvatar] = useState(false);
  const [showAddPiece, setShowAddPiece] = useState(false);
  const [busy, setBusy] = useState(false);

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

  const updateAvatar = async (patch) => {
    setBusy(true);
    try {
      await base44.entities.Profile.update(profile.id, patch);
      await reload();
    } finally { setBusy(false); }
  };

  return (
    <div className="space-y-6">
      {/* header */}
      <div className="rounded-3xl bg-gradient-to-br from-navy to-[#2a3a5c] p-6 text-white">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Avatar {...avatar} size={80} />
            <button
              onClick={() => setEditingAvatar((v) => !v)}
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white text-navy flex items-center justify-center shadow-md tap-highlight-none"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl font-extrabold truncate">{profile.display_name}</h1>
            <p className="text-white/70 text-sm capitalize">{profile.instrument}</p>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1">
              <span className="text-xs font-bold">Level {level.level}</span>
              <span className="text-xs text-white/70">· {stats.totalXp} XP</span>
            </div>
          </div>
        </div>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-white/70 mb-1">
            <span>{level.xpIntoLevel} / {level.xpForNext} XP</span>
            <span>{level.xpRemaining} to next</span>
          </div>
          <XpBar progress={level.progress} height="h-2.5" />
        </div>
        {profile.connection_number ? (
          <div className="mt-3 rounded-xl bg-white/10 px-4 py-2.5 flex items-center justify-between">
            <span className="text-xs text-white/60 font-medium">Connection Code</span>
            <span className="font-display text-lg font-extrabold text-white tabular-nums">
              {String(profile.connection_number).padStart(4, '0')}
            </span>
          </div>
        ) : null}
      </div>

      {/* passport link */}
      <button
        onClick={() => navigate('/passport')}
        className="w-full rounded-2xl bg-gradient-to-r from-brand-purple to-brand-pink p-4 text-white flex items-center justify-between active:scale-[0.98] transition tap-highlight-none"
      >
        <div className="flex items-center gap-3">
          <BookOpen className="w-6 h-6" />
          <div className="text-left">
            <p className="font-display font-extrabold text-base">Music Passport</p>
            <p className="text-white/70 text-xs">View your musical journey</p>
          </div>
        </div>
        <span className="text-white/60 text-sm font-bold">→</span>
      </button>

      {/* avatar editor */}
      {editingAvatar && (
        <div className="rounded-3xl bg-white border border-border p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-extrabold text-navy">Customise avatar</h2>
            <button onClick={() => setEditingAvatar(false)} className="text-muted-foreground"><X className="w-5 h-5" /></button>
          </div>
          <AvatarOptionPicker
            label="Colour"
            options={AVATAR_STYLES}
            value={profile.avatar_style}
            render={(o) => <div className="w-7 h-7 rounded-full" style={{ background: `linear-gradient(135deg, ${o.from}, ${o.to})` }} />}
            onPick={(k) => updateAvatar({ avatar_style: k })}
          />
          <AvatarOptionPicker
            label="Hair"
            options={AVATAR_HAIR}
            value={profile.avatar_hair}
            render={(o) => <span className="text-xs font-semibold">{o.label}</span>}
            onPick={(k) => updateAvatar({ avatar_hair: k })}
          />
          <AvatarOptionPicker
            label="Face"
            options={AVATAR_FACES}
            value={profile.avatar_face}
            render={(o) => <span className="text-xs font-semibold">{o.label}</span>}
            onPick={(k) => updateAvatar({ avatar_face: k })}
          />
          <AvatarOptionPicker
            label="Accessory"
            options={AVATAR_ACCESSORIES}
            value={profile.avatar_accessory}
            render={(o) => <span className="text-xs font-semibold">{o.label}</span>}
            onPick={(k) => updateAvatar({ avatar_accessory: k })}
          />
          <div className="flex justify-center pt-2">
            <Avatar {...avatar} size={96} />
          </div>
        </div>
      )}

      <ConnectionRequests />

      <PreviousPracticeImport />

      {/* quick stats */}
      <div className="grid grid-cols-3 gap-3">
        <MiniStat label="Streak" value={`${stats.streak}`} color="#FF4F81" />
        <MiniStat label="Longest" value={`${stats.longestStreak}`} color="#FACC15" />
        <MiniStat label="Practice" value={formatMinutes(stats.totalSeconds)} color="#3B82F6" />
        <MiniStat label="Sessions" value={String(stats.sessionsCount)} color="#8B5CF6" />
        <MiniStat label="Pieces" value={String(repertoire.length)} color="#22C55E" />
        <MiniStat label="Mastered" value={String(piecesMastered)} color="#FACC15" />
      </div>

      {/* repertoire */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-lg font-extrabold text-navy">My Repertoire</h2>
          <button onClick={() => setShowAddPiece((v) => !v)} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-purple tap-highlight-none">
            <Plus className="w-4 h-4" /> Add
          </button>
        </div>

        {showAddPiece && <AddPieceForm profile={profile} reload={reload} onClose={() => setShowAddPiece(false)} />}

        {repertoire.length === 0 ? (
          <p className="text-sm text-muted-foreground rounded-2xl bg-muted/40 border border-border p-4">No pieces yet. Add one to start tracking.</p>
        ) : (
          <div className="space-y-2">
            {repertoire.map((r) => (
              <RepertoireItem key={r.id} piece={r} isActive={profile.current_piece_id === r.id} onChanged={reload} profileId={profile.id} sessions={sessions} />
            ))}
          </div>
        )}
      </div>

      {/* settings */}
      <button
        onClick={() => navigate('/settings')}
        className="w-full h-12 rounded-2xl bg-white border border-border text-navy font-semibold flex items-center justify-center gap-2 hover:border-brand-purple/30 transition tap-highlight-none"
      >
        <Settings className="w-4 h-4" /> Settings
      </button>

      {/* account */}
      <div className="pt-2">
        <p className="text-xs text-muted-foreground mb-2 px-1">Signed in as {user?.email}</p>
        <button
          onClick={() => logout(true)}
          className="w-full h-12 rounded-2xl bg-white border border-border text-muted-foreground font-semibold flex items-center justify-center gap-2 hover:text-destructive hover:border-destructive/30 transition tap-highlight-none"
        >
          <LogOut className="w-4 h-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div className="rounded-2xl bg-white border border-border p-3.5 text-center">
      <p className="font-display text-xl font-extrabold" style={{ color }}>{value}</p>
      <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
    </div>
  );
}

function AvatarOptionPicker({ label, options, value, render, onPick }) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground mb-2">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.key}
            onClick={() => onPick(o.key)}
            className={cn(
              'h-10 min-w-10 px-3 rounded-xl border-2 flex items-center justify-center transition tap-highlight-none',
              value === o.key ? 'border-brand-purple bg-brand-purple/5' : 'border-border bg-white'
            )}
          >
            {render(o)}
          </button>
        ))}
      </div>
    </div>
  );
}

function AddPieceForm({ profile, reload, onClose }) {
  const [title, setTitle] = useState('');
  const [composer, setComposer] = useState('');
  const [grade, setGrade] = useState('');
  const [status, setStatus] = useState('learning');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const submit = async () => {
    if (!title.trim()) { setError('Please enter a piece title.'); return; }
    setSaving(true);
    setError('');
    try {
      const piece = await base44.entities.RepertoirePiece.create({
        title: title.trim(),
        composer: composer.trim(),
        instrument: profile.instrument || 'piano',
        grade,
        status,
      });
      try {
        await base44.entities.Profile.update(profile.id, { current_piece_id: piece.id });
      } catch { /* non-critical — piece is already saved */ }
      setSuccess(true);
      setSaving(false);
      // Reload repertoire data so the new piece appears immediately
      setTimeout(() => {
        reload();
        onClose();
      }, 1200);
    } catch (e) {
      setError(e.message || 'Could not add piece. Try again.');
      setSaving(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-2xl bg-brand-green/10 border border-brand-green/30 p-4 mb-3 flex items-center gap-3 animate-[fadeIn_0.3s_ease]">
        <div className="w-10 h-10 rounded-xl bg-brand-green flex items-center justify-center shrink-0">
          <Check className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="font-bold text-navy text-sm">Piece added!</p>
          <p className="text-xs text-muted-foreground">"{title.trim()}" is now in your repertoire.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-muted/40 border border-border p-4 mb-3 space-y-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Piece title" maxLength={80} className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm" />
      <input value={composer} onChange={(e) => setComposer(e.target.value)} placeholder="Composer (optional)" maxLength={60} className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm" />
      <SelectSheet
        value={grade}
        onChange={setGrade}
        options={GRADES.map((g) => ({ value: g, label: g || 'No grade' }))}
      />
      <div>
        <label className="text-xs font-semibold text-muted-foreground">Status</label>
        <div className="flex gap-2 mt-1">
          {REPERTOIRE_STATUSES.map((s) => (
            <button
              key={s.value}
              onClick={() => setStatus(s.value)}
              className={cn(
                'flex-1 h-10 rounded-xl border-2 font-bold text-xs transition',
                status === s.value ? 'border-transparent text-white' : 'border-border bg-white text-muted-foreground'
              )}
              style={status === s.value ? { background: s.color } : {}}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <button onClick={submit} disabled={saving} className="w-full h-11 rounded-xl bg-brand-green text-white font-bold text-sm flex items-center justify-center gap-2">
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add piece</>}
      </button>
    </div>
  );
}

function RepertoireItem({ piece, isActive, onChanged, profileId, sessions }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(piece.title);
  const [composer, setComposer] = useState(piece.composer || '');
  const [grade, setGrade] = useState(piece.grade || '');
  const [status, setStatus] = useState(normalizeStatus(piece.status));
  const [busy, setBusy] = useState(false);

  const startEdit = () => {
    setTitle(piece.title);
    setComposer(piece.composer || '');
    setGrade(piece.grade || '');
    setStatus(normalizeStatus(piece.status));
    setEditing(true);
  };

  const save = async () => {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await base44.entities.RepertoirePiece.update(piece.id, {
        title: title.trim(),
        composer: composer.trim(),
        grade,
        status,
      });
      setEditing(false);
      onChanged();
    } finally { setBusy(false); }
  };

  const setActive = async () => {
    setBusy(true);
    try {
      await base44.entities.Profile.update(profileId, { current_piece_id: piece.id });
      onChanged();
    } finally { setBusy(false); }
  };

  const remove = async () => {
    if (!window.confirm(`Remove "${piece.title}" from your repertoire?`)) return;
    setBusy(true);
    try {
      await base44.entities.RepertoirePiece.delete(piece.id);
      onChanged();
    } finally { setBusy(false); }
  };

  if (editing) {
    return (
      <div className="rounded-2xl bg-muted/40 border-2 border-brand-purple p-4 space-y-3">
        <div>
          <label className="text-xs font-semibold text-navy">Piece title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} className="w-full h-11 mt-1 rounded-xl border border-input bg-background px-3 text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-navy">Composer</label>
          <input value={composer} onChange={(e) => setComposer(e.target.value)} placeholder="e.g. Beethoven" maxLength={60} className="w-full h-11 mt-1 rounded-xl border border-input bg-background px-3 text-sm" />
        </div>
        <div>
          <label className="text-xs font-semibold text-navy">Grade</label>
          <SelectSheet
            value={grade}
            onChange={setGrade}
            options={GRADES.map((g) => ({ value: g, label: g || 'No grade' }))}
            className="w-full h-11 mt-1"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-navy">Status</label>
          <div className="flex gap-2 mt-1">
            {REPERTOIRE_STATUSES.map((s) => (
              <button
                key={s.value}
                onClick={() => setStatus(s.value)}
                className={cn(
                  'flex-1 h-10 rounded-xl border-2 font-bold text-xs transition',
                  status === s.value ? 'border-transparent text-white' : 'border-border bg-white text-muted-foreground'
                )}
                style={status === s.value ? { background: s.color } : {}}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <button onClick={() => setEditing(false)} disabled={busy} className="flex-1 h-11 rounded-xl bg-white border border-border text-muted-foreground font-semibold text-sm">
            Cancel
          </button>
          <button onClick={save} disabled={busy || !title.trim()} className="flex-1 h-11 rounded-xl bg-brand-green text-white font-bold text-sm flex items-center justify-center gap-1.5">
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Save</>}
          </button>
        </div>
      </div>
    );
  }

  const statusInfo = getStatusInfo(piece.status);
  const completed = normalizeStatus(piece.status) === 'mastered';

  return (
    <div className={cn('rounded-2xl bg-white border p-3.5 flex items-center gap-3', isActive ? 'border-brand-purple' : 'border-border')}>
      <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center shrink-0', completed ? 'bg-brand-green/15' : 'bg-brand-purple/10')}>
        <Music2 className={cn('w-5 h-5', completed ? 'text-brand-green' : 'text-brand-purple')} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-navy text-sm truncate">{piece.title}</p>
        <p className="text-xs text-muted-foreground truncate">
          {piece.composer || 'Unknown composer'}
          {piece.grade ? ` · ${piece.grade}` : ''}
        </p>
        {(() => {
          const pieceSessions = sessions.filter(s => s.repertoire_piece_id === piece.id);
          const totalTime = pieceSessions.reduce((sum, s) => sum + (s.duration_seconds || 0), 0);
          if (pieceSessions.length === 0) return null;
          return (
            <p className="text-[10px] text-muted-foreground font-medium">
              {formatMinutes(totalTime)} · {pieceSessions.length} session{pieceSessions.length === 1 ? '' : 's'}
            </p>
          );
        })()}
        {piece.last_bpm ? (
          <p className="text-[10px] text-muted-foreground font-medium">
            ♩ = {piece.last_bpm} BPM · {piece.last_time_signature_top}/{piece.last_time_signature_bottom}
          </p>
        ) : null}
      </div>
      <span className="text-[10px] font-bold px-2 py-1 rounded-full whitespace-nowrap" style={{ background: `${statusInfo.color}1A`, color: statusInfo.color }}>
        {statusInfo.label}
      </span>
      <div className="flex items-center gap-1">
        <button onClick={startEdit} title="Edit" className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-brand-purple hover:bg-brand-purple/5 tap-highlight-none">
          <Pencil className="w-4 h-4" />
        </button>
        <button onClick={setActive} disabled={busy || isActive} title="Set as active piece" className={cn('w-9 h-9 rounded-lg flex items-center justify-center tap-highlight-none', isActive ? 'text-brand-purple bg-brand-purple/10' : 'text-muted-foreground hover:bg-muted')}>
          <Star className={cn('w-4 h-4', isActive && 'fill-current')} />
        </button>
        <button onClick={remove} disabled={busy} title="Remove" className="w-9 h-9 rounded-lg flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/5 tap-highlight-none">
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}