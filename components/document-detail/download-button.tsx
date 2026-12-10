'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { formatBytes } from '@/lib/format'

export function DownloadButton({
  documentId,
  fileName,
  sizeBytes,
}: {
  documentId: string
  fileName: string
  sizeBytes: number
}) {
  const router = useRouter()
  const [pending, setPending] = useState(false)

  async function handleDownload() {
    setPending(true)
    try {
      const response = await fetch(`/api/documents/${documentId}/download`, {
        method: 'GET',
        cache: 'no-store',
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        toast.error(data?.error ?? 'Download denied.')
        router.refresh()
        return
      }

      const blob = await response.blob()
      const objectUrl = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = objectUrl
      anchor.download = fileName
      document.body.appendChild(anchor)
      anchor.click()
      anchor.remove()
      URL.revokeObjectURL(objectUrl)

      toast.success('Download started', {
        description: `${fileName} · ${formatBytes(sizeBytes)} · logged to audit`,
      })
    } catch {
      toast.error('Network error while downloading file.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Button size="lg" onClick={handleDownload} disabled={pending}>
      {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Download aria-hidden="true" />}
      {pending ? 'Downloading...' : 'Download'}
    </Button>
  )
}
