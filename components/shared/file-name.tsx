import Link from 'next/link'
import { FileImage, FileSpreadsheet, FileText, FileType, type LucideIcon } from 'lucide-react'
import type { FileKind } from '@/lib/data'
import { shortFingerprint } from '@/lib/format'
import { cn } from '@/lib/utils'

const kindIcons: Record<FileKind, LucideIcon> = {
  pdf: FileType,
  doc: FileText,
  sheet: FileSpreadsheet,
  image: FileImage,
  text: FileText,
}

export function FileKindIcon({ kind, className }: { kind: FileKind; className?: string }) {
  const Icon = kindIcons[kind]
  return (
    <span
      className={cn('flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted text-primary', className)}
      aria-hidden="true"
    >
      <Icon className="size-4" />
    </span>
  )
}

export function Fingerprint({ value, className }: { value: string; className?: string }) {
  return (
    <span className={cn('font-mono text-xs text-muted-foreground', className)} title={`sha256:${value}`}>
      sha256:{shortFingerprint(value)}
    </span>
  )
}

type FileNameProps = {
  name: string
  kind: FileKind
  fingerprint: string
  href?: string
}

export function FileName({ name, kind, fingerprint, href }: FileNameProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <FileKindIcon kind={kind} />
      <div className="flex min-w-0 flex-col">
        {href ? (
          <Link
            href={href}
            className="truncate font-medium text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:underline"
          >
            {name}
          </Link>
        ) : (
          <span className="truncate font-medium">{name}</span>
        )}
        <Fingerprint value={fingerprint} />
      </div>
    </div>
  )
}
