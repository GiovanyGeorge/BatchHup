import type { Resource } from '../types/domain.ts';

export interface ResolvedLegacyLinks {
  previewUrl: string | null;
  downloadUrl: string | null;
  isDevPlaceholder: boolean;
  isSupabaseStored: boolean;
  fileFormatLabel: string | null;
}

export function isHtmlResource(
  mimeType?: string | null,
  fileName?: string | null,
): boolean {
  const lowerMime = mimeType?.toLowerCase() ?? '';
  if (lowerMime === 'text/html' || lowerMime.startsWith('text/html;')) {
    return true;
  }
  if (fileName && fileName.includes('.')) {
    const ext = fileName.split('.').pop()?.trim().toLowerCase() ?? '';
    if (ext === 'html' || ext === 'htm') {
      return true;
    }
  }
  return false;
}

export function extractFileFormatLabel(
  fileName?: string | null,
  mimeType?: string | null,
): string | null {
  if (isHtmlResource(mimeType, fileName)) {
    return 'HTML';
  }

  if (fileName && fileName.includes('.')) {
    const ext = fileName.split('.').pop()?.trim();
    if (ext && ext.length <= 6) {
      return ext.toUpperCase();
    }
  }

  if (!mimeType) return null;
  const lower = mimeType.toLowerCase();
  if (lower.includes('pdf')) return 'PDF';
  if (lower.includes('presentation') || lower.includes('powerpoint')) return 'PPTX';
  if (lower.includes('wordprocessingml') || lower.includes('msword')) return 'DOCX';
  if (lower.includes('spreadsheet') || lower.includes('excel')) return 'XLSX';
  if (lower.includes('zip') || lower.includes('compressed')) return 'ZIP';
  if (lower.startsWith('image/')) return lower.replace('image/', '').toUpperCase();
  if (lower.startsWith('text/')) return 'TXT';
  return null;
}

export function supportsBrowserInlinePreview(
  mimeType?: string | null,
  fileName?: string | null,
): boolean {
  // Never render uploaded HTML inside the BatchHub Study Reader / app origin.
  // HTML files are opened as standalone signed URLs in a separate browser tab.
  if (isHtmlResource(mimeType, fileName)) {
    return false;
  }

  const format = extractFileFormatLabel(fileName, mimeType);
  if (mimeType) {
    const lower = mimeType.toLowerCase();
    if (
      lower.includes('pdf') ||
      lower.startsWith('image/') ||
      lower.startsWith('text/')
    ) {
      return true;
    }
  }
  if (format) {
    return ['PDF', 'PNG', 'JPG', 'JPEG', 'WEBP', 'TXT', 'CSV'].includes(format);
  }
  return false;
}

export function resolveResourceFileInfo(
  resource: Pick<
    Resource,
    'storagePath' | 'driveFileId' | 'driveViewUrl' | 'driveDownloadUrl' | 'fileName' | 'mimeType'
  >,
): ResolvedLegacyLinks {
  const fileFormatLabel = extractFileFormatLabel(resource.fileName, resource.mimeType);
  const storagePath = resource.storagePath?.trim() ?? '';
  const legacyId = resource.driveFileId?.trim() ?? '';

  if (storagePath.startsWith('dev_') || (!storagePath && legacyId.startsWith('dev_'))) {
    return {
      previewUrl: null,
      downloadUrl: null,
      isDevPlaceholder: true,
      isSupabaseStored: false,
      fileFormatLabel,
    };
  }

  if (storagePath) {
    return {
      previewUrl: null,
      downloadUrl: null,
      isDevPlaceholder: false,
      isSupabaseStored: true,
      fileFormatLabel,
    };
  }

  // Safe fallback for any pre-existing legacy URLs if present
  const validView =
    resource.driveViewUrl && /^https?:\/\//i.test(resource.driveViewUrl)
      ? resource.driveViewUrl
      : null;
  const validDownload =
    resource.driveDownloadUrl && /^https?:\/\//i.test(resource.driveDownloadUrl)
      ? resource.driveDownloadUrl
      : null;

  return {
    previewUrl: validView,
    downloadUrl: validDownload,
    isDevPlaceholder: !validView && !validDownload,
    isSupabaseStored: false,
    fileFormatLabel,
  };
}
