import 'server-only'

import { createClient } from '@supabase/supabase-js'

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serverSecretKey = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serverSecretKey) {
    throw new Error('Supabase server envs ausentes. Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SECRET_KEY.')
  }

  return createClient(url, serverSecretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}
