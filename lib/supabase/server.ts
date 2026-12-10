import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { User as Profile } from '@/lib/types'
import { getSupabasePublicConfig } from './config'

export async function createSupabaseServerClient() {
  const cookieStore = await cookies()
  const { url, anonKey } = getSupabasePublicConfig()

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
        } catch {
          // Server Components cannot mutate cookies; proxy.ts handles token refresh.
        }
      },
    },
  })
}

export type AuthenticatedContext = {
  userId: string
  email: string
  profile: Profile
}

/**
 * Verifies the user's JWT with Supabase Auth (never trusts unverified cookies)
 * and loads the matching row from public.profiles.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedContext | null> {
  const supabase = await createSupabaseServerClient()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('id, name, email, department')
    .eq('id', user.id)
    .maybeSingle()

  const resolvedProfile: Profile = profile ?? {
    id: user.id,
    name:
      (typeof user.user_metadata?.name === 'string' && user.user_metadata.name.trim()) ||
      (user.email?.split('@')[0] ?? 'User'),
    email: user.email ?? '',
    department:
      (typeof user.user_metadata?.department === 'string' && user.user_metadata.department.trim()) || 'General',
  }

  return {
    userId: user.id,
    email: user.email ?? resolvedProfile.email,
    profile: resolvedProfile,
  }
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const auth = await getAuthenticatedUser()
  if (!auth) redirect('/login')
  return auth
}
