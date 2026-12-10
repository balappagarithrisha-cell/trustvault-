import sharp from 'sharp'
import { extractText } from 'unpdf'
import mammoth from 'mammoth'
import * as XLSX from 'xlsx'
import type { FileKind } from '@/lib/types'

const MAX_TEXT_CHARS = 10000
const MAX_PDF_PAGES = 100
const MAX_IMAGE_DIMENSION = 1600

interface PreviewOptions {
  buffer: Buffer | Uint8Array
  kind: FileKind
  mimeType: string
  documentName: string
  viewerName: string
}

export interface PreviewResult {
  kind: 'image' | 'text' | 'html'
  contentType: string
  data: Buffer | string
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function isDangerousUrl(value: string): boolean {
  return /^(javascript|vbscript|data|file):/i.test(value)
}

/**
 * Lightweight HTML sanitizer. Removes scriptable/executable constructs
 * so server-converted HTML (mammoth, xlsx) is safe to render on the client.
 */
function sanitizeHtml(html: string): string {
  let result = html

  result = result.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
  result = result.replace(/<(iframe|object|embed|applet|form|input|button|link|meta|base|frame|frameset)\b[^>]*>/gi, '')
  result = result.replace(/\s(on\w+)\s*=\s*(?:"[^"]*"|'[^']*'|\S+)/gi, '')
  result = result.replace(/\s(href|src|action)\s*=\s*"([^"]*)"/gi, (_match, attr, value) => {
    if (isDangerousUrl(value)) return ` ${attr}=""`
    return _match
  })
  result = result.replace(/\s(href|src|action)\s*=\s*'([^']*)'/gi, (_match, attr, value) => {
    if (isDangerousUrl(value)) return ` ${attr}=''`
    return _match
  })
  result = result.replace(/\sstyle\s*=\s*"[^"]*"/gi, '')

  return result
}

function buildWatermarkBar(viewerName: string, kindLabel: string): string {
  const safeName = escapeHtml(viewerName || 'Unknown viewer')
  return `<div class="tv-watermark-bar">TrustVault &middot; Private Preview &middot; View only &middot; ${safeName} &middot; ${escapeHtml(kindLabel)}</div>`
}

function watermarkText(viewerName: string, body: string): string {
  const safeName = escapeHtml(viewerName || 'Unknown viewer')
  return `TrustVault · Private Preview · View only · ${safeName}\n${'-'.repeat(60)}\n${body}`
}

const PREVIEW_CSS = `
  body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.55; color: #111827; background: #f9fafb; padding: 24px; }
  .tv-watermark-bar { position: fixed; top: 0; left: 0; right: 0; background: #2563eb; color: #ffffff; padding: 8px 16px; font-size: 12px; font-weight: 700; z-index: 10000; border-bottom: 3px solid #1d4ed8; box-shadow: 0 2px 6px rgba(0,0,0,0.15); }
  .tv-page { margin-bottom: 40px; page-break-after: always; }
  .tv-page-header { font-size: 11px; color: #6b7280; border-bottom: 1px solid #e5e7eb; padding-bottom: 6px; margin-bottom: 14px; letter-spacing: 0.05em; text-transform: uppercase; }
  pre { white-space: pre-wrap; word-wrap: break-word; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 6px; padding: 16px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 13px; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; margin-top: 10px; }
  th, td { border: 1px solid #d1d5db; padding: 7px 9px; text-align: left; }
  th { background: #f3f4f6; font-weight: 700; }
  h3 { font-size: 15px; color: #374151; margin-top: 22px; margin-bottom: 8px; }
`

