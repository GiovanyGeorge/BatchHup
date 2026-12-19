import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Globe, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import { isHtmlResource } from '@/lib/resourceFiles';
import { publicDataClient } from '@/services/data';
import { storageAdapter } from '@/services/storage';
import type { Resource, Subject } from '@/types/domain';

export function HtmlViewerPage() {
  const { resourceId } = useParams<{ resourceId: string }>();
  const { language, t } = useLanguage();

  const [resource, setResource] = useState<Resource | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHtml = useCallback(async () => {
    if (!resourceId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setHtmlContent(null);

    try {
      const found = await publicDataClient.getPublishedResourceById(resourceId);
      if (!found || !isHtmlResource(found.resource.mimeType, found.resource.fileName)) {
        setResource(null);
        setSubject(null);
        setIsLoading(false);
        return;
      }

      setResource(found.resource);
      setSubject(found.subject);

      const signed = await storageAdapter.getSignedAccessUrls({
        storageBucket: found.resource.storageBucket,
        storagePath: found.resource.storagePath,
        fileName: found.resource.fileName,
        mimeType: found.resource.mimeType,
        expiresInSeconds: 3600,
      });

      const fetchUrl = signed.previewUrl || signed.downloadUrl;
      if (signed.error || !fetchUrl) {
        throw new Error(signed.error || t.subjectDetail.fileMissingOrExpired);
      }

      setDownloadUrl(signed.downloadUrl);

      // Fetch HTML bytes without sending any BatchHub credentials or cookies.
      const response = await fetch(fetchUrl, { credentials: 'omit' });
      if (!response.ok) {
        throw new Error(t.subjectDetail.fileMissingOrExpired);
      }

      const text = await response.text();
      setHtmlContent(text);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.subjectDetail.fileMissingOrExpired);
    } finally {
      setIsLoading(false);
    }
  }, [resourceId, t.subjectDetail.fileMissingOrExpired]);

  useEffect(() => {
    void loadHtml();
  }, [loadHtml]);

  useEffect(() => {
    if (!resource) return;
    const title = language === 'ar' ? resource.titleAr : resource.titleEn;
    document.title = `${title} | BatchHub`;
  }, [resource, language]);

  if (isLoading) {
    return (
      <div className="flex h-dvh w-full flex-col gap-3 bg-[var(--bg-canvas)] p-4">
        <Skeleton className="h-11 w-full rounded-[var(--radius-md)]" />
        <Skeleton className="flex-1 w-full rounded-[var(--radius-lg)]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6">
        <ErrorState
          title={t.subjectDetail.fileMissingOrExpired}
          description={error}
          onRetry={() => void loadHtml()}
        />
      </div>
    );
  }

  if (!resource || htmlContent === null) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg-canvas)] p-6">
        <EmptyState
          icon={<Globe className="h-7 w-7" aria-hidden="true" />}
          title={t.subjectDetail.fileMissingOrExpired}
          description={t.subjectDetail.notFoundDescription}
          action={
            <Link to="/">
              <Button
                variant="secondary"
                leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
              >
                {t.nav.home}
              </Button>
            </Link>
          }
        />
      </div>
    );
  }

  const resourceTitle = language === 'ar' ? resource.titleAr : resource.titleEn;
  const subjectName = subject
    ? language === 'ar'
      ? subject.nameAr
      : subject.nameEn
    : null;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#0a0d16]">
      {/* Minimal isolated viewer header */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-white/10 bg-[#192857] px-3 sm:px-4 text-white">
        <div className="flex items-center gap-2.5 min-w-0">
          {subject ? (
            <Link
              to={`/subjects/${subject.id}?category=${resource.category}`}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-white/20 bg-white/10 text-white hover:bg-white/20"
              aria-label={t.actions.back}
            >
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
          ) : null}
          <Globe className="h-4 w-4 shrink-0 text-[#a9c3ff]" aria-hidden="true" />
          <div className="flex flex-col min-w-0">
            <span className="bh-bidi-auto truncate text-sm font-semibold leading-tight">
              {resourceTitle}
            </span>
            {subjectName && (
              <span className="truncate text-[11px] text-[#c7d8ff] leading-tight">
                {subjectName}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void loadHtml()}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border border-white/20 bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20 cursor-pointer"
            title={t.actions.retry}
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {downloadUrl && (
            <a
              href={downloadUrl}
              download={resource.fileName ?? undefined}
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border border-white/20 bg-white/10 px-2.5 text-xs font-medium text-white hover:bg-white/20"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{t.actions.download}</span>
            </a>
          )}
        </div>
      </header>

      {/* Isolated opaque-origin iframe: no `allow-same-origin` so uploaded JS
          cannot access BatchHub cookies, auth tokens, localStorage, or DOM */}
      <iframe
        title={resourceTitle}
        srcDoc={htmlContent}
        sandbox="allow-scripts allow-forms allow-modals allow-popups"
        referrerPolicy="no-referrer"
        className="w-full flex-1 border-0 bg-white"
      />
    </div>
  );
}
