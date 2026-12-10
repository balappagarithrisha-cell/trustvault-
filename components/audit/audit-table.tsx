import { ResultBadge } from '@/components/shared/status-badges'
import { UserChip } from '@/components/shared/user-chip'
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { AuditRowItem } from '@/lib/data'
import { formatDateTime } from '@/lib/format'

export type AuditRow = AuditRowItem

const actionLabels: Record<AuditRowItem['action'], string> = {
  login: 'Login',
  signup: 'Sign up',
  upload: 'Uploaded',
  share: 'Shared',
  revoke: 'Revoked share',
  view: 'Viewed',
  download: 'Downloaded',
  delete: 'Deleted',
  access: 'Access attempt',
}

export function AuditTable({ rows }: { rows: AuditRow[] }) {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableCaption className="sr-only">Read-only audit log of document access events</TableCaption>
        <TableHeader>
          <TableRow className="bg-muted/60 hover:bg-muted/60">
            <TableHead className="pl-4">Timestamp</TableHead>
            <TableHead>Actor</TableHead>
            <TableHead>Action</TableHead>
            <TableHead className="hidden md:table-cell">Document</TableHead>
            <TableHead className="pr-4">Result</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((event) => (
            <TableRow key={event.id}>
              <TableCell className="py-3 pl-4 font-mono text-xs whitespace-nowrap text-muted-foreground">
                <time dateTime={event.timestamp}>{formatDateTime(event.timestamp)}</time>
              </TableCell>
              <TableCell>
                <UserChip user={event.actor} />
              </TableCell>
              <TableCell className="text-sm whitespace-nowrap">{actionLabels[event.action] ?? event.action}</TableCell>
              <TableCell className="hidden max-w-56 truncate text-sm md:table-cell">{event.documentNameLabel}</TableCell>
              <TableCell className="pr-4">
                <ResultBadge result={event.result} />
              </TableCell>
            </TableRow>
          ))}
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-10 text-center text-sm text-muted-foreground">
                No audit events recorded yet.
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  )
}
