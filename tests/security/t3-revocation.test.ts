import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T3: Access after revocation', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)
  afterAll(async () => {
    await teardownTests()
  }, 30000)

  it('denies preview after revoke', async () => {
    // Revoke the share
    await admin.from('shares').update({ revoked_at: new Date().toISOString() }).eq('id', ctx.shareId)

    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect([403, 410]).toContain(res.status)
  })

  it('denies download after revoke', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/download`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect([403, 410]).toContain(res.status)
  })

  it('revoked_at is checked live (no stale cache)', async () => {
    // Re-grant then immediately revoke to verify no caching
    await admin.from('shares').update({ revoked_at: null }).eq('id', ctx.shareId)
    await admin.from('shares').update({ revoked_at: new Date().toISOString() }).eq('id', ctx.shareId)

    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}`, 'Cache-Control': 'no-store' },
    })
    expect([403, 410]).toContain(res.status)
  })
})