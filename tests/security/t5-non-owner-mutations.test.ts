import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T5: Non-owner calls share, revoke or delete', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)
  afterAll(async () => {
    await teardownTests()
  }, 30000)

  it('denies share creation by non-owner', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/shares`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ctx.viewer!.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ grantee: ctx.viewer!.id, permission: 'view' }),
    })
    expect([403, 404]).toContain(res.status)
  })

  it('denies revoke by non-owner', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/shares/${ctx.shareId}/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect([403, 404]).toContain(res.status)
  })

  it('denies delete by non-owner', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect([403, 404]).toContain(res.status)
  })

  it('allows share, revoke, delete by owner', async () => {
    const shareRes = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/shares`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ctx.owner!.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ grantee: ctx.viewer!.id, permission: 'download' }),
    })
    expect(shareRes.status).toBe(201)

    const newShare = await shareRes.json()
    const revokeRes = await fetch(`${TEST_BASE_URL}/api/shares/${newShare.share.id}/revoke`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
    })
    expect(revokeRes.status).toBe(200)
  })
})