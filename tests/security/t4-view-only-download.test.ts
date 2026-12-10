import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T4: View-only user calls download or preview API directly', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)
  afterAll(async () => {
    await teardownTests()
  }, 30000)

  it('allows preview for view-only user', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect(res.status).toBe(200)
  })

  it('denies download for view-only user', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/download`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.reason).toBe('insufficient_permission')
  })

  it('allows download for owner', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/download`, {
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
    })
    expect(res.status).toBe(200)
  })
})