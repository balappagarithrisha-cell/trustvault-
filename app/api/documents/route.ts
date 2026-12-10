import { createHash, randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { mapDbDocument } from '@/lib/authz'
import {
  ALLOWED_EXTENSIONS,
  MAX_UPLOAD_BYTES,
  getFileExtension,
  kindFromFileName,
  resolveMimeType,
  sanitizeFileName,
} from '@/lib/files'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { getAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const auth = await getAuthenticatedUser()
  if (!auth) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  const formData = await request.formData().catch(() => null)
  if (!formData) {
    return NextResponse.json({ error: 'Expected multipart form data.' }, { status: 400 })
  }

  const files = formData
    .getAll('files')
    .filter((entry): entry is File => entry instanceof File && entry.name.length > 0)

  if (files.length === 0) {
    return NextResponse.json({ error: 'Select at least one file to upload.' }, { status: 400 })
  }

  const admin = createSupabaseAdminClient()
  const uploaded = []
  const rejected: string[] = []

  for (const file of files) {
    const ext = getFileExtension(file.name)

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES || !ALLOWED_EXTENSIONS.has(ext)) {
      rejected.push(file.name)
      await recordAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: 'upload',
        documentName: file.name,
        result: 'denied',
        metadata: {
          size_bytes: file.size,
          extension: ext,
          reason: file.size > MAX_UPLOAD_BYTES ? 'file_too_large' : 'unsupported_file',
        },
      })
      continue
    }

    const docId = randomUUID()
    const safeName = sanitizeFileName(file.name)
    const storagePath = `${auth.userId}/${docId}/${safeName}`
    const kind = kindFromFileName(file.name)
    const mimeType = resolveMimeType(file.name, file.type)
    const buffer = Buffer.from(await file.arrayBuffer())
    const fingerprint = createHash('sha256').update(buffer).digest('hex')

    const { error: uploadError } = await admin.storage.from('documents').upload(storagePath, buffer, {
      contentType: mimeType,
      upsert: false,
    })

    if (uploadError) {
      rejected.push(file.name)
      await recordAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: 'upload',
        documentName: file.name,
        result: 'denied',
        metadata: { reason: 'storage_upload_failed' },
      })
      continue
    }

    const { data: docRow, error: insertError } = await admin
      .from('documents')
      .insert({
        id: docId,
        owner_id: auth.userId,
        name: file.name,
        kind,
        mime_type: mimeType,
        size_bytes: file.size,
        storage_path: storagePath,
        fingerprint,
      })
      .select('id, owner_id, name, kind, mime_type, size_bytes, storage_path, fingerprint, pages, uploaded_at')
      .single()

    if (insertError || !docRow) {
      await admin.storage.from('documents').remove([storagePath])
      rejected.push(file.name)
      await recordAuditEvent({
        actorId: auth.userId,
        actorEmail: auth.email,
        action: 'upload',
        documentName: file.name,
        result: 'denied',
        metadata: { reason: 'db_insert_failed' },
      })
      continue
    }

    await recordAuditEvent({
      actorId: auth.userId,
      actorEmail: auth.email,
      action: 'upload',
      documentId: docRow.id,
      documentName: docRow.name,
      result: 'allowed',
      metadata: { size_bytes: file.size, kind },
    })

    uploaded.push({ ...mapDbDocument(docRow), shareCount: 0 })
  }

  if (uploaded.length === 0) {
    return NextResponse.json(
      { error: 'No files were uploaded. Check file types and the 50 MB size limit.', rejected },
      { status: 400 },
    )
  }

  return NextResponse.json({ documents: uploaded, rejected }, { status: 201 })
}
