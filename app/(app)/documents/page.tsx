import type { Metadata } from 'next'
import { DocumentsView } from '@/components/documents/documents-view'
import { getOwnedDocuments, getSharesWithUser } from '@/lib/data'
import { requireAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'My Documents' }

export default async function DocumentsPage() {
  const { userId } = await requireAuthenticatedUser()
  const [rows, sharedRows] = await Promise.all([getOwnedDocuments(userId), getSharesWithUser(userId)])

  const activeShareCount = rows.reduce((sum, doc) => sum + doc.shareCount, 0)
  const sharedWithMeCount = sharedRows.filter(({ share }) => !share.revokedAt).length

  return (
    <DocumentsView
      initialRows={rows}
      sharedWithMeCount={sharedWithMeCount}
      activeShareCount={activeShareCount}
    />
  )
}
