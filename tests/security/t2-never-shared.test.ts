import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T2: Never-shared user opens a file link', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)
  afterAll(async () => {
    await teardownTests()
  }, 30000)

  it('denies preview for user with no share', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/preview`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect(res.status).toBe(403)
    const body = await res.json()
    expect(body.reason).toBe('not_shared')
  })

  it('denies download for user with no share', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/download`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect(res.status).toBe(403)
  })

  it('logs denied attempt in audit', async () => {
    const { data: audit } = await admin
      .from('audit_log')
      .select('result, action')
      .eq('document_id', ctx.documentId)
      .eq('actor_id', ctx.viewer!.id)
      .order('created_at', { ascending: false })
      .limit(5)
    const denied = audit?.some((r) => r.result === 'denied' && (r.action === 'view' || r.action === 'download'))
    expect(denied).toBe(true)
  })
})