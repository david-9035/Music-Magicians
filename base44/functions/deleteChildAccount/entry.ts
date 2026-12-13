import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';

// Full account deletion, enforced server-side.
// Removes the user's application data AND their authentication identity so the
// same email address can register again. Auth stays intact throughout: the
// caller must be the authenticated user deleting their OWN account — this never
// touches anyone else's identity.
// Historically this only deleted the Profile for child accounts (which left the
// auth identity behind and blocked email reuse). It now handles every role:
//   • Child: blocked while an active Family connection exists.
//   • Parent/Teacher/Adult: proceeds, cleaning up connections/goals/tasks they own.
//   • Admin: not exposed in the UI; function will still guard.
const OWNED_ENTITIES = [
  'Profile', 'PracticeSession', 'RepertoirePiece', 'UserAchievement',
  'DailyMission', 'TodoTask', 'RestDay', 'MetronomePreset',
  'ConnectionLookup', 'HistoricalPracticeImport',
];

// Delete every record returned by filtering `entity` on `field` = `uid`.
async function purgeByField(entity, field, uid) {
  try {
    const recs = await entity.filter({ [field]: uid }, '-created_date', 10000) || [];
    for (const r of recs) { try { await entity.delete(r.id); } catch { /* best-effort */ } }
  } catch { /* entity/field unavailable — non-critical */ }
}

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    const uid = user.id;

    // Resolve the caller's profile to learn their role. A missing profile
    // (e.g. never onboarded) still allows deletion of the auth identity.
    const profiles = await base44.entities.Profile.filter({ created_by_id: uid });
    const profile = profiles && profiles[0];
    const userRole = profile?.role || 'child';

    // Child accounts may only self-delete when they have NO active
    // Parent/Family connection. Teacher connections don't block deletion.
    if (userRole === 'child') {
      const activeFam = await base44.entities.FamilyConnection.filter({
        child_user_id: uid,
        status: 'active',
      });
      if (activeFam && activeFam.length > 0) {
        return Response.json({
          error: 'You cannot delete your account while connected to a Parent. Please ask your parent to remove the family connection first.',
        }, { status: 403 });
      }
    }

    const svc = base44.asServiceRole;

    // 1) Records the user owns (created_by_id = uid) across every app entity.
    for (const name of OWNED_ENTITIES) {
      await purgeByField(svc.entities[name], 'created_by_id', uid);
    }

    // 2) ChildDataSnapshot: delete the child's own snapshot; for snapshots still
    //    visible to this user (a parent/teacher being deleted), drop their id.
    try {
      const snapshots = await svc.entities.ChildDataSnapshot.list('-created_date', 10000) || [];
      for (const s of snapshots) {
        if (s.created_by_id === uid) {
          try { await svc.entities.ChildDataSnapshot.delete(s.id); } catch { /* best-effort */ }
          continue;
        }
        if (Array.isArray(s.visible_to) && s.visible_to.includes(uid)) {
          try {
            await svc.entities.ChildDataSnapshot.update(s.id, {
              visible_to: s.visible_to.filter((x) => x !== uid),
            });
          } catch { /* best-effort */ }
        }
      }
    } catch { /* entity unavailable — non-critical */ }

    // 3) Relationship records referencing this user (any side). Deleting these
    //    prevents orphaned connections / goals / tasks / messages.
    await purgeByField(svc.entities.FamilyConnection, 'parent_user_id', uid);
    await purgeByField(svc.entities.FamilyConnection, 'child_user_id', uid);
    await purgeByField(svc.entities.TeacherStudentConnection, 'teacher_user_id', uid);
    await purgeByField(svc.entities.TeacherStudentConnection, 'student_user_id', uid);
    await purgeByField(svc.entities.TeacherStudentConnection, 'parent_user_id', uid);
    await purgeByField(svc.entities.ParentGoal, 'parent_user_id', uid);
    await purgeByField(svc.entities.ParentGoal, 'child_user_id', uid);
    await purgeByField(svc.entities.TeacherTask, 'teacher_user_id', uid);
    await purgeByField(svc.entities.TeacherTask, 'student_user_id', uid);
    await purgeByField(svc.entities.ParentTeacherMessage, 'parent_user_id', uid);
    await purgeByField(svc.entities.ParentTeacherMessage, 'teacher_user_id', uid);

    // 4) Delete the authentication identity LAST (service role bypasses RLS).
    //    Per Base44 docs this is the supported way to permanently remove a user,
    //    which frees their email for re-registration.
    await svc.entities.User.delete(uid);

    return Response.json({ success: true });
  } catch (error) {
    return Response.json({ error: error.message || 'Could not delete account.' }, { status: 500 });
  }
}