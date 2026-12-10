'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { FolderLock, Inbox, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/shared/page-header'
import { StatCard } from '@/components/shared/stat-card'
import { DocumentsTable, type OwnedDocumentRow } from './documents-table'
import { MAX_UPLOAD_BYTES, UploadButton } from './upload-button'

type DocumentsViewProps = {
  initialRows: OwnedDocumentRow[]
  sharedWithMeCount: number
  activeShareCount: number
}

export function DocumentsView({ initialRows, sharedWithMeCount, activeShareCount }: DocumentsViewProps) {
  const router = useRouter()
  const [rows, setRows] = useState(initialRows)
  const [uploading, setUploading] = useState(false)

  async function handleFiles(files: File[]) {
    const accepted = files.filter((f) => f.size > 0 && f.size <= MAX_UPLOAD_BYTES)
    const rejectedCount = files.length - accepted.length
    if (rejectedCount > 0) {
      toast.error(`${rejectedCount} file${rejectedCount > 1 ? 's' : ''} exceeded the 50 MB limit or were empty.`)
    }
    if (!accepted.length) return

    const formData = new FormData()
    for (const file of accepted) {
      formData.append('files', file)
    }

    setUploading(true)
    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        body: formData,
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(data?.error ?? 'Upload failed.')
        return
      }

      const uploadedRows: OwnedDocumentRow[] = data?.documents ?? []
      if (uploadedRows.length > 0) {
        setRows((prev) => [...uploadedRows, ...prev])
        toast.success(`${uploadedRows.length} file${uploadedRows.length > 1 ? 's' : ''} uploaded`, {
          description: 'Stored in private storage — only you can access them until you share.',
        })
      }

      if (Array.isArray(data?.rejected) && data.rejected.length > 0) {
        toast.error(`Skipped unsupported or invalid file(s): ${data.rejected.join(', ')}`)
      }

      router.refresh()
    } catch {
      toast.error('Network error while uploading files.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <PageHeader
        title="My Documents"
        description="Everything you upload is private by default. Open a file to share it."
        actions={<UploadButton onFiles={handleFiles} pending={uploading} />}
      />
      <section aria-label="Summary" className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Files I own" value={rows.length} hint="Stored in private storage" icon={FolderLock} />
        <StatCard label="Shared with me" value={sharedWithMeCount} hint="From colleagues, active access" icon={Inbox} />
        <StatCard label="Active shares" value={activeShareCount} hint="Grants you can revoke" icon={Share2} />
      </section>
      <section aria-labelledby="files-heading" className="flex flex-col gap-3">
        <h2 id="files-heading" className="text-sm font-semibold text-muted-foreground">
          Files ({rows.length})
        </h2>
        <DocumentsTable rows={rows} />
      </section>
    </>
  )
}
