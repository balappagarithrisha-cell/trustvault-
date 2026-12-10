import { Lock } from 'lucide-react'
import { PermissionBadge } from '@/components/shared/status-badges'
import { UserChip } from '@/components/shared/user-chip'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/format'
import type { Share, User } from '@/lib/types'

export type ActiveShare = Share & { recipient: User }

export function SharesList({
  shares,
  onRevoke,
  disabled = false,
}: {
  shares: ActiveShare[]
  onRevoke: (share: ActiveShare) => void
  disabled?: boolean
}) {
  if (shares.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center">
        <Lock className="size-5 text-muted-foreground" aria-hidden="true" />
        <p className="text-sm font-medium">Private</p>
        <p className="text-sm text-muted-foreground">Only you can access this file.</p>
      </div>
    )
  }

  return (
    <ul className="flex flex-col divide-y rounded-lg border">
      {shares.map((share) => (
        <li key={share.id} className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between">
          <UserChip user={share.recipient} showEmail />
          <div className="flex items-center justify-between gap-3 sm:justify-end">
            <div className="flex flex-col items-start gap-1 sm:items-end">
              <PermissionBadge permission={share.permission} />
              <span className="text-xs text-muted-foreground">Since {formatDate(share.sharedAt)}</span>
            </div>
            <Button
              variant="destructive"
              size="sm"
              disabled={disabled}
              onClick={() => onRevoke(share)}
              aria-label={`Revoke access for ${share.recipient.name}`}
            >
              Revoke
            </Button>
          </div>
        </li>
      ))}
    </ul>
  )
}
