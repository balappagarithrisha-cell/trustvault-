import { isUuid, mapDbDocument, mapDbShare } from '@/lib/authz'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import type { AuditAction, AuditEvent, AuditResult, DocumentRecord, Permission, Share, User } from '@/lib/types'

export type { AuditAction, AuditEvent, AuditResult, DocumentRecord, FileKind, Permission, Share, User } from '@/lib/types'

export async function getUser(id: string): Promise<User | null> {
  if (!isUuid(id)) return null
  const supabase = await createSupabaseServerClient()
  const { data } = await supabase
    .from('profiles')
    .select('id, name, email, department')
    .eq('id', id)
    .maybeSingle<User>()
  return data ?? null
}

export async function getDocument(id: string): Promise<DocumentRecord | null> {
  if (!isUuid(id)) return null
  const supabase = await createSupabaseServerClient()
  const { data } = await supabase
    .from('documents')
    .select('id, owner_id, name, kind, mime_type, size_bytes, storage_path, fingerprint, pages, uploaded_at')
    .eq('id', id)
    .maybeSingle()

  return data ? mapDbDocument(data) : null
}

export async function getOwnedDocuments(userId: string): Promise<(DocumentRecord & { shareCount: number })[]> {
  const supabase = await createSupabaseServerClient()
  const { data: docs, error } = await supabase
    .from('documents')
    .select('id, owner_id, name, kind, mime_type, size_bytes, storage_path, fingerprint, pages, uploaded_at')
    .eq('owner_id', userId)
    .order('uploaded_at', { ascending: false })

  if (error || !docs) return []

  const docIds = docs.map((d) => d.id)
  const shareCounts = new Map<string, number>()

  if (docIds.length > 0) {
    const { data: activeShares } = await supabase
      .from('shares')
      .select('document_id')
      .in('document_id', docIds)
      .is('revoked_at', null)

    for (const row of activeShares ?? []) {
      shareCounts.set(row.document_id, (shareCounts.get(row.document_id) ?? 0) + 1)
    }
  }

  return docs.map((d) => ({
    ...mapDbDocument(d),
    shareCount: shareCounts.get(d.id) ?? 0,
  }))
}

export async function getActiveSharesForDocument(documentId: string): Promise<(Share & { recipient: User })[]> {
  if (!isUuid(documentId)) return []
  const supabase = await createSupabaseServerClient()
  const { data: shareRows, error } = await supabase
    .from('shares')
    .select('id, document_id, grantee, permission, shared_at, revoked_at')
    .eq('document_id', documentId)
    .is('revoked_at', null)
    .order('shared_at', { ascending: false })

  if (error || !shareRows || shareRows.length === 0) return []

  const granteeIds = [...new Set(shareRows.map((row) => row.grantee))]
  const { data: profileRows } = await supabase
    .from('profiles')
    .select('id, name, email, department')
    .in('id', granteeIds)

  const profileMap = new Map(((profileRows as User[] | null) ?? []).map((p) => [p.id, p]))

  return shareRows
    .map((row) => {
      const recipient = profileMap.get(row.grantee)
      if (!recipient) return null
      return {
        ...mapDbShare({
          id: row.id,
          document_id: row.document_id,
          grantee: row.grantee,
          permission: row.permission as Permission,
          shared_at: row.shared_at,
          revoked_at: row.revoked_at,
        }),
        recipient,
      }
    })
    .filter((item): item is Share & { recipient: User } => item !== null)
}

export async function getSharesWithUser(userId: string): Promise<{ share: Share; document: DocumentRecord; owner: User }[]> {
  const admin = createSupabaseAdminClient()
  const { data: shareRows, error } = await admin
    .from('shares')
    .select('id, document_id, grantee, permission, shared_at, revoked_at')
    .eq('grantee', userId)
    .order('shared_at', { ascending: false })

  if (error || !shareRows || shareRows.length === 0) return []

  const docIds = [...new Set(shareRows.map((s) => s.document_id))]
  const { data: docRows } = await admin
    .from('documents')
    .select('id, owner_id, name, kind, mime_type, size_bytes, storage_path, fingerprint, pages, uploaded_at')
    .in('id', docIds)

  const docMap = new Map((docRows ?? []).map((d) => [d.id, mapDbDocument(d)]))
  const ownerIds = [...new Set((docRows ?? []).map((d) => d.owner_id))]

  const { data: ownerRows } = await admin
    .from('profiles')
    .select('id, name, email, department')
    .in('id', ownerIds)

  const ownerMap = new Map((ownerRows ?? []).map((u) => [u.id, u as User]))

  return shareRows
    .map((row) => {
      const document = docMap.get(row.document_id)
      if (!document) return null
      const owner = ownerMap.get(document.ownerId)
      if (!owner) return null
      return {
        share: mapDbShare({
          id: row.id,
          document_id: row.document_id,
          grantee: row.grantee,
          permission: row.permission as Permission,
          shared_at: row.shared_at,
          revoked_at: row.revoked_at,
        }),
        document,
        owner,
      }
    })
    .filter((row): row is { share: Share; document: DocumentRecord; owner: User } => row !== null)
}