export async function generatePreview(opts: PreviewOptions): Promise<PreviewResult> {
  const { buffer, kind, mimeType, documentName, viewerName } = opts
  const input = Buffer.from(buffer)

  switch (kind) {
    case 'image': {
      const watermarked = await sharp(input)
        .resize(MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .png()
        .toBuffer()
      return { kind: 'image', contentType: 'image/png', data: watermarked }
    }

    case 'text': {
      const raw = input.toString('utf-8')
      const limited = raw.slice(0, MAX_TEXT_CHARS)
      const truncated = raw.length > MAX_TEXT_CHARS ? '\n\n... [content truncated for preview — request download access for full file]' : ''
      return {
        kind: 'text',
        contentType: 'text/plain; charset=utf-8',
        data: watermarkText(viewerName, `${limited}${truncated}`),
      }
    }

    case 'pdf': {
      try {
        const { totalPages, text } = await extractText(input, { mergePages: false })
        const pageCount = Math.min(totalPages, MAX_PDF_PAGES)
        const pages: string[] = []

        for (let i = 0; i < pageCount; i++) {
          const pageText = text[i] ?? ''
          const escaped = pageText
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
          pages.push(
            `<div class="tv-page"><div class="tv-page-header">Page ${i + 1} of ${totalPages}</div><pre>${escapeHtml(pageText)}</pre></div>`,
          )
        }

        if (pageCount < totalPages) {
          pages.push(`<div class="tv-page"><pre>... [${totalPages - pageCount} more pages not shown in preview — request download access for full document]</pre></div>`)
        }

        const isEmpty = pages.length === 0 || pages.every((p) => p.includes('<pre></pre>') || !p.trim())
        if (isEmpty) {
          return {
            kind: 'text',
            contentType: 'text/plain; charset=utf-8',
            data: watermarkText(viewerName, 'PDF preview unavailable (no extractable text layer — scanned or image-based PDF). Please request download access from the document owner.'),
          }
        }

        const body = buildWatermarkBar(viewerName, 'PDF document') + pages.join('')
        return { kind: 'html', contentType: 'text/html; charset=utf-8', data: wrapHtml(body) }
      } catch {
        return {
          kind: 'text',
          contentType: 'text/plain; charset=utf-8',
          data: watermarkText(viewerName, 'PDF preview unavailable (could not parse document). Please request download access from the document owner.'),
        }
      }
    }

    case 'doc': {
      try {
        const { value: html } = await mammoth.convertToHtml({ buffer: input })
        const sanitized = sanitizeHtml(html ?? '')
        const body = buildWatermarkBar(viewerName, 'Word document') + sanitized
        return { kind: 'html', contentType: 'text/html; charset=utf-8', data: wrapHtml(body) }
      } catch {
        return {
          kind: 'text',
          contentType: 'text/plain; charset=utf-8',
          data: watermarkText(viewerName, 'Word document preview unavailable (could not parse document). Please request download access from the document owner.'),
        }
      }
    }

    case 'sheet': {
      try {
        const workbook = XLSX.read(input, { type: 'buffer' })
        let sheetsHtml = ''
        for (const sheetName of workbook.SheetNames) {
          const worksheet = workbook.Sheets[sheetName]
          const sheetHtml = XLSX.utils.sheet_to_html(worksheet)
          sheetsHtml += `<h3>${escapeHtml(sheetName)}</h3>${sanitizeHtml(sheetHtml)}`
        }
        const body = buildWatermarkBar(viewerName, 'Spreadsheet') + sheetsHtml
        return { kind: 'html', contentType: 'text/html; charset=utf-8', data: wrapHtml(body) }
      } catch {
        return {
          kind: 'text',
          contentType: 'text/plain; charset=utf-8',
          data: watermarkText(viewerName, 'Spreadsheet preview unavailable (could not parse document). Please request download access from the document owner.'),
        }
      }
    }

    default: {
      return {
        kind: 'text',
        contentType: 'text/plain; charset=utf-8',
        data: watermarkText(viewerName, `Preview not available for file type "${kind}". Request download access from the document owner.`),
      }
    }
  }
}

function wrapHtml(body: string): string {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${PREVIEW_CSS}</style></head><body>${body}</body></html>`
}
