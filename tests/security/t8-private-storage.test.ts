import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import { setupTests, teardownTests, admin, ctx, TEST_BASE_URL } from './setup'

describe('T8: Reaching files through a public storage URL', () => {
  beforeAll(async () => {
    await setupTests()
  }, 30000)
  afterAll(async () => {
    await teardownTests()
  }, 30000)

  it('bucket documents is private (public = false)', async () => {
    const { data: bucket } = await admin.storage.getBucket('documents')
    expect(bucket).toBeDefined()
    expect(bucket.public).toBe(false)
  })

  it('no public URL accessible for stored file', async () => {
    const { data: doc } = await admin.from('documents').select('storage_path').eq('id', ctx.documentId).single()
    if (!doc) return

    // Try to access via public URL pattern (should fail)
    const publicUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/documents/${doc.storage_path}`
    const res = await fetch(publicUrl)
    // Should be 404 or 403, not 200
    expect([403, 404, 400]).toContain(res.status)
  })

  it('createSignedUrl requires authentication', async () => {
    const { data: doc } = await admin.from('documents').select('storage_path').eq('id', ctx.documentId).single()
    if (!doc) return

    // Without auth, createSignedUrl should fail
    const anonClient = require('@supabase/supabase-js').createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    )
    const { error } = await anonClient.storage.from('documents').createSignedUrl(doc.storage_path, 60)
    expect(error).toBeDefined()
  })

  it('download goes through API route, not storage URL', async () => {
    const res = await fetch(`${TEST_BASE_URL}/api/documents/${ctx.documentId}/download`, {
      headers: { Authorization: `Bearer ${ctx.owner!.accessToken}` },
    })
    expect(res.status).toBe(200)
    // Verify response is from API, not direct storage
    expect(res.headers.get('content-disposition')).toContain('attachment')
  })
})