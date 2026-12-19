import { useState } from 'react';
import { ResourceRow } from '@/components/ui/ResourceRow';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import { isHtmlResource, resolveResourceFileInfo } from '@/lib/resourceFiles';
import { storageAdapter } from '@/services/storage';
import type { Resource } from '@/types/domain';

interface StudentResourceRowProps {
  resource: Resource;
  descriptionOverride?: string | null;
}

export function StudentResourceRow({
  resource,
  descriptionOverride,
}: StudentResourceRowProps) {
  const { language, t } = useLanguage();
  const { showToast } = useToast();

  const [busyDownload, setBusyDownload] = useState(false);
  const [busyOpenExternal, setBusyOpenExternal] = useState(false);
  const [cachedDownloadUrl, setCachedDownloadUrl] = useState<{
    downloadUrl: string;
    expiresAt: number;
  } | null>(null);
  const [unavailableMsg, setUnavailableMsg] = useState<string | null>(null);

  const title = language === 'ar' ? resource.titleAr : resource.titleEn;
  const description =
    descriptionOverride !== undefined
      ? descriptionOverride
      : language === 'ar'
        ? resource.descriptionAr || resource.descriptionEn
        : resource.descriptionEn || resource.descriptionAr;

  const fileInfo = resolveResourceFileInfo(resource);
  const isHtml = isHtmlResource(resource.mimeType, resource.fileName);
  const readerPath = `/resources/${resource.id}`;

  /**
   * Generates a fresh signed URL on the isolated Supabase Storage origin
   * and opens the standalone HTML webpage in a new tab (noopener, noreferrer).
   */
  const handleOpenHtmlStandalone = async () => {
    if (busyOpenExternal) return;
    setBusyOpenExternal(true);
    setUnavailableMsg(null);

    try {
      const signed = await storageAdapter.getSignedAccessUrls({
        storageBucket: resource.storageBucket,
        storagePath: resource.storagePath,
        fileName: resource.fileName,
        mimeType: resource.mimeType,
        expiresInSeconds: 3600,
      });

      if (signed.error || !signed.previewUrl) {
        throw new Error(signed.error || t.subjectDetail.fileMissingOrExpired);
      }

      window.open(signed.previewUrl, '_blank', 'noopener,noreferrer');
    } catch {
      setUnavailableMsg(t.subjectDetail.fileMissingOrExpired);
      showToast(t.subjectDetail.fileMissingOrExpired, 'error');
    } finally {
      setBusyOpenExternal(false);
    }
  };

  const handleSupabaseDownload = async () => {
    if (busyDownload) return;
    setBusyDownload(true);
    setUnavailableMsg(null);

    try {
      let targetUrl =
        cachedDownloadUrl && Date.now() < cachedDownloadUrl.expiresAt - 30_000
          ? cachedDownloadUrl.downloadUrl
          : null;

      if (!targetUrl) {
        const signed = await storageAdapter.getSignedAccessUrls({
          storageBucket: resource.storageBucket,
          storagePath: resource.storagePath,
          fileName: resource.fileName,
          mimeType: resource.mimeType,
          expiresInSeconds: 3600,
        });

        if (signed.error || !signed.downloadUrl) {
          throw new Error(signed.error || t.subjectDetail.fileMissingOrExpired);
        }

        targetUrl = signed.downloadUrl;
        setCachedDownloadUrl({
          downloadUrl: targetUrl,
          expiresAt: signed.expiresAt ?? Date.now() + 3600_000,
        });
      }

      // Direct navigation/anchor download avoids buffering large files in browser memory
      const anchor = document.createElement('a');
      anchor.href = targetUrl;
      if (resource.fileName) {
        anchor.download = resource.fileName;
      }
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      setCachedDownloadUrl(null);
      setUnavailableMsg(t.subjectDetail.fileMissingOrExpired);
      showToast(t.subjectDetail.fileMissingOrExpired, 'error');
    } finally {
      setBusyDownload(false);
    }
  };

  if (fileInfo.isDevPlaceholder) {
    return (
      <ResourceRow
        title={title}
        description={description}
        fileFormat={fileInfo.fileFormatLabel}
        fileSizeBytes={resource.fileSizeBytes}
        uploadedAt={resource.uploadedAt}
        isStandaloneUrl={isHtml}
        unavailableReason={t.subjectDetail.devLinkNotice}
      />
    );
  }

  if (fileInfo.isSupabaseStored) {
    if (isHtml) {
      return (
        <ResourceRow
          title={title}
          description={description}
          fileFormat={fileInfo.fileFormatLabel}
          fileSizeBytes={resource.fileSizeBytes}
          uploadedAt={resource.uploadedAt}
          isStandaloneUrl
          onOpenExternal={() => void handleOpenHtmlStandalone()}
          isOpeningExternal={busyOpenExternal}
          onDownload={!unavailableMsg ? () => void handleSupabaseDownload() : undefined}
          unavailableReason={unavailableMsg}
        />
      );
    }

    return (
      <ResourceRow
        title={title}
        description={description}
        fileFormat={fileInfo.fileFormatLabel}
        fileSizeBytes={resource.fileSizeBytes}
        uploadedAt={resource.uploadedAt}
        readerTo={unavailableMsg ? null : readerPath}
        unavailableReason={unavailableMsg}
        onDownload={!unavailableMsg ? () => void handleSupabaseDownload() : undefined}
      />
    );
  }

  return (
    <ResourceRow
      title={title}
      description={description}
      fileFormat={fileInfo.fileFormatLabel}
      fileSizeBytes={resource.fileSizeBytes}
      uploadedAt={resource.uploadedAt}
      isStandaloneUrl={isHtml}
      readerTo={isHtml ? null : readerPath}
      previewUrl={fileInfo.previewUrl}
      downloadUrl={fileInfo.downloadUrl}
    />
  );
}
