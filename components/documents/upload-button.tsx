'use client'

import { useRef, type ChangeEvent } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024

export function UploadButton({ onFiles, pending = false }: { onFiles: (files: File[]) => void; pending?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    if (files.length) onFiles(files)
    event.target.value = ''
  }

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.md,.png,.jpg,.jpeg"
        onChange={handleChange}
        disabled={pending}
      />
      <Button size="lg" onClick={() => inputRef.current?.click()} disabled={pending}>
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Upload aria-hidden="true" />}
        {pending ? 'Uploading...' : 'Upload files'}
      </Button>
    </>
  )
}
