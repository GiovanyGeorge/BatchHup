import { Link } from 'react-router-dom';
import { BookOpenCheck, Download, ExternalLink, Eye, FileText, Globe, Lock } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatFileSize, formatReadableDate } from '@/lib/date';
import { Badge } from './Badge';
import { Button } from './Button';

export interface ResourceRowProps {
  title: string;
  description?: string | null;
  fileFormat?: string | null;
  fileSizeBytes?: number | null;
  uploadedAt?: string | null;
  readerTo?: string | null;
  previewUrl?: string | null;
  downloadUrl?: string | null;
  onPreview?: () => void;
  onDownload?: () => void;
  isStandaloneUrl?: boolean;
  onOpenExternal?: () => void;
  isOpeningExternal?: boolean;
  unavailableReason?: string | null;
  className?: string;
}

export function ResourceRow({
  title,
  description,
  fileFormat,
  fileSizeBytes,
  uploadedAt,
  readerTo,
  previewUrl,
  downloadUrl,
  onPreview,
  onDownload,
  isStandaloneUrl = false,
  onOpenExternal,
  isOpeningExternal = false,
  unavailableReason,
  className,
}: ResourceRowProps) {
  const { language, t } = useLanguage();

  const formattedSize = formatFileSize(fileSizeBytes, language);
  const formattedDate = formatReadableDate(uploadedAt, language);
  const canOpenReader = Boolean(readerTo);
  const canOpenExternal = Boolean(onOpenExternal);
  const canPreview = Boolean(previewUrl || onPreview);
  const canDownload = Boolean(downloadUrl || onDownload);

  return (
    <article
      className={cn(
        'flex flex-col gap-3 rounded-[var(--radius-lg)] border bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:justify-between',
        isStandaloneUrl
          ? 'border-[var(--accent-primary-border)] hover:border-[var(--accent-primary)] transition-colors'
          : 'border-[var(--border-subtle)]',
        className,
      )}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <span
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)]',
            isStandaloneUrl
              ? 'bg-[var(--status-info-bg)] text-[var(--status-info-text)] border border-[var(--status-info-border)]'
              : 'bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]',
          )}
        >
          {isStandaloneUrl ? (
            <Globe className="h-5 w-5" aria-hidden="true" />
          ) : (
            <FileText className="h-5 w-5" aria-hidden="true" />
          )}
        </span>

        <div className="flex flex-col gap-1 min-w-0">
          {isStandaloneUrl && onOpenExternal ? (
            <button
              type="button"
              onClick={onOpenExternal}
              disabled={isOpeningExternal}
              className="bh-bidi-auto inline-flex w-fit items-center gap-1.5 text-start font-semibold text-[var(--accent-primary-text)] leading-snug break-words underline-offset-2 hover:underline cursor-pointer"
            >
              <span>{title}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </button>
          ) : readerTo ? (
            <Link
              to={readerTo}
              className="bh-bidi-auto font-semibold text-[var(--text-primary)] leading-snug break-words hover:text-[var(--accent-primary)] transition-colors"
            >
              {title}
            </Link>
          ) : (
            <h4 className="bh-bidi-auto font-semibold text-[var(--text-primary)] leading-snug break-words">
              {title}
            </h4>
          )}

          {description && (
            <p className="text-sm text-[var(--text-secondary)] line-clamp-2">{description}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)]">
            {fileFormat && (
              <Badge tone={isStandaloneUrl ? 'info' : 'neutral'}>
                {fileFormat.toUpperCase()}
              </Badge>
            )}
            {isStandaloneUrl && (
              <Badge tone="primary">{t.subjectDetail.htmlStandaloneBadge}</Badge>
            )}
            {formattedSize && <span>{formattedSize}</span>}
            {formattedDate && (
              <span>
                {t.resource.uploadedOn}: {formattedDate}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0 self-end sm:self-center">
        {!canOpenReader && !canOpenExternal && !canPreview && !canDownload ? (
          <Badge tone="neutral" className="gap-1.5 py-1.5 px-3">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{unavailableReason ?? t.subjectDetail.linkUnavailable}</span>
          </Badge>
        ) : (
          <>
            {canOpenExternal && (
              <Button
                variant="primary"
                size="sm"
                onClick={onOpenExternal}
                isLoading={isOpeningExternal}
                leadingIcon={<ExternalLink className="h-4 w-4" />}
              >
                {isOpeningExternal ? t.subjectDetail.openingLink : t.actions.open}
              </Button>
            )}

            {readerTo && !isStandaloneUrl && (
              <Link
                to={readerTo}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <BookOpenCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t.actions.openInReader}</span>
              </Link>
            )}

            {!readerTo &&
              !isStandaloneUrl &&
              canPreview &&
              (previewUrl ? (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
                >
                  <Eye className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.preview}</span>
                </a>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onPreview}
                  leadingIcon={<Eye className="h-4 w-4" />}
                >
                  {t.actions.preview}
                </Button>
              ))}

            {canDownload &&
              (downloadUrl ? (
                <a
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(
                    'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-3 text-sm font-medium',
                    isStandaloneUrl
                      ? 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]'
                      : 'bg-[var(--accent-primary)] text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]',
                  )}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.download}</span>
                </a>
              ) : (
                <Button
                  variant={isStandaloneUrl ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={onDownload}
                  leadingIcon={<Download className="h-4 w-4" />}
                >
                  {t.actions.download}
                </Button>
              ))}
          </>
        )}
      </div>
    </article>
  );
}