export async function getActiveOutgoingShareCount(userId: string): Promise<number> {
  const owned = await getOwnedDocuments(userId)
  return owned.reduce((sum, doc) => sum + doc.shareCount, 0)
}

export async function getColleagues(userId: string): Promise<User[]> {
  const supabase = await createSupabaseServerClient()
  const { data } = await supabase
    .from('profiles')
    .select('id, name, email, department')
    .neq('id', userId)
    .order('name', { ascending: true })

  return (data as User[] | null) ?? []
}

export async function getRevokedShareForUser(
  documentId: string,
  userId: string,
): Promise<{ share: Share; documentName: string; ownerName: string } | null> {
  if (!isUuid(documentId)) return null
  const admin = createSupabaseAdminClient()

  const { data: shareRow } = await admin
    .from('shares')
    .select('id, document_id, grantee, permission, shared_at, revoked_at')
    .eq('document_id', documentId)
    .eq('grantee', userId)
    .not('revoked_at', 'is', null)
    .order('revoked_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (!shareRow) return null

  const { data: docRow } = await admin
    .from('documents')
    .select('id, name, owner_id')
    .eq('id', documentId)
    .maybeSingle()

  if (!docRow) return null

  const { data: ownerRow } = await admin
    .from('profiles')
    .select('name')
    .eq('id', docRow.owner_id)
    .maybeSingle()

  return {
    share: mapDbShare({
      id: shareRow.id,
      document_id: shareRow.document_id,
      grantee: shareRow.grantee,
      permission: shareRow.permission as Permission,
      shared_at: shareRow.shared_at,
      revoked_at: shareRow.revoked_at,
    }),
    documentName: docRow.name,
    ownerName: ownerRow?.name ?? 'Document owner',
  }
}

export type AuditRowItem = AuditEvent & {
  actor: User
  documentNameLabel: string
}

export async function getAuditEvents(documentId?: string): Promise<AuditRowItem[]> {
  const supabase = await createSupabaseServerClient()

  let query = supabase
    .from('audit_log')
    .select('id, created_at, actor_id, actor_email, action, document_id, document_name, result, metadata')
    .order('created_at', { ascending: false })
    .limit(200)

  if (documentId) {
    if (!isUuid(documentId)) return []
    query = query.eq('document_id', documentId)
  }

  const { data: rows, error } = await query
  if (error || !rows || rows.length === 0) return []

  const actorIds = [...new Set(rows.map((r) => r.actor_id).filter((id): id is string => Boolean(id)))]
  const actorMap = new Map<string, User>()

  if (actorIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, name, email, department')
      .in('id', actorIds)

    for (const p of (profiles as User[] | null) ?? []) {
      actorMap.set(p.id, p)
    }
  }

  const docIds = [...new Set(rows.map((r) => r.document_id).filter((id): id is string => Boolean(id)))]
  const docNameMap = new Map<string, string>()

  if (docIds.length > 0) {
    const { data: docs } = await supabase.from('documents').select('id, name').in('id', docIds)
    for (const d of docs ?? []) {
      docNameMap.set(d.id, d.name)
    }
  }

  return rows.map((row) => {
    const profile = row.actor_id ? actorMap.get(row.actor_id) : undefined
    const fallbackEmail = row.actor_email ?? 'Unknown user'
    const actor: User = profile ?? {
      id: row.actor_id ?? 'anonymous',
      name: row.actor_email ? row.actor_email.split('@')[0] : 'Unauthenticated',
      email: fallbackEmail,
      department: 'External',
    }

    const documentNameLabel =
      (row.document_id ? docNameMap.get(row.document_id) : undefined) ??
      row.document_name ??
      (row.action === 'login' ? '—' : 'Deleted or unknown file')

    return {
      id: row.id,
      timestamp: row.created_at,
      actorId: row.actor_id,
      actorEmail: row.actor_email,
      action: row.action as AuditAction,
      documentId: row.document_id,
      documentName: row.document_name,
      result: row.result as AuditResult,
      metadata: (row.metadata as Record<string, unknown> | null) ?? {},
      actor,
      documentNameLabel,
    }
  })
}
