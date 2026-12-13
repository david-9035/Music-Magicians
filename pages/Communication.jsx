import React from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useUserData } from '@/lib/UserDataContext';
import { ArrowLeft, Loader2 } from 'lucide-react';
import ParentTeacherChat from '@/components/communication/ParentTeacherChat';

// Hosts a single parent↔teacher↔child conversation. Relationship identifiers
// are passed via query params from the CommunicationButton entry points.
export default function Communication() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user, profile, loading } = useUserData();

  const childId = params.get('child');
  const parentId = params.get('parent');
  const teacherId = params.get('teacher');
  const childName = params.get('child_name') || 'Student';
  const parentName = params.get('parent_name') || 'Parent';
  const teacherName = params.get('teacher_name') || 'Teacher';

  const role = profile?.role;

  if (loading) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-brand-purple animate-spin" />
      </div>
    );
  }

  if (!childId || !parentId || !teacherId || !user || (role !== 'parent' && role !== 'teacher')) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 bg-slate-50">
        <p className="text-sm text-muted-foreground">This conversation isn&rsquo;t available.</p>
        <button onClick={() => navigate(-1)} className="h-10 px-4 rounded-xl bg-brand-purple text-white font-bold text-sm">
          Go back
        </button>
      </div>
    );
  }

  // A parent should only view threads where they are the parent; likewise teacher.
  const isParent = role === 'parent' && parentId === user.id;
  const isTeacher = role === 'teacher' && teacherId === user.id;
  if (!isParent && !isTeacher) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 p-6 bg-slate-50">
        <p className="text-sm text-muted-foreground">You don&rsquo;t have access to this conversation.</p>
        <button onClick={() => navigate(-1)} className="h-10 px-4 rounded-xl bg-brand-purple text-white font-bold text-sm">
          Go back
        </button>
      </div>
    );
  }

  const viewerRole = isTeacher ? 'teacher' : 'parent';
  const title = isTeacher
    ? `${childName} — Parent Communication`
    : `${childName} — Teacher Communication`;
  const subtitle = isTeacher ? `Parent: ${parentName}` : `Teacher: ${teacherName}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white flex flex-col">
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-border">
        <div className="mx-auto max-w-2xl px-4 h-16 flex items-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="w-10 h-10 shrink-0 rounded-xl bg-white border border-border text-navy flex items-center justify-center active:scale-95 transition tap-highlight-none"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="font-display font-extrabold text-navy text-base leading-tight truncate">{title}</p>
            <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
          </div>
        </div>
      </div>

      <main className="flex-1 flex flex-col min-h-0 mx-auto w-full max-w-2xl px-4 pb-4">
        <ParentTeacherChat
          childId={childId}
          parentId={parentId}
          teacherId={teacherId}
          childName={childName}
          parentName={parentName}
          teacherName={teacherName}
          viewerRole={viewerRole}
          viewerId={user.id}
          viewerName={profile?.display_name || ''}
        />
      </main>
    </div>
  );
}