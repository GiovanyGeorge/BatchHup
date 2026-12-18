import { envConfig } from '@/config/env';
import { validateResourceUploadFile } from '@/lib/validation';
import type {
  SignedResourceUrls,
  StorageAdapter,
  StorageFileUploadInput,
  StoredFileMetadata,
} from './StorageAdapter';

/**
 * Development-safe storage adapter used when `VITE_STORAGE_MODE=dev` or when
 * Supabase is not configured. Simulates upload progress locally without claiming
 * remote persistence.
 */
export class DevStorageAdapter implements StorageAdapter {
  public readonly mode = 'dev' as const;
  public readonly isConfigured = false;

  async uploadResourceFile(input: StorageFileUploadInput): Promise<StoredFileMetadata> {
    const validationError = validateResourceUploadFile(
      input.file,
      envConfig.maxResourceSizeBytes,
    );
    if (validationError) {
      throw new Error(validationError);
    }

    input.onProgress?.(40);
    const safeName = input.file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `dev_${input.subjectId}/${input.category}/${Date.now()}_${safeName}`;
    input.onProgress?.(100);

    return {
      storageBucket: 'batchhub-resources',
      storagePath,
      fileName: input.file.name,
      mimeType: input.file.type || 'application/octet-stream',
      fileSizeBytes: input.file.size,
      uploadedAt: new Date().toISOString(),
      storageMode: 'dev',
    };
  }

  async replaceResourceFile(
    _existingPath: string | null | undefined,
    input: StorageFileUploadInput,
  ): Promise<StoredFileMetadata> {
    return this.uploadResourceFile(input);
  }

  async deleteResourceFile(_storagePath: string | null | undefined): Promise<void> {
    // No-op in development adapter
  }

  async getSignedAccessUrls(params: {
    mimeType?: string | null;
  }): Promise<SignedResourceUrls> {
    const mime = params.mimeType?.toLowerCase() ?? '';
    const supportsInlinePreview = Boolean(
      mime.includes('pdf') || mime.startsWith('image/') || mime.startsWith('text/'),
    );

    return {
      previewUrl: null,
      downloadUrl: null,
      supportsInlinePreview,
      isMock: true,
      expiresAt: null,
      error: null,
    };
  }
}
