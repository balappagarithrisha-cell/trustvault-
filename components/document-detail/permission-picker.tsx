import { Download, Eye } from 'lucide-react'
import type { Permission } from '@/lib/data'
import { cn } from '@/lib/utils'

const options: { value: Permission; label: string; description: string; icon: typeof Eye }[] = [
  { value: 'view', label: 'View only', description: 'Read in the browser. No file download.', icon: Eye },
  { value: 'download', label: 'Download', description: 'View and save a copy of the file.', icon: Download },
]

export function PermissionPicker({ value, onChange }: { value: Permission; onChange: (value: Permission) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">Permission</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(({ value: optionValue, label, description, icon: Icon }) => {
          const checked = value === optionValue
          return (
            <label
              key={optionValue}
              className={cn(
                'flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50',
                checked ? 'border-primary bg-primary/5' : 'hover:bg-muted',
              )}
            >
              <input
                type="radio"
                name="permission"
                value={optionValue}
                checked={checked}
                onChange={() => onChange(optionValue)}
                className="sr-only"
              />
              <Icon className={cn('mt-0.5 size-4 shrink-0', checked ? 'text-primary' : 'text-muted-foreground')} aria-hidden="true" />
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">{label}</span>
                <span className="text-xs leading-relaxed text-muted-foreground">{description}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
