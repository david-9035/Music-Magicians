import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Returns the CURRENT parent a teacher may message about a given student,
// using the live FamilyConnection (status='active') as the single source of
// truth — never the stale parent_user_id snapshot stored on the
// TeacherStudentConnection record.
//
// A teacher may message the parent only if BOTH hold right now:
//   1. the caller has an ACTIVE TeacherStudentConnection to the student;
//   2. the student currently has an ACTIVE FamilyConnection to a parent.
// If either is missing, canMessage=false and parent_user_id is null — that
// covers "child–parent disconnected" and "teacher not connected to child".
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const body = await req.json().catch(() => ({}));
    const childUserId = body?.child_user_id;
    if (!childUserId) return Response.json({ error: 'child_user_id required' }, { status: 400 });

    const svc = base44.asServiceRole;

    // 1. Caller must currently be an active teacher of this student.
    const tsc = await svc.entities.TeacherStudentConnection.filter({
      teacher_user_id: user.id,
      student_user_id: childUserId,
      status: 'active',
    });
    if (!tsc || !tsc.some((c) => c.status === 'active')) {
      return Response.json({ canMessage: false, parent_user_id: null, reason: 'not_connected_to_student' });
    }

    // 2. Student must currently have an active family/parent connection.
    const fam = await svc.entities.FamilyConnection.filter({
      child_user_id: childUserId,
      status: 'active',
    });
    const activeFam = fam && fam.find((c) => c.status === 'active');
    if (!activeFam || !activeFam.parent_user_id) {
      return Response.json({ canMessage: false, parent_user_id: null, reason: 'no_active_parent' });
    }

    return Response.json({
      canMessage: true,
      parent_user_id: activeFam.parent_user_id,
      parent_name: activeFam.parent_name || '',
      child_name: activeFam.child_name || '',
    });
  } catch (error) {
    return Response.json({ canMessage: false, parent_user_id: null, reason: 'error' });
  }
}