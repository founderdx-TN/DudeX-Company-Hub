import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Retrieve credentials exclusively from environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY || 
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
)?.trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  supabaseUrl !== 'https://placeholder.supabase.co' &&
  !supabaseUrl.includes('placeholder')
);

if (!isSupabaseConfigured) {
  console.info('[DudeX Innovations] Running in standalone local mode (Supabase disconnected).');
}

// Singleton Supabase client instance
export const supabase: SupabaseClient = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: isSupabaseConfigured,
      autoRefreshToken: isSupabaseConfigured,
      detectSessionInUrl: isSupabaseConfigured,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  }
);

/**
 * Validates active connection to the Supabase instance.
 */
export async function testSupabaseConnection(): Promise<{ connected: boolean; error?: string }> {
  if (!isSupabaseConfigured) {
    return { connected: false, error: 'Environment variables VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are missing.' };
  }
  try {
    const { error } = await supabase.from('domains').select('id').limit(1);
    if (error && error.code === 'PGRST205') {
      // Table does not exist yet, but connection was established successfully
      return { connected: true };
    }
    if (error) {
      return { connected: false, error: error.message };
    }
    return { connected: true };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return { connected: false, error: message };
  }
}
