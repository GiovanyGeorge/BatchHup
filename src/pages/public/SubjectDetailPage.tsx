import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, FolderOpen, Megaphone, User } from 'lucide-react';
import { AnnouncementCard } from '@/components/announcements/AnnouncementCard';
import { SubjectFallbackArt } from '@/components/illustrations/CoverFallbacks';
import { Badge } from '@/components/ui/Badge';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { StudentResourceRow } from '@/components/resources/StudentResourceRow';
import { CategoryTile } from '@/components/ui/CategoryTile';
import { ResourceRowSkeleton, Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import { isValidResourceCategory } from '@/lib/validation';
import { publicDataClient } from '@/services/data';
import {
  RESOURCE_CATEGORIES,
  type Announcement,
  type Resource,
  type ResourceCategory,
  type Subject,
} from '@/types/domain';

export function SubjectDetailPage() {
  const { subjectId } = useParams<{ subjectId: string }>();
  const [searchParams] = useSearchParams();
  const { language, t } = useLanguage();

  const rawCategory = searchParams.get('category') ?? '';
  const activeCategory: ResourceCategory = isValidResourceCategory(rawCategory)
    ? rawCategory
    : RESOURCE_CATEGORIES[0];

  const [subject, setSubject] = useState<Subject | null>(null);
  const [resources, setResources] = useState<Resource[]>([]);
  const [subjectAnnouncements, setSubjectAnnouncements] = useState<Announcement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coverBroken, setCoverBroken] = useState(false);

  const loadSubjectAndResources = useCallback(async () => {
    if (!subjectId) {
      setSubject(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    setCoverBroken(false);

    try {
      const foundSubject = await publicDataClient.getPublishedSubjectById(subjectId);
      setSubject(foundSubject);

      if (foundSubject) {
        const [list, anns] = await Promise.all([
          publicDataClient.listPublishedResources(foundSubject.id),
          publicDataClient.listPublishedAnnouncements({ subjectId: foundSubject.id }),
        ]);
        setResources(list);
        setSubjectAnnouncements(anns);
      } else {
        setResources([]);
        setSubjectAnnouncements([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [subjectId, t.states.errorDescription]);

  useEffect(() => {
    void loadSubjectAndResources();
  }, [loadSubjectAndResources]);

  const filteredResources = useMemo(
    () => resources.filter((item) => item.category === activeCategory),
    [resources, activeCategory],
  );

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-48 w-full rounded-[var(--radius-xl)]" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ResourceRowSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorState
        title={t.states.errorTitle}
        description={error}
        onRetry={() => void loadSubjectAndResources()}
      />
    );
  }

  if (!subject) {
    return (
      <EmptyState
        icon={<FolderOpen className="h-6 w-6" aria-hidden="true" />}
        title={t.subjectDetail.notFoundTitle}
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
    );
  }

  const subjectName = language === 'ar' ? subject.nameAr : subject.nameEn;
  const subjectDescription =
    language === 'ar'
      ? subject.descriptionAr || subject.descriptionEn
      : subject.descriptionEn || subject.descriptionAr;

  const showCoverImage = Boolean(subject.coverImage && !coverBroken);

  return (
    <div className="flex w-full flex-col gap-8">
      <Breadcrumbs
        items={[
          { label: t.nav.home, to: '/' },
          { label: subjectName },
        ]}
      />

      {/* Subject Header with Cover & Metadata */}
      <section className="overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]">
        <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-[1.25fr_0.75fr]">
          <div className="flex flex-col gap-3">
            <h1 className="bh-page-title text-[var(--text-primary)]">{subjectName}</h1>

            {subject.instructorName && (
              <div className="flex items-center gap-2">
                <Badge tone="neutral" className="gap-1.5 py-1 px-3">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t.subjectDetail.instructor}: {subject.instructorName}
                  </span>
                </Badge>
              </div>
            )}

            {subjectDescription && (
              <p className="max-w-3xl text-sm sm:text-base text-[var(--text-secondary)]">
                {subjectDescription}
              </p>
            )}
          </div>

          <div className="relative overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] aspect-[16/9]">
            {showCoverImage ? (
              <img
                src={subject.coverImage ?? undefined}
                alt={subjectName}
                onError={() => setCoverBroken(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface-subtle)]">
                <SubjectFallbackArt
                  variant={subject.pastelVariant}
                  className="h-full w-full max-h-44"
                />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Four Fixed Resource Categories in Exact Order */}
      <section aria-labelledby="subject-categories-heading" className="flex flex-col gap-3.5">
        <h2 id="subject-categories-heading" className="bh-section-title">
          {t.subjectDetail.categoriesTitle}
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {RESOURCE_CATEGORIES.map((category) => (
            <CategoryTile
              key={category}
              category={category}
              label={t.categories[category]}
              to={`/subjects/${subject.id}?category=${category}`}
              isActive={category === activeCategory}
            />
          ))}
        </div>
      </section>

      {/* Resources for Selected Category */}
      <section aria-labelledby="category-resources-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="category-resources-heading" className="bh-section-title">
            {t.categories[activeCategory]}
          </h2>
          <Badge tone="primary">
            {filteredResources.length} {t.subjectDetail.countLabel}
          </Badge>
        </div>

        {filteredResources.length === 0 ? (
          <EmptyState
            icon={<FolderOpen className="h-6 w-6" aria-hidden="true" />}
            title={t.subjectDetail.emptyCategoryTitle}
            description={t.subjectDetail.emptyCategoryDescription}
          />
        ) : (
          <div className="flex flex-col gap-3">
            {filteredResources.map((resource) => (
              <StudentResourceRow key={resource.id} resource={resource} />
            ))}
          </div>
        )}
      </section>

      {/* Subject-Specific Announcements (separate from downloadable resources) */}
      <section aria-labelledby="subject-announcements-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="subject-announcements-heading" className="bh-section-title">
            {t.announcements.subjectTitle}
          </h2>
          {subjectAnnouncements.length > 0 && (
            <Badge tone="primary">{subjectAnnouncements.length}</Badge>
          )}
        </div>

        {subjectAnnouncements.length === 0 ? (
          <div className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3.5 text-sm text-[var(--text-muted)]">
            <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.announcements.emptySubjectTitle}</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {subjectAnnouncements.map((item) => (
              <AnnouncementCard
                key={item.id}
                announcement={item}
                subjectsById={new Map([[subject.id, subject]])}
                compact
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
