import { useCallback, useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Download, ExternalLink, FileQuestion, FileText, Globe } from 'lucide-react';
import { PdfStudyViewer } from '@/components/reader/PdfStudyViewer';
import { ReaderNotesSidebar } from '@/components/reader/ReaderNotesSidebar';
import { Badge } from '@/components/ui/Badge';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import { formatFileSize, formatReadableDate } from '@/lib/date';
import { saveLocalReadingProgress } from '@/lib/readingProgress';
import { extractFileFormatLabel, isHtmlResource } from '@/lib/resourceFiles';
import { useAuth } from '@/services/auth/AuthContext';
import { publicDataClient, studentStudyClient } from '@/services/data';
import { storageAdapter } from '@/services/storage';
import type {
  HighlightColor,
  HighlightRect,
  Resource,
  StudyBookmark,
  StudyHighlight,
  StudyNote,
  Subject,
} from '@/types/domain';

function detectViewerKind(
  resource: Resource,
): 'pdf' | 'image' | 'text' | 'html_external' | 'unsupported' {
  if (isHtmlResource(resource.mimeType, resource.fileName)) {
    return 'html_external';
  }
  const format = extractFileFormatLabel(resource.fileName, resource.mimeType);
  const mime = resource.mimeType?.toLowerCase() ?? '';
  if (mime.includes('pdf') || format === 'PDF') return 'pdf';
  if (mime.startsWith('image/') || ['PNG', 'JPG', 'JPEG', 'WEBP'].includes(format ?? '')) {
    return 'image';
  }
  if (mime.startsWith('text/') || ['TXT', 'CSV'].includes(format ?? '')) {
    return 'text';
  }
  return 'unsupported';
}

