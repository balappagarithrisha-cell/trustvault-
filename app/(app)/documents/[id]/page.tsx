import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { DeleteDocumentButton } from '@/components/document-detail/delete-document-button'
import { DownloadButton } from '@/components/document-detail/download-button'
import { FileInfoCard } from '@/components/document-detail/file-info-card'
import { ShareManager } from '@/components/document-detail/share-manager'
import { BackLink } from '@/components/shared/back-link'
import { Fingerprint } from '@/components/shared/file-name'
import { PageHeader } from '@/components/shared/page-header'
import { authorizeDocumentAccess } from '@/lib/authz'
import { getActiveSharesForDocument, getColleagues, getDocument } from '@/lib/data'
import { requireAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const doc = await getDocument(id)
  return { title: doc?.name ?? 'Document' }
}

export default async function OwnerDocumentPage({ params }: Props) {
  const { id } = await params
  const { userId, profile } = await requireAuthenticatedUser()
  const decision = await authorizeDocumentAccess(id, userId, 'view')

  if (!decision.allowed) {
    if (decision.reason === 'invalid_id' || decision.reason === 'not_found') {
      notFound()
    }
    redirect(`/shared/${id}`)
  }

  if (decision.role !== 'owner') {
    redirect(`/shared/${id}`)
  }

  const { document } = decision
  const [shares, colleagues] = await Promise.all([getActiveSharesForDocument(document.id), getColleagues(userId)])

  return (
    <>
      <div className="flex flex-col gap-4">
        <BackLink href="/documents" label="My Documents" />
        <PageHeader
          title={document.name}
          eyebrow={<Fingerprint value={document.fingerprint} />}
          description="You own this file. Only the people listed below can open it."
          actions={
            <>
              <DownloadButton documentId={document.id} fileName={document.name} sizeBytes={document.sizeBytes} />
              <DeleteDocumentButton documentId={document.id} documentName={document.name} />
            </>
          }
        />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <ShareManager
            documentId={document.id}
            documentName={document.name}
            initialShares={shares}
            directory={colleagues}
          />
        </div>
        <div className="lg:col-span-2">
          <FileInfoCard document={document} owner={profile} auditHref={`/audit?doc=${document.id}`} />
        </div>
      </div>
    </>
  )
}
