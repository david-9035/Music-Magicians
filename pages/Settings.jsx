import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useUserData } from '@/lib/UserDataContext';
import { getTheme, setTheme } from '@/lib/theme';
import { cn } from '@/lib/utils';
import {
  ArrowLeft, User as UserIcon, Lock, Mail, Moon, Sun, LogOut, Trash2,
  Loader2, Check, Bell, Volume2, Users,
} from 'lucide-react';

export default function Settings() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { profile, reload, familyConnections } = useUserData();

  const [theme, setThemeState] = useState(getTheme());

  // Username
  const [displayName, setDisplayName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameMsg, setNameMsg] = useState('');
  const [nameErr, setNameErr] = useState(false);

  // Password
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState(false);

  // Email
  const [newEmail, setNewEmail] = useState('');
  const [savingEmail, setSavingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState('');
  const [emailErr, setEmailErr] = useState(false);

  // Preferences
  const [reminders, setReminders] = useState(true);
  const [sound, setSound] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Account role
  const [selectedRole, setSelectedRole] = useState('child');
  const [age, setAge] = useState('');
  const [savingRole, setSavingRole] = useState(false);
  const [roleMsg, setRoleMsg] = useState('');
  const [roleErr, setRoleErr] = useState(false);

  // Delete account
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteMsg, setDeleteMsg] = useState('');
  const [deleteErr, setDeleteErr] = useState(false);

  useEffect(() => {
    if (profile?.display_name) setDisplayName(profile.display_name);
    if (profile) {
      setSelectedRole(profile.role || 'child');
      setAge(profile.age ? String(profile.age) : '');
    }
  }, [profile]);

  useEffect(() => {
    if (user) {
      if (user.preferences) {
        setReminders(user.preferences.reminders ?? true);
        setSound(user.preferences.sound ?? true);
      }
    }
  }, [user]);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    setThemeState(newTheme);
  };

  const saveName = async () => {
    if (!displayName.trim()) { setNameMsg('Please enter a username.'); setNameErr(true); return; }
    setSavingName(true); setNameMsg(''); setNameErr(false);
    try {
      await base44.auth.updateMe({ full_name: displayName.trim() });
      if (profile) {
        await base44.entities.Profile.update(profile.id, { display_name: displayName.trim() });
      }
      await reload();
      setNameMsg('Username saved!');
    } catch (e) {
      setNameMsg(e.message || 'Could not update username.'); setNameErr(true);
    }
    setSavingName(false);
  };

  const savePassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      setPasswordMsg('Password must be at least 6 characters.'); setPasswordErr(true); return;
    }
    setSavingPassword(true); setPasswordMsg(''); setPasswordErr(false);
    try {
      if (typeof base44.auth.changePassword === 'function') {
        await base44.auth.changePassword({ userId: user?.id, currentPassword, newPassword });
        setPasswordMsg('Password saved!');
      } else {
        setPasswordMsg('To change your password, use the "Forgot password" link on the login page.');
        setPasswordErr(true);
      }
      setCurrentPassword(''); setNewPassword('');
    } catch (e) {
      setPasswordMsg(e.message || 'Could not update password.'); setPasswordErr(true);
    }
    setSavingPassword(false);
  };

  const saveEmail = async () => {
    if (!newEmail.trim() || !newEmail.includes('@')) {
      setEmailMsg('Please enter a valid email address.'); setEmailErr(true); return;
    }
    setSavingEmail(true); setEmailMsg(''); setEmailErr(false);
    try {
      await base44.auth.updateMe({ email: newEmail.trim() });
      setEmailMsg('Email update saved!');
      setNewEmail('');
    } catch (e) {
      setEmailMsg('Email changes are not currently supported. Please contact support to change your email.');
      setEmailErr(true);
    }
    setSavingEmail(false);
  };

  const savePrefs = async () => {
    setSavingPrefs(true);
    try {
      await base44.auth.updateMe({ preferences: { reminders, sound } });
    } catch { /* non-critical */ }
    setSavingPrefs(false);
  };

  const roleLabels = { child: 'Child', adult: 'Adult', parent: 'Parent', teacher: 'Teacher' };
  const roleTransitions = {
    adult: ['parent', 'teacher', 'child'],
    parent: ['adult', 'teacher', 'child'],
    teacher: ['adult', 'parent', 'child'],
  };
  const currentRole = profile?.role || 'child';
  // Child and Admin accounts can never change role. Everyone else gets exactly one change.
  const canChangeRole = currentRole !== 'child' && currentRole !== 'admin' && !profile?.role_change_used;
  const changeOptions = (roleTransitions[currentRole] || []).map((value) => ({ value, label: roleLabels[value] }));

  const saveRole = async () => {
    if (currentRole === 'child') return;
    if (profile?.role_change_used) { setRoleMsg('Role change already used.'); setRoleErr(true); return; }
    if (selectedRole === currentRole) return;
    if ((selectedRole === 'child' && (!age || age < 1 || age > 12)) ||
        (selectedRole === 'adult' && (!age || age < 13 || age > 99))) {
      setRoleMsg('Please enter a valid age.'); setRoleErr(true); return;
    }
    if (!window.confirm(`Change your account role to ${roleLabels[selectedRole]}? This can only be done once and cannot be undone.`)) return;
    setSavingRole(true); setRoleMsg(''); setRoleErr(false);
    try {
      const ageVal = (selectedRole === 'child' || selectedRole === 'adult') ? Number(age) : null;
      // Persist the one-time flag on the profile so a second change is blocked
      // even after reload. (True server-side enforcement needs a backend
      // function, which requires a Builder+ plan.)
      await base44.entities.Profile.update(profile.id, { role: selectedRole, age: ageVal, role_change_used: true });
      try { await base44.auth.updateMe({ role: selectedRole, age: ageVal }); } catch { /* best-effort sync of user.role */ }
      setRoleMsg('Role changed! Redirecting...');
      await reload();
      setTimeout(() => {
        const dest = selectedRole === 'parent' ? '/parent' : selectedRole === 'teacher' ? '/teacher' : '/';
        window.location.href = dest;
      }, 1000);
    } catch (e) {
      setRoleMsg(e.message || 'Could not update role.'); setRoleErr(true);
      if (profile) await reload();
    }
    setSavingRole(false);
  };

  const hasActiveFamily = (familyConnections || []).some((c) => c.status === 'active');

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'DELETE') return;
    setDeleting(true); setDeleteMsg(''); setDeleteErr(false);
    try {
      // Server-side (all roles): deletes this user's app data + auth identity.
      // For children the backend rejects if an active family connection exists.
      await base44.functions.invoke('deleteChildAccount', {});
      logout(true);
    } catch (e) {
      const msg = e?.response?.data?.error || e?.response?.data?.message || e?.message || 'Could not delete account. Please contact support.';
      setDeleteMsg(msg); setDeleteErr(true);
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 animate-[fadeIn_0.4s_ease] pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button onClick={() => {
          const role = profile?.role || 'child';
          if (role === 'parent') navigate('/parent');
          else if (role === 'teacher') navigate('/teacher');
          else navigate('/profile');
        }} className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition tap-highlight-none">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="font-display text-2xl font-extrabold text-navy">Settings</h1>
      </div>

      {/* Account info */}
      <div className="rounded-2xl bg-white border border-border p-4">
        <p className="text-xs text-muted-foreground">Signed in as</p>
        <p className="font-bold text-navy text-sm">{user?.email}</p>
        <p className="text-xs text-muted-foreground mt-1 capitalize">Role: {profile?.role || 'child'}</p>
      </div>

      {/* Account role — hidden for Child accounts and after the one-time change has been used */}
      {canChangeRole && (
        <Section icon={Users} title="Account Role">
          <p className="text-xs text-muted-foreground">
            You can change your account role <span className="font-bold text-navy">once</span>. Current role: <span className="font-bold text-navy capitalize">{currentRole}</span>. All of your data is kept exactly as it is.
          </p>
          <div className="grid grid-cols-3 gap-2">
            {changeOptions.map((r) => (
              <button
                key={r.value}
                onClick={() => setSelectedRole(r.value)}
                className={cn(
                  'h-11 rounded-xl font-bold text-sm transition tap-highlight-none',
                  selectedRole === r.value ? 'bg-brand-purple text-white' : 'bg-white border border-border text-muted-foreground'
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
          {(selectedRole === 'child' || selectedRole === 'adult') && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">
                Age {selectedRole === 'child' ? '(1–12 years)' : '(13–99 years)'}
              </p>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder={selectedRole === 'child' ? '1–12' : '13–99'}
                min={selectedRole === 'child' ? 1 : 13}
                max={selectedRole === 'child' ? 12 : 99}
                className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm"
              />
            </div>
          )}
          <SaveButton onClick={saveRole} saving={savingRole} msg={roleMsg} err={roleErr} disabled={selectedRole === currentRole} />
        </Section>
      )}

      {/* Change username */}
      <Section icon={UserIcon} title="Username">
        <input
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Your name"
          maxLength={40}
          className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm"
        />
        <SaveButton onClick={saveName} saving={savingName} msg={nameMsg} err={nameErr} />
      </Section>

      {/* Change password */}
      <Section icon={Lock} title="Password">
        <input
          type="password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          placeholder="Current password"
          className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm"
        />
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          placeholder="New password (min 6 characters)"
          className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm"
        />
        <SaveButton onClick={savePassword} saving={savingPassword} msg={passwordMsg} err={passwordErr} />
      </Section>

      {/* Change email */}
      <Section icon={Mail} title="Email address">
        <input
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="New email address"
          className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm"
        />
        <SaveButton onClick={saveEmail} saving={savingEmail} msg={emailMsg} err={emailErr} />
      </Section>

      {/* Appearance — dark mode */}
      <Section icon={theme === 'dark' ? Moon : Sun} title="Appearance">
        <div className="flex items-center justify-between py-1">
          <div>
            <p className="text-sm font-semibold text-navy">Dark mode</p>
            <p className="text-xs text-muted-foreground">Applies across the entire app</p>
          </div>
          <button
            onClick={toggleTheme}
            className={cn(
              'relative w-14 h-8 rounded-full transition-colors duration-200 tap-highlight-none',
              theme === 'dark' ? 'bg-brand-purple' : 'bg-muted'
            )}
          >
            <span
              className={cn(
                'absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200 flex items-center justify-center',
                theme === 'dark' && 'translate-x-6'
              )}
            >
              {theme === 'dark' ? <Moon className="w-3.5 h-3.5 text-brand-purple" /> : <Sun className="w-3.5 h-3.5 text-amber-500" />}
            </span>
          </button>
        </div>
      </Section>

      {/* Preferences */}
      <Section icon={Bell} title="Account preferences">
        <ToggleRow
          icon={Bell}
          label="Practice reminders"
          description="Get reminded to practice daily"
          value={reminders}
          onChange={setReminders}
        />
        <ToggleRow
          icon={Volume2}
          label="Sound effects"
          description="Metronome and UI sounds"
          value={sound}
          onChange={setSound}
        />
        <button
          onClick={savePrefs}
          disabled={savingPrefs}
          className="w-full h-11 mt-3 rounded-xl bg-brand-purple text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none"
        >
          {savingPrefs ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Save preferences</>}
        </button>
      </Section>

      {/* Log out */}
      <button
        onClick={() => logout(true)}
        className="w-full h-12 rounded-2xl bg-white border border-border text-muted-foreground font-semibold flex items-center justify-center gap-2 hover:text-destructive hover:border-destructive/30 transition tap-highlight-none"
      >
        <LogOut className="w-4 h-4" /> Log out
      </button>

      {/* Delete account — hidden only for Admin. Children see it but are blocked
          (UI + server) while an active Parent/Family connection exists. */}
      {currentRole !== 'admin' && (
      <Section icon={Trash2} title="Delete account" danger>
        <p className="text-sm text-muted-foreground">
          This will permanently remove your profile and practice data. This action cannot be undone.
        </p>
        {currentRole === 'child' && hasActiveFamily && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <p className="text-xs font-semibold text-amber-700">
              You cannot delete your account while connected to a Parent. Please ask your parent to remove the family connection first.
            </p>
          </div>
        )}
        <div>
          <p className="text-xs font-semibold text-muted-foreground mb-1.5">Type DELETE to confirm</p>
          <input
            value={deleteConfirm}
            onChange={(e) => setDeleteConfirm(e.target.value)}
            placeholder="DELETE"
            className="w-full h-11 rounded-xl border border-input bg-background px-3 text-sm"
          />
        </div>
        <button
          onClick={handleDeleteAccount}
          disabled={deleting || deleteConfirm !== 'DELETE' || (currentRole === 'child' && hasActiveFamily)}
          className="w-full h-11 rounded-xl bg-destructive text-white font-bold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition tap-highlight-none disabled:opacity-40"
        >
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Trash2 className="w-4 h-4" /> Delete my account</>}
        </button>
        {deleteMsg && (
          <p className={cn('text-xs font-medium', deleteErr ? 'text-destructive' : 'text-brand-green')}>{deleteMsg}</p>
        )}
      </Section>
      )}
    </div>
  );
}

function Section({ icon: Icon, title, children, danger }) {
  return (
    <div className={cn('rounded-2xl bg-white border p-5 space-y-3', danger ? 'border-destructive/30' : 'border-border')}>
      <div className="flex items-center gap-2">
        <div className={cn('w-8 h-8 rounded-lg flex items-center justify-center', danger ? 'bg-destructive/10' : 'bg-brand-purple/10')}>
          <Icon className={cn('w-4 h-4', danger ? 'text-destructive' : 'text-brand-purple')} />
        </div>
        <h2 className="font-display font-extrabold text-navy">{title}</h2>
      </div>
      {children}
    </div>
  );
}

function SaveButton({ onClick, saving, msg, err, disabled }) {
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={onClick}
        disabled={saving || disabled}
        className="h-10 px-5 rounded-xl bg-brand-green text-white font-bold text-sm flex items-center justify-center gap-1.5 active:scale-[0.98] transition tap-highlight-none"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Check className="w-4 h-4" /> Save</>}
      </button>
      {msg && <p className={cn('text-xs font-medium', err ? 'text-destructive' : 'text-brand-green')}>{msg}</p>}
    </div>
  );
}

function ToggleRow({ icon: Icon, label, description, value, onChange }) {
  return (
    <div className="flex items-center justify-between py-1.5">
      <div className="flex items-center gap-2.5">
        <Icon className="w-4 h-4 text-muted-foreground" />
        <div>
          <p className="text-sm font-semibold text-navy">{label}</p>
          <p className="text-xs text-muted-foreground">{description}</p>
        </div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={cn(
          'relative w-14 h-8 rounded-full transition-colors duration-200 tap-highlight-none',
          value ? 'bg-brand-purple' : 'bg-muted'
        )}
      >
        <span className={cn('absolute top-1 left-1 w-6 h-6 rounded-full bg-white shadow-md transition-transform duration-200', value && 'translate-x-6')} />
      </button>
    </div>
  );
}