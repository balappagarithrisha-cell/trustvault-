import type { Metadata } from 'next'
import { ShieldX } from 'lucide-react'
import { StatusScreen } from '@/components/shared/status-screen'

export const metadata: Metadata = { title: 'Access denied' }

export default function AccessDeniedPage() {
  return (
    <StatusScreen
      icon={ShieldX}
      code="403 · Access denied"
      title="You don't have access to this document"
      description="This file is private to its owner or hasn't been shared with your account. If you believe you should have access, ask the owner to share it with you."
    />
  )
}
