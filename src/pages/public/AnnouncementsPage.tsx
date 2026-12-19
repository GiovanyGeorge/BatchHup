import { useCallback, useEffect, useMemo, useState } from 'react';
import { Megaphone } from 'lucide-react';
import { AnnouncementCard } from '@/components/announcements/AnnouncementCard';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import { publicDataClient } from '@/services/data';
import { ANNOUNCEMENT_TYPES, type Announcement, type Subject } from '@/types/domain';

const PAGE_SIZE = 12;

export function AnnouncementsPage() {
  const { language, t } = useLanguage();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [annList, subjList] = await Promise.all([
        publicDataClient.listPublishedAnnouncements(),
        publicDataClient.listPublishedSubjects(),
      ]);
      setAnnouncements(annList);
      setSubjects(subjList);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.announcements.loadError);
    } finally {
      setIsLoading(false);
    }
  }, [t.announcements.loadError]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const subjectsById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s])),
    [subjects],
  );

  const filtered = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return announcements.filter((item) => {
      if (typeFilter !== 'all' && item.announcementType !== typeFilter) return false;
      if (subjectFilter === 'general' && item.subjectIds.length > 0) return false;
      if (
        subjectFilter !== 'all' &&
        subjectFilter !== 'general' &&
        !item.subjectIds.includes(subjectFilter)
      ) {
        return false;
      }
      if (query) {
        const inTitle = item.title.toLowerCase().includes(query);
        const inContent = item.content.toLowerCase().includes(query);
        if (!inTitle && !inContent) return false;
      }
      return true;
    });
  }, [announcements, searchTerm, typeFilter, subjectFilter]);

  const visibleItems = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="flex w-full flex-col gap-6">
      <PageHeader
        title={t.announcements.pageTitle}
        subtitle={t.announcements.pageSubtitle}
      />

      {/* Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_0.75fr_0.75fr]">
        <SearchInput
          ariaLabel={t.announcements.searchPlaceholder}
          clearLabel={t.actions.clear}
          placeholder={t.announcements.searchPlaceholder}
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          onClear={() => {
            setSearchTerm('');
            setVisibleCount(PAGE_SIZE);
          }}
          className="min-h-10"
        />

        <select
          aria-label={t.announcements.filterType}
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t.announcements.allTypes}</option>
          {ANNOUNCEMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {t.announcements.types[type]}
            </option>
          ))}
        </select>

        <select
          aria-label={t.announcements.filterSubject}
          value={subjectFilter}
          onChange={(e) => {
            setSubjectFilter(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          className="min-h-10 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm text-[var(--text-primary)]"
        >
          <option value="all">{t.announcements.allSubjects}</option>
          <option value="general">{t.announcements.generalAudience}</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {language === 'ar' ? subject.nameAr : subject.nameEn}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-48 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={t.announcements.loadError}
          description={error}
          onRetry={() => void loadData()}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-6 w-6" aria-hidden="true" />}
          title={t.announcements.emptyPageTitle}
          description={t.announcements.emptyPageDescription}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visibleItems.map((item) => (
              <AnnouncementCard
                key={item.id}
                announcement={item}
                subjectsById={subjectsById}
              />
            ))}
          </div>

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button
                variant="secondary"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
              >
                {t.announcements.loadMore}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
