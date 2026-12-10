import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { isUuid, mapDbShare, requireDocumentOwner } from '@/lib/authz'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { getAuthenticatedUser } from '@/lib/supabase/server'
import type { Permission, User } from '@/lib/types'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: RouteContext) {
  const auth = await getAuthenticatedUser()
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const { id } = await params
  const decision = await requireDocumentOwner(id, auth.userId)

  if (!decision.allowed) {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: 'share',
      documentId: isUuid(id) ? id : null,
      documentName: decision.document?.name ?? null,
      result: 'denied',
      metadata: { reason: decision.reason, requested_id: id },
    })

    const status = decision.reason === 'not_found' ? 404 : 403
    return NextResponse.json({ error: 'Only the document owner can share this file.' }, { status })
  }

  const body = await request.json().catch(() => null)
  const grantee = typeof body?.grantee === 'string' ? body.grantee : ''
  const permission = body?.permission

  if (!isUuid(grantee) || grantee === auth.userId || (permission !== 'view' && permission !== 'download')) {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: 'share',
      documentId: decision.document.id,
      documentName: decision.document.name,
      result: 'denied',
      metadata: { reason: 'invalid_share_payload', grantee, permission },
    })
    return NextResponse.json({ error: 'Invalid recipient or permission.' }, { status: 400 })
  }

  const admin = createSupabaseAdminClient()
  const { data: recipient } = await admin
    .from('profiles')
    .select('id, name, email, department')
    .eq('id', grantee)
    .maybeSingle<User>()

  if (!recipient) {
    return NextResponse.json({ error: 'Recipient not found.' }, { status: 404 })
  }

  const { data: shareRow, error: insertError } = await admin
    .from('shares')
    .insert({
      document_id: decision.document.id,
      grantee,
      permission: permission as Permission,
    })
    .select('id, document_id, grantee, permission, shared_at, revoked_at')
    .single()

  if (insertError || !shareRow) {
    const isDuplicate = insertError?.code === '23505'
    return NextResponse.json(
      { error: isDuplicate ? 'This colleague already has an active share for this file.' : 'Could not create share.' },
      { status: isDuplicate ? 409 : 500 },
    )
  }

  await recordAuditEvent({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'share',
    documentId: decision.document.id,
    documentName: decision.document.name,
    result: 'allowed',
    metadata: { grantee, grantee_email: recipient.email, permission },
  })

  return NextResponse.json(
    {
      share: {
        ...mapDbShare(shareRow),
        recipient,
      },
    },
    { status: 201 },
  )
}
