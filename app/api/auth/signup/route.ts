import { NextResponse } from 'next/server'
import { recordAuditEvent } from '@/lib/audit'
import { createSupabaseServerClient } from '@/lib/supabase/server'

const MIN_PASSWORD = 12

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null)
    const name = typeof body?.name === 'string' ? body.name.trim() : ''
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body?.password === 'string' ? body.password : ''

    if (name.length < 2) {
      return NextResponse.json({ error: 'Enter your full name.' }, { status: 400 })
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Enter a valid work email address.' }, { status: 400 })
    }
    if (password.length < MIN_PASSWORD) {
      return NextResponse.json(
        { error: `Password must be at least ${MIN_PASSWORD} characters.` },
        { status: 400 },
      )
    }

    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name },
      },
    })

    if (error || !data.user) {
      await recordAuditEvent({
        actorId: null,
        actorEmail: email,
        action: 'signup',
        result: 'denied',
        metadata: { reason: error?.message ?? 'signup_failed' },
      })

      return NextResponse.json({ error: error?.message ?? 'Unable to create account.' }, { status: 400 })
    }

    if (data.session) {
      await recordAuditEvent({
        actorId: data.user.id,
        actorEmail: data.user.email ?? email,
        action: 'signup',
        result: 'allowed',
      })
    }

    return NextResponse.json({
      ok: true,
      requiresEmailConfirmation: !data.session,
    })
  } catch (err) {
    console.error('Signup error:', err)
    return NextResponse.json({ error: 'Unable to create account right now.' }, { status: 500 })
  }
}
