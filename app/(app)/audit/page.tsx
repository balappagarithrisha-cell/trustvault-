import type { Metadata } from 'next'
import Link from 'next/link'
import { Lock, X } from 'lucide-react'
import { AuditTable } from '@/components/audit/audit-table'
import { PageHeader } from '@/components/shared/page-header'
import { Badge } from '@/components/ui/badge'
import { getAuditEvents, getDocument } from '@/lib/data'
import { requireAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Audit log' }

type Props = { searchParams: Promise<{ doc?: string }> }

export default async function AuditPage({ searchParams }: Props) {
  await requireAuthenticatedUser()
  const { doc } = await searchParams
  const filterDocument = doc ? await getDocument(doc) : null
  const rows = await getAuditEvents(filterDocument?.id ?? doc)
  const denied = rows.filter((r) => r.result === 'denied').length

  return (
    <>
      <PageHeader
        title="Audit log"
        description="An append-only record of every access decision. Entries cannot be edited or deleted."
        actions={
          <Badge variant="outline" className="h-8 gap-1.5 px-3 text-sm text-muted-foreground">
            <Lock aria-hidden="true" />
            Read-only
          </Badge>
        }
      />
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span>
          <span className="font-mono font-medium text-foreground">{rows.length}</span> events ·{' '}
          <span className="font-mono font-medium text-destructive">{denied}</span> denied
        </span>
        {doc && (
          <span className="inline-flex items-center gap-2 rounded-md border bg-card py-1 pr-1 pl-3">
            Filtered to <span className="font-medium text-foreground">{filterDocument?.name ?? doc}</span>
            <Link
              href="/audit"
              className="flex size-6 items-center justify-center rounded hover:bg-muted"
              aria-label="Clear document filter"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Link>
          </span>
        )}
      </div>
      <AuditTable rows={rows} />
    </>
  )
}
