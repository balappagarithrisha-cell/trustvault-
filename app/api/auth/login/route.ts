import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length === 0) {
      return NextResponse.json({ error: 'Enter a valid email and password.' }, { status: 400 })
    }

    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })

    if (error || !data.user) {
      await recordAuditEvent({
        actorId: null,
        actorEmail: email,
        action: 'login',
        result: 'denied',
        metadata: { reason: error?.message ?? 'invalid_credentials' },
      })

      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 })
    }

    await recordAuditEvent({
      actorId: data.user.id,
      actorEmail: data.user.email ?? email,
      action: 'login',
      result: 'allowed',
      metadata: { flow: 'password' },
    })

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Login error:', err)
    return NextResponse.json({ error: 'Unable to sign in right now.' }, { status: 500 })
  }
}
