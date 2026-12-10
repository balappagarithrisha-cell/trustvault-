import type { Metadata } from 'next'
import { EyeOff, FileClock, Lock } from 'lucide-react'
import { AuthForm } from '@/components/auth/auth-form'
import { Logo } from '@/components/brand/logo'

export const metadata: Metadata = { title: 'Sign in' }

const principles = [
  { icon: Lock, title: 'Private by default', body: 'Every upload is visible only to you until you choose to share it.' },
  { icon: EyeOff, title: 'View or download, never both by accident', body: 'Grant exactly the permission a colleague needs, and revoke it in one click.' },
  { icon: FileClock, title: 'Every action on the record', body: 'Views, downloads, and denied attempts land in an append-only audit log.' },
]

export default function LoginPage() {
  return (
    <main className="grid min-h-svh lg:grid-cols-2">
      <section className="hidden flex-col justify-between gap-10 bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <Logo tone="inverse" className="text-lg text-sidebar-accent-foreground" />
        <div className="flex max-w-md flex-col gap-8">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-sidebar-accent-foreground text-balance">
            Share sensitive documents without losing track of who holds them.
          </h2>
          <ul className="flex flex-col gap-6">
            {principles.map(({ icon: Icon, title, body }) => (
              <li key={title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-sidebar-primary" aria-hidden="true">
                  <Icon className="size-4" />
                </span>
                <div className="flex flex-col gap-1">
                  <p className="font-medium text-sidebar-accent-foreground">{title}</p>
                  <p className="text-sm leading-relaxed">{body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="font-mono text-xs text-sidebar-foreground/70">AES-256 at rest · TLS 1.3 in transit</p>
      </section>

      <section className="flex flex-col items-center justify-center gap-8 px-6 py-12">
        <Logo className="text-lg lg:hidden" />
        <div className="flex w-full max-w-sm flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Welcome to TrustVault</h1>
            <p className="text-sm text-muted-foreground">Sign in or create an account with your work email.</p>
          </div>
          <AuthForm />
        </div>
      </section>
    </main>
  )
}
