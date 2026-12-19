import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Calendar, Clock, Info, Megaphone } from 'lucide-react';
import {
  getAnnouncementPriorityTone,
  getAnnouncementTypeIcon,
  getAnnouncementTypeTone,
} from '@/components/announcements/announcementMeta';
import { Badge } from '@/components/ui/Badge';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import { formatReadableDateTime } from '@/lib/date';
import { publicDataClient } from '@/services/data';
import type { Announcement, Subject } from '@/types/domain';

export function AnnouncementDetailPage() {
  const { announcementId } = useParams<{ announcementId: string }>();
  const { language, t } = useLanguage();

  const [announcement, setAnnouncement] = useState<Announcement | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!announcementId) {
      setAnnouncement(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [found, allSubjects] = await Promise.all([
        publicDataClient.getPublishedAnnouncementById(announcementId),
        publicDataClient.listPublishedSubjects(),
      ]);
      setAnnouncement(found);
      setSubjects(allSubjects);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.announcements.loadError);
    } finally {
      setIsLoading(false);
    }
  }, [announcementId, t.announcements.loadError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-5">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-64 w-full rounded-[var(--radius-xl)]" />
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title={t.announcements.loadError}
        description={error}
        onRetry={() => void loadData()}
      />
    );
  }

  if (!announcement) {
    return (
      <EmptyState
        icon={<Megaphone className="h-6 w-6" aria-hidden="true" />}
        title={t.announcements.notFoundTitle}
        description={t.announcements.notFoundDescription}
        action={
          <Link to="/announcements">
            <Button
              variant="secondary"
              leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
            >
              {t.announcements.backToList}
            </Button>
          </Link>
        }
      />
    );
  }

  const TypeIcon = getAnnouncementTypeIcon(announcement.announcementType);
  const linkedSubjects = subjects.filter((s) => announcement.subjectIds.includes(s.id));
  const publishedAtFormatted = formatReadableDateTime(announcement.publishAt, language);
  const expiresAtFormatted = formatReadableDateTime(announcement.expiresAt, language);

  return (
    <div className="flex w-full max-w-4xl flex-col gap-6">
      <Breadcrumbs
        items={[
          { label: t.nav.home, to: '/' },
          { label: t.announcements.pageTitle, to: '/announcements' },
          { label: announcement.title },
        ]}
      />

      <article className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 shadow-[var(--shadow-sm)]">
        <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-[var(--border-subtle)]">
          <Badge tone={getAnnouncementTypeTone(announcement.announcementType)} className="gap-1.5">
            <TypeIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.announcements.types[announcement.announcementType]}</span>
          </Badge>

          {announcement.priority !== 'normal' && (
            <Badge tone={getAnnouncementPriorityTone(announcement.priority)} className="gap-1">
              {announcement.priority === 'urgent' ? (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Info className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{t.announcements.priorities[announcement.priority]}</span>
            </Badge>
          )}
        </div>

        <h1 className="mt-5 bh-page-title bh-bidi-auto text-[var(--text-primary)]">
          {announcement.title}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-[var(--text-muted)]">
          {publishedAtFormatted && (
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              <span>
                {t.announcements.publishedOn}: {publishedAtFormatted}
              </span>
            </span>
          )}
          {expiresAtFormatted && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" aria-hidden="true" />
              <span>
                {t.announcements.expiresOn}: {expiresAtFormatted}
              </span>
            </span>
          )}
        </div>

        <div className="mt-6 bh-bidi-auto whitespace-pre-wrap text-base leading-relaxed text-[var(--text-secondary)]">
          {announcement.content}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-5">
          <span className="text-xs font-medium text-[var(--text-muted)] me-1">
            {t.announcements.targetSubjects}:
          </span>
          {linkedSubjects.length === 0 ? (
            <Badge tone="neutral">{t.announcements.generalAudience}</Badge>
          ) : (
            linkedSubjects.map((subject) => (
              <Link key={subject.id} to={`/subjects/${subject.id}`}>
                <Badge tone="primary" className="hover:opacity-85 transition-opacity">
                  {language === 'ar' ? subject.nameAr : subject.nameEn}
                </Badge>
              </Link>
            ))
          )}
        </div>
      </article>

      <div>
        <Link to="/announcements">
          <Button
            variant="secondary"
            leadingIcon={<ArrowLeft className="h-4 w-4 rtl:rotate-180" />}
          >
            {t.announcements.backToList}
          </Button>
        </Link>
      </div>
    </div>
  );
}
