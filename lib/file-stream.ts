import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { authorizeDocumentAccess, isUuid } from '@/lib/authz'
import { buildContentDisposition } from '@/lib/files'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { getAuthenticatedUser } from '@/lib/supabase/server'
import { generatePreview } from '@/lib/preview'
import type { Permission } from '@/lib/types'

export async function handleFileDownloadRequest(documentId: string) {
  return handleFileServeRequest(documentId, 'download')
}

export async function handleFilePreviewRequest(documentId: string) {
  return handleFileServeRequest(documentId, 'view')
}

async function handleFileServeRequest(documentId: string, requiredPermission: Permission) {
  const auth = await getAuthenticatedUser()
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const decision = await authorizeDocumentAccess(documentId, auth.userId, requiredPermission)

  if (!decision.allowed) {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: requiredPermission,
      documentId: isUuid(documentId) ? documentId : null,
      documentName: decision.document?.name ?? null,
      result: 'denied',
      metadata: {
        reason: decision.reason,
        requested_id: documentId,
      },
    })

    const status = decision.reason === 'not_found' ? 404 : 403
    return NextResponse.json(
      {
        error: 'You do not have permission to access this file.',
        reason: decision.reason,
      },
      { status },
    )
  }

  const { document } = decision
  const admin = createSupabaseAdminClient()
  const { data: blob, error: downloadError } = await admin.storage
    .from('documents')
    .download(document.storagePath)

  if (downloadError || !blob) {
    console.error('Private storage download error:', downloadError?.message)
    return NextResponse.json({ error: 'File could not be retrieved from private storage.' }, { status: 500 })
  }

  const arrayBuffer = await blob.arrayBuffer()

  if (requiredPermission === 'download') {
    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: requiredPermission,
      documentId: document.id,
      documentName: document.name,
      result: 'allowed',
      metadata: { role: decision.role },
    })

    const disposition = 'attachment'

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        'Content-Type': document.mimeType || 'application/octet-stream',
        'Content-Length': String(arrayBuffer.byteLength),
        'Content-Disposition': buildContentDisposition(disposition, document.name),
        'Cache-Control': 'no-store, no-cache, must-revalidate, private',
        Pragma: 'no-cache',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  }

  // requiredPermission === 'view': never return original bytes.
  // Generate a server-derived preview instead.
  const preview = await generatePreview({
    buffer: new Uint8Array(arrayBuffer),
    kind: document.kind,
    mimeType: document.mimeType,
    documentName: document.name,
    viewerName: auth.email ?? auth.userId,
  })

  await recordAuditEvent({
    actorId: auth.userId,
    actorEmail: auth.email,
    action: requiredPermission,
    documentId: document.id,
    documentName: document.name,
    result: 'allowed',
    metadata: { role: decision.role, previewKind: preview.kind },
  })

  return new NextResponse(preview.data, {
    status: 200,
    headers: {
      'Content-Type': preview.contentType,
      'Content-Length': String(preview.data instanceof Buffer ? preview.data.length : Buffer.byteLength(preview.data)),
      'Content-Disposition': buildContentDisposition('inline', document.name),
      'Cache-Control': 'no-store, no-cache, must-revalidate, private',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
