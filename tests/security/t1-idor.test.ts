import { describe, it, expect, beforeAll } from 'vitest'
import { setupTests, teardownTests, admin, anon, ctx, TEST_BASE_URL } from './setup'

describe('T1: IDOR - Guessing or changing document ID', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)

  it('rejects invalid UUID format', async () => {
    const ownerClient = anon.auth.setSession({ access_token: ctx.owner!.accessToken, refresh_token: '' })
    const res = await fetch(`${TEST_BASE_URL}/api/documents/not-a-uuid/preview`, {
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
    })
    expect([400, 401, 403, 404]).toContain(res.status)
  })

  it('rejects non-existent document UUID', async () => {
    const fakeId = '00000000-0000-0000-0000-000000000000'
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${fakeId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
    })
    expect(res.status).toBe(404)
  })

  it('rejects viewer without share on different document', async () => {
    const otherId = '11111111-1111-1111-1111-111111111111'
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${otherId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect([403, 404]).toContain(res.status)
  })

  it('allows owner to access own document', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
    })
    expect(res.status).toBe(200)
  })
})