'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Permission, User } from '@/lib/types'
import { ShareDialog } from './share-dialog'
import { SharesList, type ActiveShare } from './shares-list'

type ShareManagerProps = {
  documentId: string
  documentName: string
  initialShares: ActiveShare[]
  directory: User[]
}

export function ShareManager({ documentId, documentName, initialShares, directory }: ShareManagerProps) {
  const router = useRouter()
  const [shares, setShares] = useState(initialShares)
  const [pending, setPending] = useState(false)

  const sharedIds = new Set(shares.map((s) => s.grantee))
  const available = directory.filter((u) => !sharedIds.has(u.id))

  async function handleShare(recipient: User, permission: Permission) {
    setPending(true)
    try {
      const response = await fetch(`/api/documents/${documentId}/shares`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ grantee: recipient.id, permission }),
      })
      const data = await response.json().catch(() => null)

      if (!response.ok || !data?.share) {
        toast.error(data?.error ?? 'Could not share document.')
        return
      }

      setShares((prev) => [data.share as ActiveShare, ...prev])
      toast.success(`Shared with ${recipient.name}`, {
        description: permission === 'download' ? 'They can view and download.' : 'They can view only.',
      })
      router.refresh()
    } catch {
      toast.error('Network error while sharing document.')
    } finally {
      setPending(false)
    }
  }

  async function handleRevoke(share: ActiveShare) {
    setPending(true)
    try {
      const response = await fetch(`/api/shares/${share.id}/revoke`, {
        method: 'POST',
      })
      const data = await response.json().catch(() => null)

      if (!response.ok) {
        toast.error(data?.error ?? 'Could not revoke access.')
        return
      }

      setShares((prev) => prev.filter((s) => s.id !== share.id))
      toast(`Access revoked for ${share.recipient.name}`, {
        description: 'They will see a “Share revoked” notice if they try to open it.',
      })
      router.refresh()
    } catch {
      toast.error('Network error while revoking share.')
    } finally {
      setPending(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">People with access</CardTitle>
        <CardDescription>
          {shares.length === 0 ? 'Not shared with anyone yet.' : `${shares.length} active share${shares.length > 1 ? 's' : ''}`}
        </CardDescription>
        <CardAction>
          <ShareDialog documentName={documentName} colleagues={available} onShare={handleShare} disabled={pending} />
        </CardAction>
      </CardHeader>
      <CardContent>
        <SharesList shares={shares} onRevoke={handleRevoke} disabled={pending} />
      </CardContent>
    </Card>
  )
}
