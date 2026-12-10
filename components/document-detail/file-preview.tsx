'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { FileLock, Loader2, ShieldAlert } from 'lucide-react'
import type { DocumentRecord, Permission } from '@/lib/types'

export function FilePreview({
  document,
  viewerName,
  permission,
}: {
  document: DocumentRecord
  viewerName: string
  permission: Permission
}) {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'ready' | 'denied' | 'error'>('loading')
  const [blobUrl, setBlobUrl] = useState<string | null>(null)
  const [textBody, setTextBody] = useState<string | null>(null)
  const [htmlUrl, setHtmlUrl] = useState<string | null>(null)

  const watermark = `${viewerName} · ${permission === 'download' ? 'Download' : 'View only'}`

  useEffect(() => {
    let active = true
    let createdObjectUrl: string | null = null

    async function loadPreview() {
      setStatus('loading')
      setBlobUrl(null)
      setTextBody(null)
      setHtmlUrl(null)

      try {
        const response = await fetch(`/api/documents/${document.id}/preview`, {
          method: 'GET',
          cache: 'no-store',
        })

        if (!active) return

        if (response.status === 401 || response.status === 403 || response.status === 404) {
          setStatus('denied')
          router.refresh()
          return
        }

        if (!response.ok) {
          setStatus('error')
          return
        }

        if (document.kind === 'text') {
          const text = await response.text()
          if (!active) return
          setTextBody(text)
          setStatus('ready')
          return
        }

        if (document.kind === 'image') {
          const blob = await response.blob()
          if (!active) return
          createdObjectUrl = URL.createObjectURL(blob)
          setBlobUrl(createdObjectUrl)
          setStatus('ready')
          return
        }

        // PDF, Word, Spreadsheet: server returns derived HTML. Never expose original bytes.
        const html = await response.text()
        if (!active) return
        createdObjectUrl = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
        setHtmlUrl(createdObjectUrl)
        setStatus('ready')
      } catch {
        if (active) setStatus('error')
      }
    }

    loadPreview()

    return () => {
      active = false
      if (createdObjectUrl) {
        URL.revokeObjectURL(createdObjectUrl)
      }
    }
  }, [document.id, document.kind, router])

  return (
    <figure className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-xl border bg-muted p-4 sm:p-8">
        <article
          className="relative mx-auto flex min-h-96 w-full max-w-2xl flex-col gap-4 overflow-hidden rounded-sm bg-card p-6 shadow-sm select-none sm:p-8"
          aria-label={`Preview of ${document.name}`}
        >
          <header className="flex flex-col gap-1 border-b pb-4">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">TrustVault · Private Preview</p>
            <h2 className="text-lg font-semibold text-balance">{document.name}</h2>
          </header>

          {status === 'loading' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" aria-hidden="true" />
              Verifying permission and loading preview…
            </div>
          )}

          {status === 'denied' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-sm text-destructive">
              <ShieldAlert className="size-6" aria-hidden="true" />
              Access to this document has been revoked or denied.
            </div>
          )}

          {status === 'error' && (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
              <ShieldAlert className="size-6" aria-hidden="true" />
              Could not load preview from private storage.
            </div>
          )}

          {status === 'ready' && document.kind === 'image' && blobUrl && (
            <div className="flex flex-1 items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={blobUrl}
                alt={document.name}
                className="max-h-[560px] w-auto rounded object-contain"
                draggable={false}
              />
            </div>
          )}

          {(status === 'ready' && (document.kind === 'pdf' || document.kind === 'doc' || document.kind === 'sheet')) && htmlUrl && (
            <iframe
              src={htmlUrl}
              title={document.name}
              className="h-[580px] w-full rounded border bg-background"
            />
          )}

          {status === 'ready' && document.kind === 'text' && (
            <pre className="max-h-[560px] overflow-auto whitespace-pre-wrap rounded bg-muted/40 p-4 font-mono text-xs leading-relaxed">
              {textBody || '(Empty file)'}
            </pre>
          )}

          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
            <span className="-rotate-30 font-mono text-sm whitespace-nowrap text-foreground/10 sm:text-base">
              {watermark} · {watermark}
            </span>
          </div>
        </article>
      </div>
      <figcaption className="text-xs text-muted-foreground">
        {document.pages ? `Page 1 of ${document.pages} · ` : ''}Streamed via server authorization · Watermarked for {viewerName}
      </figcaption>
    </figure>
  )
}
