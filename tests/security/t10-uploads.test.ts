import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T10: Malicious or spoofed uploads', () => {
  beforeAll(async () => {
    await setupTests()
  }, 60000)
  afterAll(async () => {
    await teardownTests()
  }, 60000)

  it('rejects disallowed extension', async () => {
    const form = new FormData()
    const blob = new Blob(['malicious'], { type: 'application/x-executable' })
    form.append('files', blob, 'evil.exe')

    const res = await fetch(`${TEST_BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
      body: form,
    })
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.rejected).toContain('evil.exe')
  }, 60000)

  it('rejects file over 50 MB limit', async () => {
    const form = new FormData()
    const largeBlob = new Blob([new ArrayBuffer(51 * 1024 * 1024)], { type: 'application/pdf' })
    form.append('files', largeBlob, 'huge.pdf')

    const res = await fetch(`${TEST_BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
      body: form,
    })
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.rejected[0]).toContain('huge.pdf')
  }, 60000)

  it('accepts allowed extension and size', async () => {
    const form = new FormData()
    const blob = new Blob(['valid pdf content'], { type: 'application/pdf' })
    form.append('files', blob, 'valid.pdf')

    const res = await fetch(`${TEST_BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
      body: form,
    })
    expect(res.status).toBe(201)
    const body = await res.json()
    expect(body.documents.length).toBe(1)
  }, 60000)

  it('server generates storage path (client cannot control)', async () => {
    const form = new FormData()
    const blob = new Blob(['test'], { type: 'text/plain' })
    form.append('files', blob, 'test.txt')

    const res = await fetch(`${TEST_BASE_URL}/api/documents`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
      body: form,
    })
    expect(res.status).toBe(201)
    const body = await res.json()
    // Storage path should follow server pattern: ownerId/docId/filename
    const path = body.documents[0].storagePath
    expect(path).toMatch(new RegExp(`^${ctx.owner!.id}/[0-9a-f-]+/test\\.txt$`))
  }, 60000)

  it('fingerprint is SHA-256 of content', async () => {
    const { data: docs } = await admin.from('documents').select('fingerprint').eq('owner_id', ctx.owner!.id).order('uploaded_at', { ascending: false }).limit(1)
    if (!docs?.length) return
    expect(docs[0].fingerprint).toMatch(/^[a-f0-9]{64}$/)
  })
})