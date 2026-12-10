import { describe, it, expect } from 'vitest'
import { TEST_BASE_URL } from './setup'

describe('T9: Calling API routes without logging in', () => {
  const base = TEST_BASE_URL

  it('redirects /documents to /login', async () => {
    const res = await fetch(`${base}/documents`, { redirect: 'manual' })
    expect([302, 307, 308]).toContain(res.status)
    expect(res.headers.get('location')).toContain('/login')
  })

  it('redirects /shared to /login', async () => {
    const res = await fetch(`${base}/shared`, { redirect: 'manual' })
    expect([302, 307, 308]).toContain(res.status)
    expect(res.headers.get('location')).toContain('/login')
  })

  it('redirects /audit to /login', async () => {
    const res = await fetch(`${base}/audit`, { redirect: 'manual' })
    expect([302, 307, 308]).toContain(res.status)
    expect(res.headers.get('location')).toContain('/login')
  })

  it('returns 401 for /api/documents', async () => {
    const res = await fetch(`${base}/api/documents`, { method: 'POST' })
    expect([401, 403]).toContain(res.status)
  })

  it('returns 401 for /api/documents/:id/preview', async () => {
    const res = await fetch(`${base}/api/documents/00000000-0000-0000-0000-000000000000/preview`)
    expect([401, 403]).toContain(res.status)
  })

  it('returns 401 for /api/documents/:id/download', async () => {
    const res = await fetch(`${base}/api/documents/00000000-0000-0000-0000-000000000000/download`)
    expect([401, 403]).toContain(res.status)
  })

  it('returns 401 for /api/shares/:id/revoke', async () => {
    const res = await fetch(`${base}/api/shares/00000000-0000-0000-0000-000000000000/revoke`, { method: 'POST' })
    expect([401, 403]).toContain(res.status)
  })
})