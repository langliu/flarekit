import { describe, expect, it } from 'vite-plus/test'

import { adminAccess, canOpenAdmin } from '#/lib/admin-host'

describe('adminAccess', () => {
  it('keeps the panel on the shop host when ADMIN_HOST is unset', () => {
    expect(adminAccess('http://localhost:5959/products', undefined)).toEqual({
      adminUrl: null,
      onAdminHost: false,
    })
  })

  it('points links at the admin host and only marks requests arriving there', () => {
    const split = (host: string) => adminAccess(`https://${host}/admin`, 'admin.example.com')
    expect(split('admin.example.com')).toEqual({
      adminUrl: 'https://admin.example.com/admin',
      onAdminHost: true,
    })
    expect(split('example.com')).toEqual({
      adminUrl: 'https://admin.example.com/admin',
      onAdminHost: false,
    })
  })
})

describe('canOpenAdmin', () => {
  const admin = { isAdmin: true, adminUrl: 'https://admin.example.com/admin', onAdminHost: false }

  it('requires the admin role on the admin host, or any host without ADMIN_HOST', () => {
    expect(canOpenAdmin({ ...admin, isAdmin: false })).toBe(false)
    expect(canOpenAdmin(admin)).toBe(false)
    expect(canOpenAdmin({ ...admin, onAdminHost: true })).toBe(true)
    expect(canOpenAdmin({ ...admin, adminUrl: null })).toBe(true)
    expect(canOpenAdmin(null)).toBe(false)
  })
})
