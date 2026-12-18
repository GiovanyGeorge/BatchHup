import { envConfig } from '@/config/env';
import { DevStorageAdapter } from './DevStorageAdapter';
import type { StorageAdapter } from './StorageAdapter';
import { SupabaseStorageAdapter } from './SupabaseStorageAdapter';

export const storageAdapter: StorageAdapter =
  envConfig.storageMode === 'supabase'
    ? new SupabaseStorageAdapter()
    : new DevStorageAdapter();

export type {
  SignedResourceUrls,
  StorageAdapter,
  StorageFileUploadInput,
  StoredFileMetadata,
} from './StorageAdapter';
