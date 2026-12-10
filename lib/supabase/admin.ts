import { createClient } from '@supabase/supabase-js'
import { getSupabasePublicConfig, getSupabaseServiceRoleKey } from './config'

/**
 * Server-only Supabase admin client using the service role key.
 * Never import this module from a Client Component.
 */
export function createSupabaseAdminClient() {
  const { url } = getSupabasePublicConfig()
  const serviceRoleKey = getSupabaseServiceRoleKey()

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
