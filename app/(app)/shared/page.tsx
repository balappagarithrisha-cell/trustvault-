import type { Metadata } from 'next'
import { PageHeader } from '@/components/shared/page-header'
import { SharedTable } from '@/components/shared-with-me/shared-table'
import { getSharesWithUser } from '@/lib/data'
import { requireAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Shared with me' }

export default async function SharedPage() {
  const { userId } = await requireAuthenticatedUser()
  const rows = (await getSharesWithUser(userId)).sort(
    (a, b) =>
      Number(Boolean(a.share.revokedAt)) - Number(Boolean(b.share.revokedAt)) ||
      b.share.sharedAt.localeCompare(a.share.sharedAt),
  )

  return (
    <>
      <PageHeader
        title="Shared with me"
        description="Files colleagues have granted you access to. Your permission decides whether you can download."
      />
      <SharedTable rows={rows} />
    </>
  )
}
