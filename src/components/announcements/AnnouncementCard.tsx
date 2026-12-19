import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Info } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatReadableDate } from '@/lib/date';
import type { Announcement, Subject } from '@/types/domain';
import {
  getAnnouncementPriorityTone,
  getAnnouncementTypeIcon,
  getAnnouncementTypeTone,
} from './announcementMeta';

interface AnnouncementCardProps {
  announcement: Announcement;
  subjectsById: Map<string, Subject>;
  compact?: boolean;
  onClick?: () => void;
  to?: string;
}

export function AnnouncementCard({
  announcement,
  subjectsById,
  compact = false,
  onClick,
  to,
}: AnnouncementCardProps) {
  const { language, t } = useLanguage();
  const TypeIcon = getAnnouncementTypeIcon(announcement.announcementType);
  const typeTone = getAnnouncementTypeTone(announcement.announcementType);
  const priorityTone = getAnnouncementPriorityTone(announcement.priority);

  const subjectNames = announcement.subjectIds
    .map((id) => subjectsById.get(id))
    .filter((s): s is Subject => Boolean(s))
    .map((s) => (language === 'ar' ? s.nameAr : s.nameEn));

  const publishedDate = formatReadableDate(announcement.publishAt, language);
  const linkTarget = to ?? `/announcements/${announcement.id}`;

  const priorityBorder =
    announcement.priority === 'urgent'
      ? 'border-s-4 border-s-[var(--status-danger-solid)]'
      : announcement.priority === 'important'
        ? 'border-s-4 border-s-[#c28e10]'
        : '';

  const content = (
    <article
      className={cn(
        'group flex h-full flex-col justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5 shadow-[var(--shadow-xs)] transition-all duration-150 hover:border-[var(--accent-primary-border)] hover:shadow-[var(--shadow-sm)]',
        priorityBorder,
      )}
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={typeTone} className="gap-1">
            <TypeIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.announcements.types[announcement.announcementType]}</span>
          </Badge>

          {announcement.priority !== 'normal' && (
            <Badge tone={priorityTone}>
              {announcement.priority === 'urgent' ? (
                <AlertTriangle className="me-1 h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <Info className="me-1 h-3 w-3 shrink-0" aria-hidden="true" />
              )}
              {t.announcements.priorities[announcement.priority]}
            </Badge>
          )}

          {publishedDate && (
            <span className="ms-auto text-xs text-[var(--text-muted)]">{publishedDate}</span>
          )}
        </div>

        <h3 className="bh-card-title bh-bidi-auto text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors line-clamp-2">
          {announcement.title}
        </h3>

        <p
          className={cn(
            'bh-bidi-auto text-sm text-[var(--text-secondary)]',
            compact ? 'line-clamp-2' : 'line-clamp-3',
          )}
        >
          {announcement.content}
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {subjectNames.length === 0 ? (
            <Badge tone="neutral">{t.announcements.generalAudience}</Badge>
          ) : (
            subjectNames.slice(0, 2).map((name) => (
              <Badge key={name} tone="neutral" className="max-w-44 truncate">
                {name}
              </Badge>
            ))
          )}
          {subjectNames.length > 2 && (
            <Badge tone="neutral">+{subjectNames.length - 2}</Badge>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary-text)] shrink-0">
          <span>{t.announcements.readMore}</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </article>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="block h-full w-full text-start cursor-pointer rounded-[var(--radius-lg)]"
      >
        {content}
      </button>
    );
  }

  return (
    <Link to={linkTarget} className="block h-full rounded-[var(--radius-lg)]">
      {content}
    </Link>
  );
}
