import { createClientFromRequest } from 'npm:@base44/sdk@0.8.44';
import { isAdminUser } from '../../shared/admin.ts';

// Returns whether the authenticated user is the authorised admin.
// Frontend uses this boolean to route/show admin UI — it is NOT a security
// gate. Admin data access is enforced by verifyAdminAccess (and per-endpoint
// checks). The admin email never leaves the server.
export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ isAdmin: false });
    return Response.json({ isAdmin: isAdminUser(user) });
  } catch (error) {
    return Response.json({ isAdmin: false });
  }
}