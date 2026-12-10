import Link from 'next/link'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Logo } from '@/components/brand/logo'
import { Button } from '@/components/ui/button'

type StatusScreenProps = {
  icon: LucideIcon
  code: string
  title: string
  description: string
  details?: ReactNode
}

export function StatusScreen({ icon: Icon, code, title, description, details }: StatusScreenProps) {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-10 px-6 py-16">
      <Link href="/documents" aria-label="TrustVault home">
        <Logo />
      </Link>
      <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-xl border bg-card p-8 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive" aria-hidden="true">
          <Icon className="size-6" />
        </span>
        <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">{code}</p>
        <div className="flex flex-col gap-2">
          <h1 className="text-xl font-semibold tracking-tight text-balance">{title}</h1>
          <p className="text-sm leading-relaxed text-muted-foreground text-pretty">{description}</p>
        </div>
        {details}
        <div className="flex flex-wrap justify-center gap-2">
          <Button nativeButton={false} render={<Link href="/documents" />}>
            Go to My Documents
          </Button>
          <Button variant="outline" nativeButton={false} render={<Link href="/shared" />}>
            Shared with me
          </Button>
        </div>
      </div>
      <p className="max-w-sm text-center text-xs leading-relaxed text-muted-foreground">
        This attempt has been recorded in the document&apos;s audit log.
      </p>
    </main>
  )
}
