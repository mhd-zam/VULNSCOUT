import { createClient } from '@supabase/supabase-js'
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''

// Client for use in server components or API routes
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Client for use in client components (handles cookies automatically)
export const createSupabaseClient = () => createClientComponentClient()

export type { User, Session } from '@supabase/supabase-js'
