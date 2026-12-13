import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Authoritative teacher → student connection-request creation, enforced server-side.
//
// The recipient ("student") may be either a Child or an Adult learner.
//
// Routing rule: if the target student already has an ACTIVE parent/family
// connection, the request is routed to that parent for approval (the
// TeacherStudentConnection is created with the parent's id set and status
// 'pending'). The student — Child or Adult — must NOT be able to approve or
// reject it. That is enforced two ways, both server-side:
//   1) This function is the ONLY way to create a TeacherStudentConnection:
//      the entity's create RLS is admin-only, so a teacher cannot bypass this
//      by creating a record directly and skipping the parent routing.
//   2) The update RLS only lets a student act on a 'pending' request when it
//      has NO parent_user_id (or on a legacy 'parent_approved' request),
//      so a parent-routed pending request cannot be acted on by the student.
//
// If the student has NO active parent/family connection, the request is
// created with no parent and the student (Child or Adult) approves it.
//
// Only an authenticated teacher may call this. The parent_user_id is set
// authoritatively from the student's real family connection (the client cannot
// bypass it), so a teacher cannot route a request straight to a student who has
// a parent.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const uid = user.id;

    const body = await req.json().catch(() => ({}));
    const code = parseInt(body?.connectionNumber, 10);
    if (!code) {
      return Response.json({ error: 'A valid connection code is required.' }, { status: 400 });
    }

    // Caller must be a teacher.
    const profiles = await base44.entities.Profile.filter({ created_by_id: uid });
    const profile = profiles && profiles[0];
    if (!profile) {
      return Response.json({ error: 'Please complete your profile first.' }, { status: 400 });
    }
    if (profile.role !== 'teacher') {
      return Response.json({ error: 'Only teachers can request student connections.' }, { status: 403 });
    }

    const svc = base44.asServiceRole;

    // Resolve the connection code to a child.
    const lookups = await svc.entities.ConnectionLookup.filter({ connection_number: code });
    if (!lookups || !lookups.length) {
      return Response.json({ error: 'No student found with that Connection Code.' }, { status: 404 });
    }
    const lookup = lookups[0];
    const childUserId = lookup.child_user_id;
    if (!childUserId) {
      return Response.json({ error: 'Invalid connection code.' }, { status: 400 });
    }
    if (childUserId === uid) {
      return Response.json({ error: 'You cannot connect to yourself.' }, { status: 400 });
    }

    // Duplicate check across ALL prior statuses (service role bypasses RLS so we
    // see rejected/cancelled/revoked too). Only an already-open request blocks.
    const existing = await svc.entities.TeacherStudentConnection.filter({
      teacher_user_id: uid,
      student_user_id: childUserId,
    });
    const openStatuses = ['pending', 'parent_approved', 'active'];
    if (existing && existing.some((c) => openStatuses.includes(c.status))) {
      return Response.json({
        error: 'A connection request already exists for this student.',
      }, { status: 409 });
    }

    // Route to parent if the child has an active family connection.
    let parentUserId = '';
    let parentName = '';
    const famConns = await svc.entities.FamilyConnection.filter({
      child_user_id: childUserId,
      status: 'active',
    });
    const activeFam = famConns && famConns.find((c) => c.status === 'active');
    if (activeFam) {
      parentUserId = activeFam.parent_user_id || '';
      parentName = activeFam.parent_name || '';
    }

    await svc.entities.TeacherStudentConnection.create({
      teacher_user_id: uid,
      teacher_name: profile.display_name || '',
      student_user_id: childUserId,
      student_name: lookup.child_display_name || '',
      student_connection_number: lookup.connection_number,
      parent_user_id: parentUserId,
      parent_name: parentName,
      status: 'pending',
      requested_at: new Date().toISOString(),
    });

    return Response.json({ success: true, routedToParent: !!parentUserId });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not send request.' }, { status: 500 });
  }
}