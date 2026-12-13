import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Piano, Guitar, Music, ChevronRight, Loader2, Sparkles, User as UserIcon, Users, GraduationCap, Baby, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';
import { DEFAULT_AVATAR } from '@/lib/avatarOptions';
import { DEFAULT_TARGET_MINUTES } from '@/lib/music';
import SelectSheet from '@/components/ui/SelectSheet';

const INSTRUMENTS = [
  { key: 'piano', label: 'Piano', icon: Piano, available: true },
  { key: 'guitar', label: 'Guitar', icon: Music, available: false },
  { key: 'violin', label: 'Violin', icon: Music, available: false },
];

const GRADES = ['', 'Beginner', 'ABRSM Grade 1', 'ABRSM Grade 2', 'ABRSM Grade 3', 'ABRSM Grade 4', 'ABRSM Grade 5+'];

const ROLES = [
  { key: 'child', label: "I'm a child", range: 'Ages 1–12', desc: 'Practise and earn rewards', icon: Baby },
  { key: 'adult', label: "I'm an adult", range: 'Ages 13–99', desc: 'Learn and practise independently', icon: UserIcon },
  { key: 'parent', label: "I'm a parent", desc: 'Support my child\u2019s practice', icon: Users },
  { key: 'teacher', label: "I'm a teacher", desc: 'Assign tasks to my students', icon: GraduationCap },
];