export function StudyReaderPage() {
  const { resourceId } = useParams<{ resourceId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, t } = useLanguage();
  const { isStudent, studentProfile } = useAuth();
  const { showToast } = useToast();

  const initialPageParam = Number.parseInt(searchParams.get('page') ?? '1', 10);
  const [currentPage, setCurrentPage] = useState(
    Number.isInteger(initialPageParam) && initialPageParam >= 1 ? initialPageParam : 1,
  );

  const [resource, setResource] = useState<Resource | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [signedUrls, setSignedUrls] = useState<{
    previewUrl: string | null;
    downloadUrl: string | null;
    expiresAt: number | null;
  }>({ previewUrl: null, downloadUrl: null, expiresAt: null });

  const [textPreview, setTextPreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [pageNotes, setPageNotes] = useState<StudyNote[]>([]);
  const [pageHighlights, setPageHighlights] = useState<StudyHighlight[]>([]);
  const [docBookmarks, setDocBookmarks] = useState<StudyBookmark[]>([]);
  const [annotationsLoading, setAnnotationsLoading] = useState(false);
  const [selectedHighlightId, setSelectedHighlightId] = useState<string | null>(null);

  const loadResourceAndSignedUrl = useCallback(async () => {
    if (!resourceId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const found = await publicDataClient.getPublishedResourceById(resourceId);
      if (!found) {
        setResource(null);
        setSubject(null);
        setIsLoading(false);
        return;
      }

      setResource(found.resource);
      setSubject(found.subject);

      if (found.resource.storagePath && !found.resource.storagePath.startsWith('dev_')) {
        const signed = await storageAdapter.getSignedAccessUrls({
          storageBucket: found.resource.storageBucket,
          storagePath: found.resource.storagePath,
          fileName: found.resource.fileName,
          mimeType: found.resource.mimeType,
          expiresInSeconds: 3600,
        });
        if (signed.error || !signed.downloadUrl) {
          setError(signed.error || t.subjectDetail.fileMissingOrExpired);
        } else {
          setSignedUrls({
            previewUrl: signed.previewUrl,
            downloadUrl: signed.downloadUrl,
            expiresAt: signed.expiresAt,
          });
        }
      } else {
        setSignedUrls({
          previewUrl: found.resource.driveViewUrl ?? null,
          downloadUrl: found.resource.driveDownloadUrl ?? null,
          expiresAt: null,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [resourceId, t.states.errorDescription, t.subjectDetail.fileMissingOrExpired]);

  useEffect(() => {
    void loadResourceAndSignedUrl();
  }, [loadResourceAndSignedUrl]);

  // Load text preview for plain text / csv resources
  useEffect(() => {
    if (!resource || !signedUrls.previewUrl) return;
    if (detectViewerKind(resource) !== 'text') return;

    fetch(signedUrls.previewUrl)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('Failed to load text'))))
      .then((txt) => setTextPreview(txt.slice(0, 100_000)))
      .catch(() => setTextPreview(null));
  }, [resource, signedUrls.previewUrl]);

  // Load annotations ONLY for the current resource & active page (efficient for large PDFs)
  const loadAnnotationsForPage = useCallback(async () => {
    if (!isStudent || !resource) {
      setPageNotes([]);
      setPageHighlights([]);
      return;
    }

    const isPdf = detectViewerKind(resource) === 'pdf';
    setAnnotationsLoading(true);
    try {
      const [notes, highlights, bookmarks] = await Promise.all([
        studentStudyClient.listNotes({
          resourceId: resource.id,
          pageNumber: isPdf ? currentPage : undefined,
        }),
        isPdf
          ? studentStudyClient.listHighlights({
              resourceId: resource.id,
              pageNumber: currentPage,
            })
          : Promise.resolve([] as StudyHighlight[]),
        isPdf
          ? studentStudyClient.listBookmarks({ resourceId: resource.id })
          : Promise.resolve([] as StudyBookmark[]),
      ]);
      setPageNotes(notes);
      setPageHighlights(highlights);
      setDocBookmarks(bookmarks);
    } catch {
      // Keep UI usable even if annotations fail to fetch
    } finally {
      setAnnotationsLoading(false);
    }
  }, [isStudent, resource, currentPage]);

  useEffect(() => {
    void loadAnnotationsForPage();
  }, [loadAnnotationsForPage]);

  // Persist reading progress privately (DB for signed-in students, local-only fallback for guests)
  useEffect(() => {
    if (!resource || !subject) return;

    const timer = window.setTimeout(() => {
      if (isStudent && studentProfile) {
        void studentStudyClient
          .recordStudyProgress(studentProfile.id, resource.id, currentPage)
          .catch(() => {});
      } else {
        saveLocalReadingProgress({
          resourceId: resource.id,
          subjectId: subject.id,
          titleAr: resource.titleAr,
          titleEn: resource.titleEn,
          subjectNameAr: subject.nameAr,
          subjectNameEn: subject.nameEn,
          lastPage: currentPage,
          lastOpenedAt: new Date().toISOString(),
        });
      }
    }, 350);

    return () => window.clearTimeout(timer);
  }, [isStudent, studentProfile, resource, subject, currentPage]);

  const handlePageChange = (nextPage: number) => {
    setCurrentPage(nextPage);
    setSelectedHighlightId(null);
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next, { replace: true });
  };

  const handleDownloadOriginal = async () => {
    if (!resource) return;
    try {
      let downloadUrl = signedUrls.downloadUrl;
      if (
        resource.storagePath &&
        !resource.storagePath.startsWith('dev_') &&
        (!downloadUrl || !signedUrls.expiresAt || Date.now() >= signedUrls.expiresAt - 30_000)
      ) {
        const fresh = await storageAdapter.getSignedAccessUrls({
          storageBucket: resource.storageBucket,
          storagePath: resource.storagePath,
          fileName: resource.fileName,
          mimeType: resource.mimeType,
          expiresInSeconds: 3600,
        });
        if (fresh.error || !fresh.downloadUrl) {
          throw new Error(fresh.error || t.subjectDetail.fileMissingOrExpired);
        }
        downloadUrl = fresh.downloadUrl;
        setSignedUrls({
          previewUrl: fresh.previewUrl,
          downloadUrl: fresh.downloadUrl,
          expiresAt: fresh.expiresAt,
        });
      }

      if (!downloadUrl) {
        showToast(t.subjectDetail.fileMissingOrExpired, 'error');
        return;
      }

      const anchor = document.createElement('a');
      anchor.href = downloadUrl;
      if (resource.fileName) {
        anchor.download = resource.fileName;
      }
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } catch {
      showToast(t.subjectDetail.fileMissingOrExpired, 'error');
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-16 w-full rounded-[var(--radius-xl)]" />
        <Skeleton className="h-[520px] w-full rounded-[var(--radius-xl)]" />
      </div>
    );
  }

  if (error && !resource) {
    return (
      <ErrorState
        title={t.states.errorTitle}
        description={error}
        onRetry={() => void loadResourceAndSignedUrl()}
      />
    );
  }

  if (!resource || !subject) {
    return (
      <EmptyState
        icon={<FileQuestion className="h-6 w-6" aria-hidden="true" />}
        title={t.reader.notFoundTitle}
        description={t.reader.notFoundDescription}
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
    );
  }

  const subjectName = language === 'ar' ? subject.nameAr : subject.nameEn;
  const resourceTitle = language === 'ar' ? resource.titleAr : resource.titleEn;
  const formatLabel = extractFileFormatLabel(resource.fileName, resource.mimeType);
  const sizeLabel = formatFileSize(resource.fileSizeBytes, language);
  const dateLabel = formatReadableDate(resource.uploadedAt, language);
  const viewerKind = detectViewerKind(resource);
  const isPdf = viewerKind === 'pdf';

  return (
    <div className="flex w-full flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: t.nav.home, to: '/' },
          { label: subjectName, to: `/subjects/${subject.id}?category=${resource.category}` },
          { label: resourceTitle },
        ]}
      />

      {/* Resource Header */}
      <header className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)] md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="bh-bidi-auto text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              {resourceTitle}
            </h1>
            {formatLabel && <Badge tone="primary">{formatLabel}</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
            <span>{subjectName}</span>
            <span>{t.categories[resource.category]}</span>
            {sizeLabel && <span>{sizeLabel}</span>}
            {dateLabel && (
              <span>
                {t.resource.uploadedOn}: {dateLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link to={`/subjects/${subject.id}?category=${resource.category}`}>
            <Button
              variant="secondary"
              size="sm"
              leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
            >
              {t.reader.backToSubject}
            </Button>
          </Link>
          <Button
            variant="primary"
            size="sm"
            onClick={() => void handleDownloadOriginal()}
            leadingIcon={<Download className="h-4 w-4" />}
          >
            {t.actions.download}
          </Button>
        </div>
      </header>

      {/* Main Reader + Personal Study Notes Sidebar */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_22rem] xl:items-start">
        <div className="min-w-0">
          {error ? (
            <ErrorState
              title={t.reader.loadErrorTitle}
              description={error}
              onRetry={() => void loadResourceAndSignedUrl()}
            />
          ) : viewerKind === 'pdf' && signedUrls.previewUrl ? (
            <PdfStudyViewer
              resourceId={resource.id}
              fileUrl={signedUrls.previewUrl}
              currentPage={currentPage}
              onPageChange={handlePageChange}
              highlights={pageHighlights}
              selectedHighlightId={selectedHighlightId}
              onSelectHighlight={setSelectedHighlightId}
              canAnnotate={isStudent}
              currentBookmark={
                docBookmarks.find((b) => b.pageNumber === currentPage) ?? null
              }
              onSaveBookmark={async (pageNumber, title) => {
                if (!studentProfile) return;
                try {
                  const saved = await studentStudyClient.upsertBookmark(studentProfile.id, {
                    resourceId: resource.id,
                    pageNumber,
                    title,
                  });
                  setDocBookmarks((prev) => {
                    const filtered = prev.filter((b) => b.pageNumber !== saved.pageNumber);
                    return [saved, ...filtered].sort((a, b) => a.pageNumber - b.pageNumber);
                  });
                  showToast(t.reader.bookmarkSaved, 'success');
                } catch (err) {
                  showToast(
                    err instanceof Error ? err.message : t.states.errorDescription,
                    'error',
                  );
                }
              }}
              onRemoveBookmark={async (bookmarkId) => {
                try {
                  await studentStudyClient.deleteBookmark(bookmarkId);
                  setDocBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
                  showToast(t.reader.bookmarkRemoved, 'success');
                } catch (err) {
                  showToast(
                    err instanceof Error ? err.message : t.states.errorDescription,
                    'error',
                  );
                }
              }}
              onCreateHighlight={async (payload: {
                pageNumber: number;
                selectedText: string;
                annotationNote?: string;
                color: HighlightColor;
                rects: HighlightRect[];
              }) => {
                if (!studentProfile) return;
                try {
                  const created = await studentStudyClient.createHighlight(studentProfile.id, {
                    resourceId: resource.id,
                    pageNumber: payload.pageNumber,
                    selectedText: payload.selectedText,
                    annotationNote: payload.annotationNote ?? null,
                    color: payload.color,
                    positionData: { rects: payload.rects },
                  });
                  setPageHighlights((prev) => [...prev, created]);
                  setSelectedHighlightId(created.id);
                  showToast(t.reader.savedHighlight, 'success');
                } catch (err) {
                  showToast(
                    err instanceof Error ? err.message : t.states.errorDescription,
                    'error',
                  );
                }
              }}
              onDownload={() => void handleDownloadOriginal()}
            />
          ) : viewerKind === 'html_external' ? (
            <EmptyState
              icon={<Globe className="h-7 w-7 text-[var(--accent-primary)]" aria-hidden="true" />}
              title={t.subjectDetail.htmlStandaloneBadge}
              description={t.subjectDetail.htmlStandaloneHint}
              action={
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <Button
                    variant="primary"
                    onClick={() => {
                      void (async () => {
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
                          showToast(t.subjectDetail.fileMissingOrExpired, 'error');
                        }
                      })();
                    }}
                    leadingIcon={<ExternalLink className="h-4 w-4" />}
                  >
                    {t.actions.open}
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={() => void handleDownloadOriginal()}
                    leadingIcon={<Download className="h-4 w-4" />}
                  >
                    {t.actions.download}
                  </Button>
                </div>
              }
            />
          ) : viewerKind === 'image' && signedUrls.previewUrl ? (
            <div className="flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-6">
              <img
                src={signedUrls.previewUrl}
                alt={resourceTitle}
                className="max-h-[75dvh] w-auto rounded-[var(--radius-md)] object-contain"
              />
            </div>
          ) : viewerKind === 'text' && textPreview !== null ? (
            <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]">
              <pre
                dir="auto"
                className="max-h-[72dvh] overflow-auto whitespace-pre-wrap text-xs sm:text-sm text-[var(--text-primary)] font-mono"
              >
                {textPreview}
              </pre>
            </div>
          ) : (
            <EmptyState
              icon={<FileText className="h-7 w-7" aria-hidden="true" />}
              title={t.reader.unsupportedTitle}
              description={t.reader.unsupportedDescription}
              action={
                <Button
                  variant="primary"
                  onClick={() => void handleDownloadOriginal()}
                  leadingIcon={<Download className="h-4 w-4" />}
                >
                  {t.actions.download}
                </Button>
              }
            />
          )}
        </div>

        <ReaderNotesSidebar
          isStudent={isStudent}
          isLoading={annotationsLoading}
          currentPage={currentPage}
          isPdf={isPdf}
          pageNotes={pageNotes}
          pageHighlights={pageHighlights}
          documentBookmarks={docBookmarks}
          onJumpToPage={handlePageChange}
          onDeleteBookmark={async (bookmarkId) => {
            try {
              await studentStudyClient.deleteBookmark(bookmarkId);
              setDocBookmarks((prev) => prev.filter((b) => b.id !== bookmarkId));
              showToast(t.reader.bookmarkRemoved, 'success');
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
            }
          }}
          selectedHighlightId={selectedHighlightId}
          onSelectHighlight={setSelectedHighlightId}
          onCreatePageNote={async (title, content) => {
            if (!studentProfile) return;
            try {
              const created = await studentStudyClient.createNote(studentProfile.id, {
                subjectId: resource.subjectId,
                resourceId: resource.id,
                pageNumber: isPdf ? currentPage : 1,
                title,
                content,
                noteType: 'page_note',
              });
              setPageNotes((prev) => [created, ...prev]);
              showToast(t.reader.savedNote, 'success');
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
            }
          }}
          onUpdatePageNote={async (id, title, content) => {
            try {
              const updated = await studentStudyClient.updateNote(id, {
                subjectId: resource.subjectId,
                resourceId: resource.id,
                pageNumber: isPdf ? currentPage : 1,
                title,
                content,
                noteType: 'page_note',
              });
              setPageNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
              showToast(t.reader.savedNote, 'success');
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
            }
          }}
          onDeletePageNote={async (id) => {
            try {
              await studentStudyClient.deleteNote(id);
              setPageNotes((prev) => prev.filter((n) => n.id !== id));
              showToast(t.reader.deletedNote, 'success');
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
            }
          }}
          onUpdateHighlight={async (id, patch) => {
            try {
              const updated = await studentStudyClient.updateHighlight(id, patch);
              setPageHighlights((prev) => prev.map((h) => (h.id === id ? updated : h)));
              showToast(t.reader.updatedHighlight, 'success');
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
            }
          }}
          onDeleteHighlight={async (id) => {
            try {
              await studentStudyClient.deleteHighlight(id);
              setPageHighlights((prev) => prev.filter((h) => h.id !== id));
              if (selectedHighlightId === id) setSelectedHighlightId(null);
              showToast(t.reader.deletedHighlight, 'success');
            } catch (err) {
              showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
            }
          }}
        />
      </div>
    </div>
  );
}
