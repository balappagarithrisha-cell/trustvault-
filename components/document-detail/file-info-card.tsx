import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { FileKindIcon } from '@/components/shared/file-name'
import { UserChip } from '@/components/shared/user-chip'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import type { DocumentRecord, User } from '@/lib/data'
import { formatBytes, formatDateTime } from '@/lib/format'

const kindLabels = { pdf: 'PDF document', doc: 'Word document', sheet: 'Spreadsheet', image: 'Image', text: 'Text file' }

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-medium sm:text-right">{children}</dd>
    </div>
  )
}

export function FileInfoCard({ document, owner, auditHref }: { document: DocumentRecord; owner: User; auditHref?: string }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-3">
        <FileKindIcon kind={document.kind} className="size-10" />
        <CardTitle className="text-base">File information</CardTitle>
      </CardHeader>
      <CardContent>
        <dl>
          <InfoRow label="Type">{kindLabels[document.kind]}</InfoRow>
          <InfoRow label="Size">
            <span className="font-mono tabular-nums">{formatBytes(document.sizeBytes)}</span>
          </InfoRow>
          {document.pages && <InfoRow label="Pages">{document.pages}</InfoRow>}
          <InfoRow label="Uploaded">
            <time dateTime={document.uploadedAt}>{formatDateTime(document.uploadedAt)}</time>
          </InfoRow>
          <InfoRow label="Owner">
            <UserChip user={owner} className="sm:justify-end" />
          </InfoRow>
          <InfoRow label="SHA-256">
            <span className="block break-all font-mono text-xs text-muted-foreground">{document.fingerprint}</span>
          </InfoRow>
        </dl>
      </CardContent>
      {auditHref && (
        <CardFooter>
          <Link
            href={auditHref}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
          >
            View this file&apos;s audit log
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </CardFooter>
      )}
    </Card>
  )
}