export default function Onboarding() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [role, setRole] = useState('');
  const [displayName, setDisplayName] = useState('');
  // Email confirms the authenticated identity. We never store a separate copy —
  // auth stays the single source of truth, so it can't drift into an
  // inconsistent second identity. The field is required for every role.
  const [email, setEmail] = useState(user?.email || '');
  const [instrument, setInstrument] = useState('piano');
  const [pieceTitle, setPieceTitle] = useState('');
  const [composer, setComposer] = useState('');
  const [grade, setGrade] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const adminRes = await base44.functions.invoke('getMyAdminStatus', {});
        if (active && adminRes.data?.isAdmin) {
          navigate('/admin', { replace: true });
          return;
        }
      } catch {
        /* ignore — continue with onboarding */
      }
      try {
        const profiles = await base44.entities.Profile.filter({ created_by_id: user.id });
        // Existing completed account/profile → onboarding is NOT required.
        // The stored profile/role is the source of truth (not the auth event),
        // so route directly to that role's home and never re-ask for a role.
        if (active && profiles && profiles.length) {
          const r = profiles[0].role;
          const dest = r === 'parent' ? '/parent' : r === 'teacher' ? '/teacher' : '/';
          navigate(dest, { replace: true });
          return;
        }
      } catch {
        /* ignore — continue with onboarding */
      } finally {
        if (active) setChecking(false);
      }
    })();
    return () => { active = false; };
  }, [user.id, navigate]);

  const totalSteps = role === 'child' ? 4 : 2;

  const generateConnectionNumber = async () => {
    const lookups = await base44.entities.ConnectionLookup.list('-connection_number', 1);
    const maxNum = lookups && lookups.length ? (lookups[0].connection_number || 0) : 0;
    return maxNum + 1;
  };

  const finishChild = async () => {
    setError('');
    if (!pieceTitle.trim()) {
      setError('Add a piece you are practising, or tap "Skip for now".');
      return;
    }
    setSubmitting(true);
    try {
      // Idempotency guard: an existing authenticated user must never get a
      // second profile. If one already exists, skip straight to their home.
      const existing = await base44.entities.Profile.filter({ created_by_id: user.id });
      if (existing && existing.length) { navigate('/', { replace: true }); return; }
      const connectionNumber = await generateConnectionNumber();
      const piece = await base44.entities.RepertoirePiece.create({
        title: pieceTitle.trim(),
        composer: composer.trim(),
        instrument,
        grade: grade || '',
        status: 'learning',
      });
      await base44.entities.Profile.create({
        display_name: displayName.trim(),
        instrument,
        avatar_style: DEFAULT_AVATAR.style,
        avatar_hair: DEFAULT_AVATAR.hair,
        avatar_face: DEFAULT_AVATAR.face,
        avatar_accessory: DEFAULT_AVATAR.accessory,
        onboarded: true,
        current_piece_id: piece.id,
        role: 'child',
        connection_number: connectionNumber,
      });
      await base44.entities.ConnectionLookup.create({
        child_user_id: user.id,
        connection_number: connectionNumber,
        child_display_name: displayName.trim(),
      });
      navigate('/', { replace: true });
    } catch (e) {
      setError(e.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  const skipPiece = async () => {
    setSubmitting(true);
    setError('');
    try {
      const existing = await base44.entities.Profile.filter({ created_by_id: user.id });
      if (existing && existing.length) { navigate('/', { replace: true }); return; }
      const connectionNumber = await generateConnectionNumber();
      await base44.entities.Profile.create({
        display_name: displayName.trim(),
        instrument,
        avatar_style: DEFAULT_AVATAR.style,
        avatar_hair: DEFAULT_AVATAR.hair,
        avatar_face: DEFAULT_AVATAR.face,
        avatar_accessory: DEFAULT_AVATAR.accessory,
        onboarded: true,
        role: 'child',
        connection_number: connectionNumber,
      });
      await base44.entities.ConnectionLookup.create({
        child_user_id: user.id,
        connection_number: connectionNumber,
        child_display_name: displayName.trim(),
      });
      navigate('/', { replace: true });
    } catch (e) {
      setError(e.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  const finishAdult = async () => {
    setError('');
    setSubmitting(true);
    try {
      // Idempotency guard: never create a second profile for an existing user.
      // If a profile already exists, route to that role's home unchanged.
      const existing = await base44.entities.Profile.filter({ created_by_id: user.id });
      if (existing && existing.length) {
        const r = existing[0].role;
        const dest = r === 'parent' ? '/parent' : r === 'teacher' ? '/teacher' : '/';
        navigate(dest, { replace: true });
        return;
      }
      await base44.entities.Profile.create({
        display_name: displayName.trim(),
        onboarded: true,
        role,
      });
      const dest = role === 'parent' ? '/parent' : role === 'teacher' ? '/teacher' : '/';
      navigate(dest, { replace: true });
    } catch (e) {
      setError(e.message || 'Something went wrong. Please try again.');
      setSubmitting(false);
    }
  };

  // Email validation: required + valid format, and must match the authenticated
  // identity's email (case-insensitive, trimmed) so the onboarding email stays
  // linked to the existing auth account — no second identity is created.
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const validateEmail = () => {
    const entered = email.trim();
    if (!entered) return 'Please enter your email address.';
    if (!EMAIL_RE.test(entered)) return 'Please enter a valid email address.';
    const authEmail = (user?.email || '').trim().toLowerCase();
    if (authEmail && entered.toLowerCase() !== authEmail) {
      return 'Enter the email address used to create your account.';
    }
    return '';
  };

  // Shared gate for step 1 — applies the required-email check to every role
  // (Child, Parent, Teacher; Adult is only reachable post-onboarding from an
  // already-onboarded account, so it already satisfies the requirement).
  const handleStep1Continue = () => {
    if (!displayName.trim()) { setError('Please enter a name to continue.'); return; }
    const emailErr = validateEmail();
    if (emailErr) { setError(emailErr); return; }
    setError('');
    if (role === 'child') setStep(2);
    else finishAdult();
  };

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-7 h-7 text-brand-purple animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="mx-auto w-full max-w-lg flex-1 flex flex-col px-6 py-10">
        {/* Brand header */}
        <div className="text-center mb-8">
          <p className="font-display text-3xl font-extrabold tracking-tight text-navy">Music Magicians</p>
          <p className="text-sm text-muted-foreground mt-1">Your practice. Your progress.</p>
        </div>
        {/* progress dots */}
        <div className="flex items-center gap-2 mb-10">
          {Array.from({ length: totalSteps }).map((_, i) => (
            <div
              key={i}
              className={cn('h-1.5 rounded-full transition-all duration-300', i <= step ? 'w-8 bg-brand-purple' : 'w-4 bg-border')}
            />
          ))}
        </div>

        <div className="flex-1 flex flex-col">
          {step === 0 && (
            <div className="flex flex-col flex-1">
              <h1 className="font-display text-3xl font-extrabold text-navy leading-tight">Welcome! Who are you?</h1>
              <p className="text-muted-foreground mt-2">Choose your account type to get started.</p>
              <div className="mt-8 space-y-3">
                {ROLES.map(({ key, label, desc, range, icon: Icon }) => (
                  <button
                    key={key}
                    onClick={() => { setRole(key); setStep(1); }}
                    className="w-full flex items-center gap-4 p-4 rounded-2xl border-2 border-border bg-white hover:border-brand-purple transition-all tap-highlight-none text-left active:scale-[0.98]"
                  >
                    <div className="w-12 h-12 rounded-xl bg-brand-purple/10 flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6 text-brand-purple" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-navy">{label}</p>
                        {range && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-brand-purple/10 text-brand-purple">{range}</span>}
                      </div>
                      <p className="text-sm text-muted-foreground">{desc}</p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-muted-foreground" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <Step title="What should we call you?" subtitle="A nickname is perfect — no need for your real name.">
              <div className="space-y-3">
                <Input
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Alex"
                  autoFocus
                  maxLength={24}
                  className="h-14 text-lg rounded-2xl"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleStep1Continue(); }}
                />
                <div>
                  <Label htmlFor="onboarding-email" className="text-sm font-semibold text-navy">Email address</Label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                    <Input
                      id="onboarding-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      maxLength={120}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      className="h-12 rounded-xl pl-10"
                    />
                  </div>
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </div>
              {role === 'child' ? (
                <Button
                  onClick={handleStep1Continue}
                  className="mt-6 h-14 text-base font-bold rounded-2xl bg-brand-purple hover:bg-brand-purple/90 text-white w-full"
                >
                  Continue <ChevronRight className="w-5 h-5" />
                </Button>
              ) : (
                <Button
                  onClick={handleStep1Continue}
                  disabled={submitting}
                  className="mt-6 h-14 text-base font-bold rounded-2xl bg-brand-green hover:bg-brand-green/90 text-white w-full"
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : `Start as ${ROLES.find((r) => r.key === role)?.label.replace("I'm a ", '')}`}
                </Button>
              )}
            </Step>
          )}

          {step === 2 && role === 'child' && (
            <Step title="What instrument do you play?" subtitle="Pick your instrument. More are coming soon.">
              <div className="space-y-3">
                {INSTRUMENTS.map(({ key, label, icon: Icon, available }) => (
                  <button
                    key={key}
                    disabled={!available}
                    onClick={() => setInstrument(key)}
                    className={cn(
                      'w-full flex items-center gap-4 p-4 rounded-2xl border-2 transition-all tap-highlight-none text-left',
                      instrument === key ? 'border-brand-purple bg-brand-purple/5' : 'border-border bg-white',
                      !available && 'opacity-50 cursor-not-allowed'
                    )}
                  >
                    <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center', instrument === key ? 'bg-brand-purple text-white' : 'bg-muted text-muted-foreground')}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <p className="font-bold text-navy">{label}</p>
                      {!available && <p className="text-xs text-muted-foreground">Coming soon</p>}
                    </div>
                    {instrument === key && <Sparkles className="w-5 h-5 text-brand-purple" />}
                  </button>
                ))}
              </div>
              <Button
                onClick={() => setStep(3)}
                className="mt-6 h-14 text-base font-bold rounded-2xl bg-brand-purple hover:bg-brand-purple/90 text-white w-full"
              >
                Continue <ChevronRight className="w-5 h-5" />
              </Button>
            </Step>
          )}

          {step === 3 && role === 'child' && (
            <Step title="What are you practising?" subtitle="Add a piece you're working on. You can add more later.">
              <div className="space-y-3">
                <div>
                  <Label className="text-sm font-semibold text-navy">Piece</Label>
                  <Input
                    value={pieceTitle}
                    onChange={(e) => setPieceTitle(e.target.value)}
                    placeholder="e.g. Ode to Joy"
                    autoFocus
                    maxLength={80}
                    className="h-12 mt-1 rounded-xl"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-navy">Composer <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input
                    value={composer}
                    onChange={(e) => setComposer(e.target.value)}
                    placeholder="e.g. Beethoven"
                    maxLength={60}
                    className="h-12 mt-1 rounded-xl"
                  />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-navy">Grade <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <SelectSheet
                    value={grade}
                    onChange={setGrade}
                    options={GRADES.map((g) => ({ value: g, label: g || 'None' }))}
                    className="h-12 mt-1"
                  />
                </div>
                {error && <p className="text-sm text-destructive">{error}</p>}
              </div>
              <div className="mt-6 space-y-2">
                <Button
                  onClick={finishChild}
                  disabled={submitting}
                  className="h-14 text-base font-bold rounded-2xl bg-brand-green hover:bg-brand-green/90 w-full text-white"
                >
                  {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Start practising'}
                </Button>
                <button
                  onClick={skipPiece}
                  disabled={submitting}
                  className="w-full h-12 text-sm font-medium text-muted-foreground hover:text-navy"
                >
                  Skip for now
                </button>
              </div>
            </Step>
          )}
        </div>
      </div>
    </div>
  );
}

function Step({ title, subtitle, children }) {
  return (
    <div className="flex flex-col flex-1">
      <h1 className="font-display text-3xl font-extrabold text-navy leading-tight">{title}</h1>
      {subtitle && <p className="text-muted-foreground mt-2">{subtitle}</p>}
      <div className="mt-8">{children}</div>
    </div>
  );
}