import { FileName } from '@/components/shared/file-name'
import { PermissionBadge, RevokedBadge } from '@/components/shared/status-badges'
import { UserChip } from '@/components/shared/user-chip'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatBytes, formatDate } from '@/lib/format'
import type { DocumentRecord, Share, User } from '@/lib/types'

export type SharedRow = { share: Share; document: DocumentRecord; owner: User }

export function SharedTable({ rows }: { rows: SharedRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className="pl-4">Name</TableHead>
            <TableHead className="hidden md:table-cell">Shared by</TableHead>
            <TableHead className="hidden lg:table-cell">Size</TableHead>
            <TableHead className="hidden sm:table-cell">Shared</TableHead>
            <TableHead className="pr-4">Permission</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map(({ share, document, owner }) => {
            const revoked = Boolean(share.revokedAt)
            return (
              <TableRow key={share.id} className={revoked ? 'opacity-70' : undefined}>
                <TableCell className="max-w-64 py-3 pl-4 sm:max-w-sm">
                  <FileName
                    name={document.name}
                    kind={document.kind}
                    fingerprint={document.fingerprint}
                    href={`/shared/${document.id}`}
                  />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <UserChip user={owner} />
                </TableCell>
                <TableCell className="hidden font-mono text-sm tabular-nums text-muted-foreground lg:table-cell">
                  {formatBytes(document.sizeBytes)}
                </TableCell>
                <TableCell className="hidden text-sm text-muted-foreground sm:table-cell">
                  <time dateTime={share.sharedAt}>{formatDate(share.sharedAt)}</time>
                </TableCell>
                <TableCell className="pr-4">
                  {revoked ? <RevokedBadge /> : <PermissionBadge permission={share.permission} />}
                </TableCell>
              </TableRow>
            )
          })}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                No files have been shared with you yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
