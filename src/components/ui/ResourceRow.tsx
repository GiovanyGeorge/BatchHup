import { Link } from 'react-router-dom';
import { BookOpenCheck, Download, Eye, FileText, Lock } from 'lucide-react';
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
  unavailableReason,
  className,
}: ResourceRowProps) {
  const { language, t } = useLanguage();

  const formattedSize = formatFileSize(fileSizeBytes, language);
  const formattedDate = formatReadableDate(uploadedAt, language);
  const canOpenReader = Boolean(readerTo);
  const canPreview = Boolean(previewUrl || onPreview);
  const canDownload = Boolean(downloadUrl || onDownload);

  return (
    <article
      className={cn(
        'flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)] sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex items-start gap-3.5 min-w-0">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
          <FileText className="h-5 w-5" aria-hidden="true" />
        </span>

        <div className="flex flex-col gap-1 min-w-0">
          {readerTo ? (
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
            {fileFormat && <Badge tone="neutral">{fileFormat.toUpperCase()}</Badge>}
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
        {!canOpenReader && !canPreview && !canDownload ? (
          <Badge tone="neutral" className="gap-1.5 py-1.5 px-3">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{unavailableReason ?? t.subjectDetail.linkUnavailable}</span>
          </Badge>
        ) : (
          <>
            {readerTo && (
              <Link
                to={readerTo}
                className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]"
              >
                <BookOpenCheck className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                <span>{t.actions.openInReader}</span>
              </Link>
            )}

            {!readerTo &&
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
                  className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] bg-[var(--accent-primary)] px-3 text-sm font-medium text-[var(--text-inverse)] hover:bg-[var(--accent-primary-hover)]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{t.actions.download}</span>
                </a>
              ) : (
                <Button
                  variant="primary"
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
