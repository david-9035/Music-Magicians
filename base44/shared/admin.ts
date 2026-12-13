// Server-side only. The single authorised admin email.
// Never import this module from frontend code — the email must not reach the
// client. Admin status is exposed to the frontend only as a boolean from
// backend functions (getMyAdminStatus / verifyAdminAccess).
export const ADMIN_EMAIL = '';


// Admin is recognised by email AFTER normal authentication (auth.me()).
// The email alone is never treated as authentication.
export function isAdminUser(user) {
  return !!user
    && typeof user.email === 'string'
    && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}