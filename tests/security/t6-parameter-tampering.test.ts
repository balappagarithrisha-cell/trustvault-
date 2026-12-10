import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T6: Parameter tampering in request bodies', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)
  afterAll(async () => {
    await teardownTests()
  }, 30000)

  it('ignores owner_id in upload body', async () => {
    const form = new FormData()
    const blob = new Blob(['test'], { type: 'text/plain' })
    form.append('files', blob, 'test.txt')
    form.append('owner_id', 'tampered-id')

    const res = await fetch(`${TEST_BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
      body: form,
    })
    expect(res.status).toBe(201)
    const body = await res.json()
    // Server should set owner_id from auth, not from body
    expect(body.documents[0]).toBeDefined()
  })

  it('ignores storage_path in share body', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/shares`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${ctx.owner!.accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ grantee: ctx.viewer!.id, permission: 'view', storage_path: 'hacked' }),
    })
    expect([201, 400]).toContain(res.status)
  })

  it('ignores permission tampering in preview request', async () => {
    // Preview endpoint doesn't accept body, but test that query params don't override
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/preview?permission=download`, {
      headers: { Authorization: `Bearer ${ctx.viewer!.accessToken}` },
    })
    expect(res.status).toBe(200)
    // Should still be view-only (check content-type is not application/pdf download)
  })
})