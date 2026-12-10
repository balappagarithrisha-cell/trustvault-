import Link from 'next/link'
import type { ReactNode } from 'react'
import { Logo } from '@/components/brand/logo'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { initials } from '@/lib/format'
import { requireAuthenticatedUser } from '@/lib/supabase/server'
import type { User } from '@/lib/types'
import { NavLinks } from './nav-links'
import { SignOutButton } from './sign-out-button'

function CurrentUser({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-8">
        <AvatarFallback className="bg-sidebar-primary text-xs font-semibold text-sidebar-primary-foreground">
          {initials(user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="hidden min-w-0 flex-col md:flex">
        <span className="truncate text-sm font-medium text-sidebar-accent-foreground">{user.name}</span>
        <span className="truncate text-xs text-sidebar-foreground/70">{user.email}</span>
      </div>
      <SignOutButton />
    </div>
  )
}

export async function AppShell({ children }: { children: ReactNode }) {
  const { profile } = await requireAuthenticatedUser()

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="flex flex-col gap-3 bg-sidebar p-3 text-sidebar-foreground md:sticky md:top-0 md:h-svh md:w-64 md:shrink-0 md:gap-8 md:p-5">
        <div className="flex items-center justify-between gap-3">
          <Link href="/documents" aria-label="TrustVault home">
            <Logo tone="inverse" className="text-sidebar-accent-foreground" />
          </Link>
          <div className="md:hidden">
            <CurrentUser user={profile} />
          </div>
        </div>
        <nav aria-label="Primary" className="md:flex-1">
          <div className="md:hidden">
            <NavLinks orientation="horizontal" />
          </div>
          <div className="hidden md:block">
            <NavLinks />
          </div>
        </nav>
        <div className="hidden border-t border-sidebar-border pt-5 md:block">
          <CurrentUser user={profile} />
        </div>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col gap-8 px-4 py-6 md:px-10 md:py-10">{children}</main>
    </div>
  )
}
