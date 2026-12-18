export type StorageMode = 'dev' | 'supabase';

interface PublicRuntimeConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  storageMode: StorageMode;
  isSupabaseConfigured: boolean;
  maxResourceSizeBytes: number;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const rawStorageMode = (import.meta.env.VITE_STORAGE_MODE as string | undefined)?.trim();
const rawMaxSizeMb = Number((import.meta.env.VITE_MAX_RESOURCE_SIZE_MB as string | undefined)?.trim() || '50');

const hasValidSupabaseUrl =
  supabaseUrl.length > 0 && !supabaseUrl.includes('your-project-id.supabase.co');
const hasValidAnonKey =
  supabaseAnonKey.length > 0 && !supabaseAnonKey.includes('your-supabase-anon-key');
const isSupabaseConfigured = hasValidSupabaseUrl && hasValidAnonKey;

const storageMode: StorageMode =
  rawStorageMode === 'dev' || !isSupabaseConfigured ? 'dev' : 'supabase';

const safeMaxMb = Number.isFinite(rawMaxSizeMb) && rawMaxSizeMb > 0 ? rawMaxSizeMb : 50;

export const envConfig: PublicRuntimeConfig = {
  supabaseUrl,
  supabaseAnonKey,
  storageMode,
  isSupabaseConfigured,
  maxResourceSizeBytes: Math.round(safeMaxMb * 1024 * 1024),
};
