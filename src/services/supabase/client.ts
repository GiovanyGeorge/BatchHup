import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { envConfig } from '@/config/env';
import type { Database } from './database.types';

let clientInstance: SupabaseClient<Database> | null = null;

/**
 * Returns the browser Supabase client (anon/publishable key only).
 * Returns null if Supabase env vars are not configured so the app runs
 * safely in local development mode without crashing.
 */
export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (!envConfig.isSupabaseConfigured) {
    return null;
  }

  if (!clientInstance) {
    clientInstance = createClient<Database>(
      envConfig.supabaseUrl,
      envConfig.supabaseAnonKey,
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      },
    );
  }

  return clientInstance;
}
