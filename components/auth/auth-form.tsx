'use client'

import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type Mode = 'login' | 'signup'

const MIN_PASSWORD = 12

function validate(mode: Mode, data: FormData) {
  const email = String(data.get('email') ?? '').trim()
  const password = String(data.get('password') ?? '')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid work email address.'
  if (mode === 'signup') {
    if (String(data.get('name') ?? '').trim().length < 2) return 'Enter your full name.'
    if (password.length < MIN_PASSWORD) return `Password must be at least ${MIN_PASSWORD} characters.`
  } else if (password.length === 0) {
    return 'Enter your password.'
  }
  return null
}

function Field({ id, label, ...props }: { id: string; label: string } & React.ComponentProps<typeof Input>) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} className="h-10" required {...props} />
    </div>
  )
}

function AuthPanel({ mode }: { mode: Mode }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const message = validate(mode, formData)
    setError(message)
    setNotice(null)
    if (message) return

    setPending(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup'
      const payload =
        mode === 'signup'
          ? {
              name: String(formData.get('name') ?? '').trim(),
              email: String(formData.get('email') ?? '').trim(),
              password: String(formData.get('password') ?? ''),
            }
          : {
              email: String(formData.get('email') ?? '').trim(),
              password: String(formData.get('password') ?? ''),
            }

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(data?.error ?? 'Authentication failed.')
        return
      }

      if (data?.requiresEmailConfirmation) {
        setNotice('Account created. Check your inbox to confirm your email address, then sign in.')
        return
      }

      router.push('/documents')
      router.refresh()
    } catch {
      setError('Network error while contacting authentication service.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {mode === 'signup' && <Field id="name" label="Full name" autoComplete="name" placeholder="Priya Raman" />}
      <Field id="email" label="Work email" type="email" autoComplete="email" placeholder="you@company.com" />
      <Field
        id="password"
        label="Password"
        type="password"
        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
        aria-describedby={mode === 'signup' ? `${mode}-password-hint` : undefined}
      />
      {mode === 'signup' && (
        <p id={`${mode}-password-hint`} className="-mt-2 text-xs text-muted-foreground">
          At least {MIN_PASSWORD} characters. Use a passphrase you don&apos;t reuse elsewhere.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
          {notice}
        </p>
      )}
      <Button type="submit" size="lg" className="h-10" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {mode === 'login' ? 'Sign in' : 'Create account'}
      </Button>
    </form>
  )
}

export function AuthForm() {
  return (
    <Tabs defaultValue="login" className="flex flex-col gap-6">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="login">Sign in</TabsTrigger>
        <TabsTrigger value="signup">Create account</TabsTrigger>
      </TabsList>
      <TabsContent value="login">
        <AuthPanel mode="login" />
      </TabsContent>
      <TabsContent value="signup">
        <AuthPanel mode="signup" />
      </TabsContent>
    </Tabs>
  )
}
