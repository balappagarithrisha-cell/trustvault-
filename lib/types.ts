export type Permission = 'view' | 'download'
export type FileKind = 'pdf' | 'doc' | 'sheet' | 'image' | 'text'
export type AuditResult = 'allowed' | 'denied'
export type AuditAction = 'login' | 'signup' | 'upload' | 'share' | 'revoke' | 'view' | 'download' | 'delete' | 'access'

export type User = {
  id: string
  name: string
  email: string
  department: string
}

export type DocumentRecord = {
  id: string
  name: string
  kind: FileKind
  mimeType: string
  sizeBytes: number
  uploadedAt: string
  ownerId: string
  storagePath: string
  fingerprint: string
  pages?: number | null
}

export type Share = {
  id: string
  documentId: string
  grantee: string
  permission: Permission
  sharedAt: string
  revokedAt?: string | null
}

export type AuditEvent = {
  id: string
  timestamp: string
  actorId: string | null
  actorEmail?: string | null
  action: AuditAction
  documentId: string | null
  documentName?: string | null
  result: AuditResult
  metadata?: Record<string, unknown>
}
