import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import type { DocumentRecord, Permission, Share } from '@/lib/types'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isUuid(value: string) {
  return UUID_REGEX.test(value)
}

type DbDocumentRow = {
  id: string
  owner_id: string
  name: string
  kind: DocumentRecord['kind']
  mime_type: string
  size_bytes: number
  storage_path: string
  fingerprint: string
  pages: number | null
  uploaded_at: string
}

type DbShareRow = {
  id: string
  document_id: string
  grantee: string
  permission: Permission
  shared_at: string
  revoked_at: string | null
}

export function mapDbDocument(row: DbDocumentRow): DocumentRecord {
  return {
    id: row.id,
    ownerId: row.owner_id,
    name: row.name,
    kind: row.kind,
    mimeType: row.mime_type,
    sizeBytes: Number(row.size_bytes),
    storagePath: row.storage_path,
    fingerprint: row.fingerprint,
    pages: row.pages,
    uploadedAt: row.uploaded_at,
  }
}

export function mapDbShare(row: DbShareRow): Share {
  return {
    id: row.id,
    documentId: row.document_id,
    grantee: row.grantee,
    permission: row.permission,
    sharedAt: row.shared_at,
    revokedAt: row.revoked_at,
  }
}

export type AccessDenialReason =
  | 'invalid_id'
  | 'not_found'
  | 'not_shared'
  | 'revoked'
  | 'insufficient_permission'

export type AccessDecision =
  | {
      allowed: true
      role: 'owner'
      document: DocumentRecord
      share?: undefined
    }
  | {
      allowed: true
      role: 'grantee'
      document: DocumentRecord
      share: Share
    }
  | {
      allowed: false
      reason: AccessDenialReason
      document?: DocumentRecord
      share?: Share
    }

/**
 * Server-side authorization check against live Postgres state.
 * Never trusts client-supplied owner IDs, permissions, or storage paths.
 */
export async function authorizeDocumentAccess(
  documentId: string,
  userId: string,
  requiredPermission: Permission,
): Promise<AccessDecision> {
  if (!isUuid(documentId)) {
    return { allowed: false, reason: 'invalid_id' }
  }

  const admin = createSupabaseAdminClient()
  const { data: docRow, error: docError } = await admin
    .from('documents')
    .select('id, owner_id, name, kind, mime_type, size_bytes, storage_path, fingerprint, pages, uploaded_at')
    .eq('id', documentId)
    .maybeSingle<DbDocumentRow>()

  if (docError) {
    throw new Error(`Failed to verify document: ${docError.message}`)
  }

  if (!docRow) {
    return { allowed: false, reason: 'not_found' }
  }

  const document = mapDbDocument(docRow)

  if (document.ownerId === userId) {
    return { allowed: true, role: 'owner', document }
  }

  const { data: shareRows, error: shareError } = await admin
    .from('shares')
    .select('id, document_id, grantee, permission, shared_at, revoked_at')
    .eq('document_id', documentId)
    .eq('grantee', userId)
    .order('shared_at', { ascending: false })
    .returns<DbShareRow[]>()

  if (shareError) {
    throw new Error(`Failed to verify share permissions: ${shareError.message}`)
  }

  if (!shareRows || shareRows.length === 0) {
    return { allowed: false, reason: 'not_shared', document }
  }

  const activeRow = shareRows.find((s) => s.revoked_at === null)
  if (!activeRow) {
    return {
      allowed: false,
      reason: 'revoked',
      document,
      share: mapDbShare(shareRows[0]),
    }
  }

  const activeShare = mapDbShare(activeRow)

  if (requiredPermission === 'download' && activeShare.permission !== 'download') {
    return {
      allowed: false,
      reason: 'insufficient_permission',
      document,
      share: activeShare,
    }
  }

  return {
    allowed: true,
    role: 'grantee',
    document,
    share: activeShare,
  }
}

export type OwnerDecision =
  | { allowed: true; document: DocumentRecord }
  | { allowed: false; reason: 'invalid_id' | 'not_found' | 'not_owner'; document?: DocumentRecord }

/**
 * Verifies live ownership in Postgres before share, revoke, or delete operations.
 */
export async function requireDocumentOwner(documentId: string, userId: string): Promise<OwnerDecision> {
  if (!isUuid(documentId)) {
    return { allowed: false, reason: 'invalid_id' }
  }

  const admin = createSupabaseAdminClient()
  const { data: docRow, error } = await admin
    .from('documents')
    .select('id, owner_id, name, kind, mime_type, size_bytes, storage_path, fingerprint, pages, uploaded_at')
    .eq('id', documentId)
    .maybeSingle<DbDocumentRow>()

  if (error) {
    throw new Error(`Failed to verify document owner: ${error.message}`)
  }

  if (!docRow) {
    return { allowed: false, reason: 'not_found' }
  }

  const document = mapDbDocument(docRow)
  if (document.ownerId !== userId) {
    return { allowed: false, reason: 'not_owner', document }
  }

  return { allowed: true, document }
}
