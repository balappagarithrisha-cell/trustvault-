import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import type { User } from '@/lib/data'
import { initials } from '@/lib/format'
import { cn } from '@/lib/utils'

export function UserChip({ user, showEmail = false, className }: { user: User; showEmail?: boolean; className?: string }) {
  return (
    <div className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <Avatar className="size-7">
        <AvatarFallback className="bg-secondary text-xs font-medium text-secondary-foreground">
          {initials(user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm font-medium">{user.name}</span>
        {showEmail && <span className="truncate text-xs text-muted-foreground">{user.email}</span>}
      </div>
    </div>
  )
}
