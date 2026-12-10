'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { Permission, User } from '@/lib/types'
import { PermissionPicker } from './permission-picker'

type ShareDialogProps = {
  documentName: string
  colleagues: User[]
  onShare: (recipient: User, permission: Permission) => void | Promise<void>
  disabled?: boolean
}

export function ShareDialog({ documentName, colleagues, onShare, disabled = false }: ShareDialogProps) {
  const [open, setOpen] = useState(false)
  const [recipientId, setRecipientId] = useState<string | null>(null)
  const [permission, setPermission] = useState<Permission>('view')

  const items = [
    { label: 'Choose a colleague', value: null },
    ...colleagues.map((c) => ({ label: c.email, value: c.id })),
  ]

  function reset() {
    setRecipientId(null)
    setPermission('view')
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    const recipient = colleagues.find((c) => c.id === recipientId)
    if (!recipient) return
    await onShare(recipient, permission)
    setOpen(false)
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) reset()
      }}
    >
      <DialogTrigger render={<Button size="lg" disabled={disabled} />}>
        <Share2 aria-hidden="true" />
        Share
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Share document</DialogTitle>
            <DialogDescription className="break-all">
              Grant a colleague access to <span className="font-medium text-foreground">{documentName}</span>.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2">
            <Label htmlFor="share-recipient">Colleague email</Label>
            {colleagues.length === 0 ? (
              <p className="text-sm text-muted-foreground">Everyone in your directory already has access.</p>
            ) : (
              <Select items={items} value={recipientId} onValueChange={(value) => setRecipientId(value as string | null)}>
                <SelectTrigger id="share-recipient" className="h-10 w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {colleagues.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex flex-col">
                        <span>{c.email}</span>
                        <span className="text-xs text-muted-foreground">
                          {c.name} · {c.department}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <PermissionPicker value={permission} onChange={setPermission} />

          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={!recipientId || disabled}>
              Share file
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
