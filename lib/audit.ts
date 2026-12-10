import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import type { AuditAction, AuditResult } from '@/lib/types'

export type AuditInput = {
  actorId: string | null
  actorEmail?: string | null
  action: AuditAction
  documentId?: string | null
  documentName?: string | null
  result: AuditResult
  metadata?: Record<string, unknown>
}

/**
 * Appends an immutable event row to public.audit_log via service_role.
 * Always throws if logging fails so security-sensitive operations fail closed.
 */
export async function recordAuditEvent({
  actorId,
  actorEmail = null,
  action,
  documentId = null,
  documentName = null,
  result,
  metadata = {},
}: AuditInput) {
  const admin = createSupabaseAdminClient()
  const { error } = await admin.from('audit_log').insert({
    actor_id: actorId,
    actor_email: actorEmail,
    action,
    document_id: documentId,
    document_name: documentName,
    result,
    metadata,
  })

  if (error) {
    throw new Error(`Audit log write failed: ${error.message}`)
  }
}