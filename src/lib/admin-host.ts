import type { Session } from '#/lib/session'

// Set ADMIN_HOST to serve the admin panel from its own hostname: the merchant's session cookie
// then never reaches the shop, so a script injected into a shop page cannot act as the merchant.
// The value must equal the request's Host header exactly, port included.
export function adminAccess(requestUrl: string, adminHost: string | undefined) {
  if (!adminHost) return { adminUrl: null, onAdminHost: false }
  const url = new URL(requestUrl)
  return {
    adminUrl: `${url.protocol}//${adminHost}/admin`,
    onAdminHost: url.host === adminHost,
  }
}

// Admin answers only on ADMIN_HOST when it is set; otherwise it shares the shop's host.
export function canOpenAdmin(
  session: Pick<Session, 'isAdmin' | 'adminUrl' | 'onAdminHost'> | null,
) {
  return !!session?.isAdmin && (!session.adminUrl || session.onAdminHost)
}
