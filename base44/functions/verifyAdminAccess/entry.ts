import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { isAdminUser } from '../../shared/admin.ts';

// Server-side enforcement for admin routes/data. Returns 200 only when the
// authenticated user is the authorised admin; 401 if not logged in, 403 if
// logged in but not admin. Admin pages call this on mount; admin data
// endpoints must re-verify with isAdminUser(user) before returning data.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ authorized: false, error: 'Authentication required' }, { status: 401 });
    if (!isAdminUser(user)) return Response.json({ authorized: false, error: 'Admin access required' }, { status: 403 });
    return Response.json({ authorized: true });
  } catch (error) {
    return Response.json({ authorized: false, error: error.message || 'Verification failed' }, { status: 500 });
  }
}