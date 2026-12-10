import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { isUuid, requireDocumentOwner } from '@/lib/authz'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { getAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

export async function DELETE(_request: Request, { params }: RouteContext) {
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
      action: 'delete',
      documentId: isUuid(id) ? id : null,
      documentName: decision.document?.name ?? null,
      result: 'denied',
      metadata: { reason: decision.reason, requested_id: id },
    })

    const status = decision.reason === 'not_found' ? 404 : 403
    return NextResponse.json({ error: 'Only the document owner can delete this file.' }, { status })
  }

  const { document } = decision
  const admin = createSupabaseAdminClient()

  const { error: storageError } = await admin.storage.from('documents').remove([document.storagePath])
  if (storageError) {
    return NextResponse.json({ error: 'Failed to delete file from private storage.' }, { status: 500 })
  }

  const { error: deleteError } = await admin.from('documents').delete().eq('id', document.id).eq('owner_id', auth.userId)
  if (deleteError) {
    return NextResponse.json({ error: 'Failed to delete document record.' }, { status: 500 })
  }

  await recordAuditEvent({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: 'delete',
    documentId: document.id,
    documentName: document.name,
    result: 'allowed',
  })

  return NextResponse.json({ ok: true })
}
