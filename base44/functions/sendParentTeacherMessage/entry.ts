import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Server-side parent↔teacher message send. Enforces that the child
// currently has an ACTIVE FamilyConnection to the parent before any message
// is written — a teacher (or parent) whose child–parent relationship has
// ended cannot send. The ParentTeacherMessage create RLS is admin-only, so
// this function is the ONLY way to create a message; clients cannot bypass
// it by calling the entity SDK directly.
//
// Rules:
//   • Always require the child to have an active family connection to the
//     parent_user_id in the payload (live source of truth — not a cached id).
//   • Teacher sender: caller must equal teacher_user_id AND have an active
//     TeacherStudentConnection to the child.
//   • Parent sender: caller must equal parent_user_id.
export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const text = (body?.text || '').trim();
    if (!text) return Response.json({ error: 'Message text is required.' }, { status: 400 });

    const childUserId = body?.child_user_id;
    const parentId = body?.parent_user_id;
    const teacherId = body?.teacher_user_id;
    const senderRole = body?.sender_role;
    if (!childUserId || !parentId || !teacherId) {
      return Response.json({ error: 'Missing relationship identifiers.' }, { status: 400 });
    }
    if (senderRole !== 'teacher' && senderRole !== 'parent') {
      return Response.json({ error: 'Invalid sender role.' }, { status: 400 });
    }

    const svc = base44.asServiceRole;

    // Resolve the caller's display name for the message record.
    const profiles = await base44.entities.Profile.filter({ created_by_id: user.id });
    const profile = profiles && profiles[0];
    const senderName = profile?.display_name || '';

    // Live source of truth: the child must currently have an ACTIVE family
    // connection to this exact parent. A revoked/cancelled/old connection
    // fails this check.
    const fam = await svc.entities.FamilyConnection.filter({
      child_user_id: childUserId,
      parent_user_id: parentId,
      status: 'active',
    });
    const activeFam = fam && fam.find((c) => c.status === 'active');
    if (!activeFam) {
      return Response.json({
        error: 'This conversation is no longer available because the child and parent are not currently connected.',
      }, { status: 403 });
    }

    let teacherName = '';
    let parentName = activeFam.parent_name || '';
    let childName = activeFam.child_name || '';

    if (senderRole === 'teacher') {
      if (user.id !== teacherId) {
        return Response.json({ error: 'Sender mismatch.' }, { status: 403 });
      }
      // The caller must be an active teacher of this child right now.
      const tsc = await svc.entities.TeacherStudentConnection.filter({
        teacher_user_id: user.id,
        student_user_id: childUserId,
        status: 'active',
      });
      const activeTsc = tsc && tsc.find((c) => c.status === 'active');
      if (!activeTsc) {
        return Response.json({ error: 'You are not currently connected to this student.' }, { status: 403 });
      }
      teacherName = activeTsc.teacher_name || senderName;
    } else {
      if (user.id !== parentId) {
        return Response.json({ error: 'Sender mismatch.' }, { status: 403 });
      }
      // The recipient must be an active teacher of this child right now.
      const tsc = await svc.entities.TeacherStudentConnection.filter({
        teacher_user_id: teacherId,
        student_user_id: childUserId,
        status: 'active',
      });
      const activeTsc = tsc && tsc.find((c) => c.status === 'active');
      if (!activeTsc) {
        return Response.json({
          error: 'This teacher is not currently connected to this student.',
        }, { status: 403 });
      }
      teacherName = activeTsc.teacher_name || '';
    }

    await svc.entities.ParentTeacherMessage.create({
      child_user_id: childUserId,
      child_name: childName,
      parent_user_id: parentId,
      parent_name: parentName,
      teacher_user_id: teacherId,
      teacher_name: teacherName,
      sender_role: senderRole,
      sender_user_id: user.id,
      sender_name: senderName,
      text,
      read_by_parent: senderRole === 'parent',
      read_by_teacher: senderRole === 'teacher',
    });

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not send message.' }, { status: 500 });
  }
}