import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, BookOpenCheck, Clock } from 'lucide-react';
import { HeroSection } from '@/components/home/HeroSection';
import { SectionTopologyAccent } from '@/components/illustrations/NetworkPatterns';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SubjectCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { SubjectCard } from '@/components/ui/SubjectCard';
import { envConfig } from '@/config/env';
import { useLanguage } from '@/i18n';
import { formatReadableDate } from '@/lib/date';
import { readLocalReadingProgress } from '@/lib/readingProgress';
import { useAuth } from '@/services/auth/AuthContext';
import { publicDataClient, studentStudyClient } from '@/services/data';
import type { Subject } from '@/types/domain';

interface ContinueReadingState {
  resourceId: string;
  resourceTitle: string;
  subjectName: string;
  lastPage: number;
  lastOpenedAt: string;
  isLocalOnly: boolean;
}

export function HomePage() {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const { isStudent } = useAuth();

  const [searchValue, setSearchValue] = useState('');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [continueItem, setContinueItem] = useState<ContinueReadingState | null>(null);

  const loadSubjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await publicDataClient.listPublishedSubjects();
      setSubjects(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.home.loadError);
    } finally {
      setIsLoading(false);
    }
  }, [t.home.loadError]);

  useEffect(() => {
    void loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    let active = true;

    async function loadContinueReading() {
      if (isStudent) {
        try {
          const history = await studentStudyClient.listStudyHistory(1);
          const latest = history[0];
          if (latest && active) {
            const found = await publicDataClient.getPublishedResourceById(latest.resourceId);
            if (found && active) {
              setContinueItem({
                resourceId: found.resource.id,
                resourceTitle:
                  language === 'ar' ? found.resource.titleAr : found.resource.titleEn,
                subjectName:
                  language === 'ar' ? found.subject.nameAr : found.subject.nameEn,
                lastPage: latest.lastPage,
                lastOpenedAt: latest.lastOpenedAt,
                isLocalOnly: false,
              });
              return;
            }
          }
        } catch {
          // Fall back silently if history cannot be loaded
        }
      }

      const local = readLocalReadingProgress();
      if (local && active) {
        setContinueItem({
          resourceId: local.resourceId,
          resourceTitle:
            language === 'ar'
              ? local.titleAr || local.titleEn
              : local.titleEn || local.titleAr,
          subjectName:
            language === 'ar'
              ? local.subjectNameAr || local.subjectNameEn
              : local.subjectNameEn || local.subjectNameAr,
          lastPage: local.lastPage,
          lastOpenedAt: local.lastOpenedAt,
          isLocalOnly: true,
        });
      } else if (active) {
        setContinueItem(null);
      }
    }

    void loadContinueReading();
    return () => {
      active = false;
    };
  }, [isStudent, language]);

  return (
    <div className="flex w-full flex-col gap-10">
      <HeroSection
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        onSearchClear={() => setSearchValue('')}
        onSearchSubmit={() => {
          const query = searchValue.trim();
          navigate(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
        }}
      />

      {continueItem && (
        <section
          aria-labelledby="continue-reading-heading"
          className="bh-digital-grid relative overflow-hidden rounded-[var(--radius-xl)] border border-[var(--accent-primary-border)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[var(--shadow-xs)]"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5 min-w-0">
              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                <BookOpenCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    id="continue-reading-heading"
                    className="text-sm font-semibold text-[var(--accent-primary-text)]"
                  >
                    {t.home.continueReadingTitle}
                  </h2>
                  <Badge tone="primary">
                    {t.reader.pageOf} {continueItem.lastPage}
                  </Badge>
                  {continueItem.isLocalOnly && (
                    <Badge tone="neutral">{t.home.continueReadingLocalNotice}</Badge>
                  )}
                </div>
                <p className="bh-bidi-auto font-semibold text-base text-[var(--text-primary)] truncate">
                  {continueItem.resourceTitle}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[var(--text-muted)]">
                  <span>{continueItem.subjectName}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {formatReadableDate(continueItem.lastOpenedAt, language) ?? ''}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            <Link
              to={`/resources/${continueItem.resourceId}?page=${continueItem.lastPage}`}
              className="shrink-0"
            >
              <Button variant="primary" size="md" leadingIcon={<BookOpenCheck className="h-4 w-4" />}>
                {t.home.continueReadingAction} {continueItem.lastPage}
              </Button>
            </Link>
          </div>
        </section>
      )}

      <section aria-labelledby="home-subjects-heading" className="flex flex-col gap-5">
        <div className="flex items-end justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h2 id="home-subjects-heading" className="bh-section-title">
              {t.home.subjectsTitle}
            </h2>
            <p className="max-w-3xl text-sm text-[var(--text-secondary)]">
              {t.home.subjectsSubtitle}
            </p>
          </div>
          <SectionTopologyAccent className="hidden sm:block h-9 w-36 shrink-0 opacity-85" />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <SubjectCardSkeleton key={idx} />
            ))}
          </div>
        ) : error ? (
          <ErrorState
            title={t.home.loadError}
            description={error}
            onRetry={() => void loadSubjects()}
          />
        ) : subjects.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" aria-hidden="true" />}
            title={t.home.noSubjectsTitle}
            description={
              envConfig.isSupabaseConfigured
                ? t.home.noSubjectsDescription
                : t.states.supabaseMissingNotice
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {subjects.map((subject) => {
              const subjectName = language === 'ar' ? subject.nameAr : subject.nameEn;
              return (
                <SubjectCard
                  key={subject.id}
                  name={subjectName}
                  to={`/subjects/${subject.id}`}
                  pastelVariant={subject.pastelVariant}
                  coverImage={subject.coverImage}
                  coverAlt={subjectName}
                  className="min-h-44"
                />
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
