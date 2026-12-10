import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Eye } from 'lucide-react'
import { DownloadButton } from '@/components/document-detail/download-button'
import { FileInfoCard } from '@/components/document-detail/file-info-card'
import { FilePreview } from '@/components/document-detail/file-preview'
import { BackLink } from '@/components/shared/back-link'
import { Fingerprint } from '@/components/shared/file-name'
import { PageHeader } from '@/components/shared/page-header'
import { PermissionBadge } from '@/components/shared/status-badges'
import { recordAuditEvent } from '@/lib/audit'
import { authorizeDocumentAccess, isUuid } from '@/lib/authz'
import { getDocument, getUser } from '@/lib/data'
import { requireAuthenticatedUser } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const doc = await getDocument(id)
  return { title: doc?.name ?? 'Document' }
}

export default async function SharedDocumentPage({ params }: Props) {
  const { id } = await params
  const { userId, email, profile } = await requireAuthenticatedUser()
  const decision = await authorizeDocumentAccess(id, userId, 'view')

  if (decision.allowed && decision.role === 'owner') {
    redirect(`/documents/${id}`)
  }

  if (!decision.allowed) {
    await recordAuditEvent({
      actorId: userId,
      actorEmail: email,
      action: 'access',
      documentId: isUuid(id) ? id : null,
      documentName: decision.document?.name ?? null,
      result: 'denied',
      metadata: { reason: decision.reason, requested_id: id },
    })

    if (decision.reason === 'revoked') {
      redirect(`/share-revoked?doc=${encodeURIComponent(id)}`)
    }
    redirect(`/access-denied?doc=${encodeURIComponent(id)}`)
  }

  const { document, share } = decision
  const owner = (await getUser(document.ownerId)) ?? {
    id: document.ownerId,
    name: 'Document owner',
    email: '',
    department: 'Unknown',
  }
  const canDownload = share.permission === 'download'

  return (
    <>
      <div className="flex flex-col gap-4">
        <BackLink href="/shared" label="Shared with me" />
        <PageHeader
          title={document.name}
          eyebrow={<Fingerprint value={document.fingerprint} />}
          description={`Shared with you by ${owner.name}.`}
          actions={
            <>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                Your access
                <PermissionBadge permission={share.permission} />
              </span>
              {canDownload && (
                <DownloadButton documentId={document.id} fileName={document.name} sizeBytes={document.sizeBytes} />
              )}
            </>
          }
        />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-4 lg:col-span-3">
          {!canDownload && (
            <p className="flex items-start gap-2 rounded-lg border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground">
              <Eye className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              You have view-only access. Ask {owner.name} for download permission if you need a copy.
            </p>
          )}
          <FilePreview document={document} viewerName={profile.name} permission={share.permission} />
        </div>
        <div className="lg:col-span-2">
          <FileInfoCard document={document} owner={owner} />
        </div>
      </div>
    </>
  )
}
