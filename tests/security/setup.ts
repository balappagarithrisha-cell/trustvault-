import { createClient } from '@supabase/supabase-js'
import { beforeAll, afterAll, vi } from 'vitest'

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const TEST_BASE_URL = process.env.TEST_BASE_URL

if (!SUPABASE_URL || !ANON_KEY || !SERVICE_KEY || !TEST_BASE_URL) {
  throw new Error('Missing required env vars: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, TEST_BASE_URL')
}

export const admin = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } })
export const anon = createClient(SUPABASE_URL, ANON_KEY)
export { TEST_BASE_URL }

export interface TestContext {
  owner: { id: string; email: string; accessToken: string }
  viewer: { id: string; email: string; accessToken: string }
  documentId: string
  shareId: string
}

export const ctx: Partial<TestContext> = {}

function genEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`
}

async function signIn(email: string, password: string) {
  const { data, error } = await anon.auth.signInWithPassword({ email, password })
  if (error) throw error
  return data.session!.access_token
}

export async function setupTests() {
  const ownerEmail = genEmail('security-test-owner')
  const viewerEmail = genEmail('security-test-viewer')
  const password = 'TestPass123!'

  // Create users via admin API
  const { data: ownerUser, error: ownerErr } = await admin.auth.admin.createUser({
    email: ownerEmail,
    password,
    email_confirm: true,
  })
  if (ownerErr) throw ownerErr

  const { data: viewerUser, error: viewerErr } = await admin.auth.admin.createUser({
    email: viewerEmail,
    password,
    email_confirm: true,
  })
  if (viewerErr) throw viewerErr

  const ownerToken = await signIn(ownerEmail, password)
  const viewerToken = await signIn(viewerEmail, password)

  ctx.owner = { id: ownerUser.user.id, email: ownerEmail, accessToken: ownerToken }
  ctx.viewer = { id: viewerUser.user.id, email: viewerEmail, accessToken: viewerToken }

  // Create a document owned by owner
  const ownerClient = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: `Bearer ${ownerToken}` } } })
  const { data: doc, error: docErr } = await ownerClient
    .from('documents')
    .insert({
      owner_id: ctx.owner.id,
      name: 'test-doc.pdf',
      kind: 'pdf',
      mime_type: 'application/pdf',
      size_bytes: 1024,
      storage_path: `${ctx.owner.id}/test-doc.pdf`,
      fingerprint: 'deadbeef',
    })
    .select('id')
    .single()
  if (docErr) throw docErr
  ctx.documentId = doc.id

  // Create view-only share for viewer
  const { data: share, error: shareErr } = await ownerClient
    .from('shares')
    .insert({
      document_id: ctx.documentId,
      grantee: ctx.viewer.id,
      permission: 'view',
    })
    .select('id')
    .single()
  if (shareErr) throw shareErr
  ctx.shareId = share.id

  return ctx as TestContext
}

export async function teardownTests() {
  if (ctx.owner?.id) {
    await admin.auth.admin.deleteUser(ctx.owner.id)
  }
  if (ctx.viewer?.id) {
    await admin.auth.admin.deleteUser(ctx.viewer.id)
  }
  // Documents and shares cascade delete via FK
}

vi.setConfig({ testTimeout: 30000 })