import { VisibilityBadge } from '@/components/shared/status-badges'
import { FileName } from '@/components/shared/file-name'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatBytes, formatDate } from '@/lib/format'
import type { DocumentRecord } from '@/lib/types'

export type OwnedDocumentRow = DocumentRecord & { shareCount: number }

export function DocumentsTable({ rows }: { rows: OwnedDocumentRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className="pl-4">Name</TableHead>
            <TableHead className="hidden sm:table-cell">Size</TableHead>
            <TableHead className="hidden md:table-cell">Uploaded</TableHead>
            <TableHead className="pr-4">Visibility</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((doc) => (
            <TableRow key={doc.id}>
              <TableCell className="max-w-64 py-3 pl-4 sm:max-w-sm">
                <FileName name={doc.name} kind={doc.kind} fingerprint={doc.fingerprint} href={`/documents/${doc.id}`} />
              </TableCell>
              <TableCell className="hidden font-mono text-sm tabular-nums text-muted-foreground sm:table-cell">
                {formatBytes(doc.sizeBytes)}
              </TableCell>
              <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                <time dateTime={doc.uploadedAt}>{formatDate(doc.uploadedAt)}</time>
              </TableCell>
              <TableCell className="pr-4">
                <VisibilityBadge shareCount={doc.shareCount} />
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={4} className="py-10 text-center text-sm text-muted-foreground">
                No documents yet. Upload a file to store it privately in your vault.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
