import type { Metadata } from 'next'
import { LinkIcon } from 'lucide-react'
import { StatusScreen } from '@/components/shared/status-screen'
import { getRevokedShareForUser } from '@/lib/data'
import { formatDateTime } from '@/lib/format'
import { getAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Share revoked' }

type Props = { searchParams: Promise<{ doc?: string }> }

export default async function ShareRevokedPage({ searchParams }: Props) {
  const { doc } = await searchParams
  const auth = await getAuthenticatedUser()
  const revokedInfo = auth && doc ? await getRevokedShareForUser(doc, auth.userId) : null

  return (
    <StatusScreen
      icon={LinkIcon}
      code="410 · Share revoked"
      title="This share has been revoked"
      description="The owner removed your access to this document. Any previous view or download permission no longer applies."
      details={
        revokedInfo?.share.revokedAt ? (
          <dl className="w-full rounded-lg bg-muted px-4 py-3 text-left text-sm">
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-muted-foreground">Document</dt>
              <dd className="truncate font-medium">{revokedInfo.documentName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-muted-foreground">Revoked by</dt>
              <dd className="font-medium">{revokedInfo.ownerName}</dd>
            </div>
            <div className="flex justify-between gap-4 py-1">
              <dt className="text-muted-foreground">When</dt>
              <dd className="font-mono text-xs">{formatDateTime(revokedInfo.share.revokedAt)}</dd>
            </div>
          </dl>
        ) : undefined
      }
    />
  )
}
