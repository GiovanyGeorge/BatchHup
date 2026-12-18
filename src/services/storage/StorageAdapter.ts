import type { ResourceCategory } from '@/types/domain';

export interface StorageFileUploadInput {
  file: File;
  subjectId: string;
  category: ResourceCategory;
  accessToken?: string;
  onProgress?: (percent: number) => void;
}

export interface StoredFileMetadata {
  storageBucket: string;
  storagePath: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  uploadedAt: string;
  storageMode: 'dev' | 'supabase';
}

export interface SignedResourceUrls {
  previewUrl: string | null;
  downloadUrl: string | null;
  supportsInlinePreview: boolean;
  isMock: boolean;
  expiresAt: number | null;
  error: string | null;
}

export interface StorageAdapter {
  readonly mode: 'dev' | 'supabase';
  readonly isConfigured: boolean;
  uploadResourceFile(input: StorageFileUploadInput): Promise<StoredFileMetadata>;
  replaceResourceFile(
    existingPath: string | null | undefined,
    input: StorageFileUploadInput,
  ): Promise<StoredFileMetadata>;
  deleteResourceFile(storagePath: string | null | undefined): Promise<void>;
  getSignedAccessUrls(params: {
    storageBucket?: string | null;
    storagePath?: string | null;
    fileName?: string | null;
    mimeType?: string | null;
    expiresInSeconds?: number;
  }): Promise<SignedResourceUrls>;
}
