import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { isUuid } from '@/lib/authz'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { getAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ shareId: string }> }

export async function POST(_request: Request, { params }: RouteContext) {
  const auth = await getAuthenticatedUser()
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const { shareId } = await params
  if (!isUuid(shareId)) {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: 'revoke',
      result: 'denied',
      metadata: { reason: 'invalid_id', requested_share_id: shareId },
    })
    return NextResponse.json({ error: 'Invalid share identifier.' }, { status: 400 })
  }

  const admin = createSupabaseAdminClient()
  const { data: shareRow } = await admin
    .from('shares')
    .select('id, document_id, grantee, permission, revoked_at')
    .eq('id', shareId)
    .maybeSingle()

  if (!shareRow) {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: 'revoke',
      result: 'denied',
      metadata: { reason: 'not_found', requested_share_id: shareId },
    })
    return NextResponse.json({ error: 'Share not found.' }, { status: 404 })
  }

  const { data: docRow } = await admin
    .from('documents')
    .select('id, owner_id, name')
    .eq('id', shareRow.document_id)
    .maybeSingle()

  if (!docRow || docRow.owner_id !== auth.userId) {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: 'revoke',
      documentId: shareRow.document_id,
      documentName: docRow?.name ?? null,
      result: 'denied',
      metadata: { reason: 'not_owner', requested_share_id: shareId },
    })
    return NextResponse.json({ error: 'Only the document owner can revoke access.' }, { status: 403 })
  }

  if (shareRow.revoked_at) {
    return NextResponse.json({ ok: true, alreadyRevoked: true })
  }

  const revokedAt = new Date().toISOString()
  const { error: updateError } = await admin
    .from('shares')
    .update({ revoked_at: revokedAt })
    .eq('id', shareId)
    .is('revoked_at', null)

  if (updateError) {
    return NextResponse.json({ error: 'Failed to revoke share.' }, { status: 500 })
  }

  await recordAuditEvent({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'revoke',
    documentId: docRow.id,
    documentName: docRow.name,
    result: 'allowed',
    metadata: { share_id: shareId, grantee: shareRow.grantee },
  })

  return NextResponse.json({ ok: true, revokedAt })
}
