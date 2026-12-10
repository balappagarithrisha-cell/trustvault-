import { ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export function Logo({ className, tone = 'default' }: { className?: string; tone?: 'default' | 'inverse' }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <span
        className={cn(
          'flex size-7 items-center justify-center rounded-md',
          tone === 'inverse' ? 'bg-sidebar-primary text-sidebar-primary-foreground' : 'bg-primary text-primary-foreground',
        )}
        aria-hidden="true"
      >
        <ShieldCheck className="size-4" />
      </span>
      <span>TrustVault</span>
    </span>
  )
}
