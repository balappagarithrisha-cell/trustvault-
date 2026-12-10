import type { FileKind } from '@/lib/types'

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

export const ALLOWED_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'md',
  'png',
  'jpg',
  'jpeg',
])

const EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  md: 'text/markdown; charset=utf-8',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
}

export function getFileExtension(name: string): string {
  const parts = name.split('.')
  return parts.length > 1 ? (parts.pop()?.toLowerCase() ?? '') : ''
}

export function kindFromFileName(name: string): FileKind {
  const ext = getFileExtension(name)
  if (ext === 'pdf') return 'pdf'
  if (ext === 'xls' || ext === 'xlsx' || ext === 'csv') return 'sheet'
  if (ext === 'png' || ext === 'jpg' || ext === 'jpeg') return 'image'
  if (ext === 'doc' || ext === 'docx') return 'doc'
  return 'text'
}

export function resolveMimeType(name: string, providedType?: string): string {
  const ext = getFileExtension(name)
  if (EXTENSION_MIME_MAP[ext]) return EXTENSION_MIME_MAP[ext]
  return providedType || 'application/octet-stream'
}

export function sanitizeFileName(name: string): string {
  const base = name.split(/[\\/]/).pop() ?? 'document'
  return base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'document'
}

export function buildContentDisposition(disposition: 'inline' | 'attachment', filename: string): string {
  const fallback = sanitizeFileName(filename).replace(/"/g, '')
  const encoded = encodeURIComponent(filename)
  return `${disposition}; filename="${fallback}"; filename*=UTF-8''${encoded}`
}
