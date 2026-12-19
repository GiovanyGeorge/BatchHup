import { envConfig } from '@/config/env';
import { isHtmlResource, supportsBrowserInlinePreview } from '@/lib/resourceFiles';
import { validateResourceUploadFile } from '@/lib/validation';
import { getSupabaseClient } from '@/services/supabase/client';
import type {
  SignedResourceUrls,
  StorageAdapter,
  StorageFileUploadInput,
  StoredFileMetadata,
} from './StorageAdapter';

export const RESOURCES_BUCKET = 'batchhub-resources';

function buildUniqueObjectPath(
  subjectId: string,
  category: string,
  fileName: string,
): string {
  const cleanSubject = subjectId.replace(/[^a-zA-Z0-9_-]/g, '');
  const cleanCategory = category.replace(/[^a-zA-Z0-9_-]/g, '');
  const dotIdx = fileName.lastIndexOf('.');
  const rawBase = dotIdx > 0 ? fileName.slice(0, dotIdx) : fileName;
  const rawExt = dotIdx > 0 ? fileName.slice(dotIdx + 1) : '';
  const safeBase =
    rawBase
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'file';
  const safeExt = rawExt.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
  const uniqueSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 12)
      : Math.random().toString(36).slice(2, 10);

  const fileSegment = safeExt
    ? `${Date.now()}-${uniqueSuffix}-${safeBase}.${safeExt}`
    : `${Date.now()}-${uniqueSuffix}-${safeBase}`;

  return `${cleanSubject}/${cleanCategory}/${fileSegment}`;
}

function encodeObjectPath(path: string): string {
  return path
    .split('/')
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

function uploadWithProgress(params: {
  url: string;
  anonKey: string;
  accessToken: string;
  file: File;
  onProgress?: (percent: number) => void;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', params.url, true);
    xhr.setRequestHeader('Authorization', `Bearer ${params.accessToken}`);
    xhr.setRequestHeader('apikey', params.anonKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('Content-Type', params.file.type || 'application/octet-stream');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        params.onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        params.onProgress?.(100);
        resolve();
        return;
      }

      let message = `Upload failed with status ${xhr.status}.`;
      try {
        const parsed = JSON.parse(xhr.responseText) as { message?: string; error?: string };
        if (parsed.message || parsed.error) {
          message = parsed.message || parsed.error || message;
        }
      } catch {
        // Keep default status message
      }
      reject(new Error(message));
    };

    xhr.onerror = () => reject(new Error('Network error while uploading resource file.'));
    xhr.onabort = () => reject(new Error('File upload was cancelled.'));

    xhr.send(params.file);
  });
}

export class SupabaseStorageAdapter implements StorageAdapter {
  public readonly mode = 'supabase' as const;
  public readonly isConfigured = envConfig.isSupabaseConfigured;

  async uploadResourceFile(input: StorageFileUploadInput): Promise<StoredFileMetadata> {
    const supabase = getSupabaseClient();
    if (!supabase || !envConfig.isSupabaseConfigured) {
      throw new Error('Supabase Storage is not configured in this environment.');
    }

    const validationError = validateResourceUploadFile(
      input.file,
      envConfig.maxResourceSizeBytes,
    );
    if (validationError) {
      throw new Error(validationError);
    }

    let token = input.accessToken;
    if (!token) {
      const { data } = await supabase.auth.getSession();
      token = data.session?.access_token;
    }
    if (!token) {
      throw new Error('Active administrator session is required to upload files.');
    }

    const objectPath = buildUniqueObjectPath(
      input.subjectId,
      input.category,
      input.file.name,
    );

    const uploadUrl = `${envConfig.supabaseUrl.replace(/\/+$/, '')}/storage/v1/object/${RESOURCES_BUCKET}/${encodeObjectPath(objectPath)}`;

    input.onProgress?.(5);
    await uploadWithProgress({
      url: uploadUrl,
      anonKey: envConfig.supabaseAnonKey,
      accessToken: token,
      file: input.file,
      onProgress: input.onProgress,
    });

    return {
      storageBucket: RESOURCES_BUCKET,
      storagePath: objectPath,
      fileName: input.file.name,
      mimeType: input.file.type || 'application/octet-stream',
      fileSizeBytes: input.file.size,
      uploadedAt: new Date().toISOString(),
      storageMode: 'supabase',
    };
  }

  async replaceResourceFile(
    existingPath: string | null | undefined,
    input: StorageFileUploadInput,
  ): Promise<StoredFileMetadata> {
    const uploaded = await this.uploadResourceFile(input);
    if (existingPath && !existingPath.startsWith('dev_')) {
      await this.deleteResourceFile(existingPath).catch(() => {
        // Best-effort cleanup of replaced object
      });
    }
    return uploaded;
  }

  async deleteResourceFile(storagePath: string | null | undefined): Promise<void> {
    if (!storagePath || storagePath.startsWith('dev_')) return;

    const supabase = getSupabaseClient();
    if (!supabase) return;

    const { error } = await supabase.storage.from(RESOURCES_BUCKET).remove([storagePath]);
    if (error) {
      throw new Error(error.message);
    }
  }

  async getSignedAccessUrls(params: {
    storageBucket?: string | null;
    storagePath?: string | null;
    fileName?: string | null;
    mimeType?: string | null;
    expiresInSeconds?: number;
  }): Promise<SignedResourceUrls> {
    const path = params.storagePath?.trim() ?? '';
    const isHtml = isHtmlResource(params.mimeType, params.fileName);
    const supportsInlinePreview = supportsBrowserInlinePreview(
      params.mimeType,
      params.fileName,
    );
    const needsInlineSignedUrl = supportsInlinePreview || isHtml;

    if (!path || path.startsWith('dev_')) {
      return {
        previewUrl: null,
        downloadUrl: null,
        supportsInlinePreview,
        isMock: true,
        expiresAt: null,
        error: null,
      };
    }

    const supabase = getSupabaseClient();
    if (!supabase) {
      return {
        previewUrl: null,
        downloadUrl: null,
        supportsInlinePreview,
        isMock: false,
        expiresAt: null,
        error: 'Supabase is not configured.',
      };
    }

    const bucket = params.storageBucket?.trim() || RESOURCES_BUCKET;
    const ttl = params.expiresInSeconds ?? 3600;

    const [previewRes, downloadRes] = await Promise.all([
      needsInlineSignedUrl
        ? supabase.storage.from(bucket).createSignedUrl(path, ttl)
        : Promise.resolve({ data: null, error: null }),
      supabase.storage
        .from(bucket)
        .createSignedUrl(path, ttl, { download: params.fileName || true }),
    ]);

    const firstError = previewRes.error?.message || downloadRes.error?.message || null;
    if (firstError || !downloadRes.data?.signedUrl) {
      return {
        previewUrl: null,
        downloadUrl: null,
        supportsInlinePreview,
        isMock: false,
        expiresAt: null,
        error: firstError || 'File could not be accessed.',
      };
    }

    return {
      previewUrl: previewRes.data?.signedUrl ?? null,
      downloadUrl: downloadRes.data.signedUrl,
      supportsInlinePreview,
      isMock: false,
      expiresAt: Date.now() + ttl * 1000,
      error: null,
    };
  }
}
