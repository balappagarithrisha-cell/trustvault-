import { Ban, Check, Download, Eye, Lock, Users } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { AuditResult, Permission } from '@/lib/data'
import { cn } from '@/lib/utils'

export function PermissionBadge({ permission, className }: { permission: Permission; className?: string }) {
  const isDownload = permission === 'download'
  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1 font-medium',
        isDownload ? 'border-accent bg-accent/25 text-accent-foreground' : 'border-border bg-muted text-muted-foreground',
        className,
      )}
    >
      {isDownload ? <Download aria-hidden="true" /> : <Eye aria-hidden="true" />}
      {isDownload ? 'Download' : 'View only'}
    </Badge>
  )
}

export function VisibilityBadge({ shareCount }: { shareCount: number }) {
  if (shareCount === 0) {
    return (
      <Badge variant="outline" className="gap-1 border-border bg-muted text-muted-foreground">
        <Lock aria-hidden="true" />
        Private
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
      <Users aria-hidden="true" />
      Shared with {shareCount}
    </Badge>
  )
}

export function ResultBadge({ result }: { result: AuditResult }) {
  const allowed = result === 'allowed'
  return (
    <Badge
      variant="outline"
      className={cn(
        'gap-1 font-mono text-xs uppercase tracking-wide',
        allowed ? 'border-primary/30 bg-primary/10 text-primary' : 'border-destructive/30 bg-destructive/10 text-destructive',
      )}
    >
      {allowed ? <Check aria-hidden="true" /> : <Ban aria-hidden="true" />}
      {result}
    </Badge>
  )
}

export function RevokedBadge() {
  return (
    <Badge variant="outline" className="gap-1 border-destructive/30 bg-destructive/10 text-destructive">
      <Ban aria-hidden="true" />
      Revoked
    </Badge>
  )
}
