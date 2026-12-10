'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FileClock, FolderLock, Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'

const links = [
  { href: '/documents', label: 'My Documents', icon: FolderLock },
  { href: '/shared', label: 'Shared with me', icon: Inbox },
  { href: '/audit', label: 'Audit log', icon: FileClock },
]

export function NavLinks({ orientation = 'vertical' }: { orientation?: 'vertical' | 'horizontal' }) {
  const pathname = usePathname()

  return (
    <ul className={cn('flex gap-1', orientation === 'vertical' ? 'flex-col' : 'grid grid-cols-3')}>
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`)
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex items-center rounded-md py-2 font-medium whitespace-nowrap transition-colors',
                orientation === 'vertical' ? 'gap-2.5 px-3 text-sm' : 'justify-center gap-1.5 px-1 text-xs',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-accent-foreground',
              )}
            >
              <Icon className={cn('size-4', active && 'text-sidebar-primary')} aria-hidden="true" />
              {label}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
