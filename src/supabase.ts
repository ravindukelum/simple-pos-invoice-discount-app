import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string
const supabaseServiceRoleKey = import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY as string

console.log('Supabase URL defined:', !!supabaseUrl);
console.log('Supabase Anon Key defined:', !!supabaseAnonKey);
console.log('Supabase Service Role Key defined:', !!supabaseServiceRoleKey);

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file.')
}

// Reuse clients across HMR reloads to avoid multiple GoTrueClient instances
const globalForSupabase = (globalThis as unknown) as {
  supabase?: SupabaseClient
  supabaseAdmin?: SupabaseClient | null
}

// Regular client for normal operations (singleton) with explicit storageKey to avoid collisions
if (globalForSupabase.supabase) {
  console.debug('[supabase] Reusing main client from global cache')
}
export const supabase: SupabaseClient =
  globalForSupabase.supabase ?? (() => {
    console.debug('[supabase] Creating main client (anon)')
    return createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        // Use an app-specific key so any other Supabase client on the page won't collide
        storageKey: 'sb-simple-pos-main',
      },
    })
  })()

globalForSupabase.supabase = supabase

// Helper to know if admin client can be created (without actually creating it)
export const hasSupabaseAdmin = (): boolean => Boolean(supabaseServiceRoleKey)

// Lazily create and return the admin client (singleton)
export const getSupabaseAdmin = (): SupabaseClient | null => {
  if (!supabaseServiceRoleKey) return null
  if (globalForSupabase.supabaseAdmin) {
    console.debug('[supabase] Reusing admin client from global cache')
    return globalForSupabase.supabaseAdmin
  }
  console.debug('[supabase] Creating admin client (service role)')
  const client = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      // Use a distinct storage key to avoid multiple GoTrueClient warning under the same key
      storageKey: 'sb-service-role-admin',
    },
  })
  globalForSupabase.supabaseAdmin = client
  return client
}