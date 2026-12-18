import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { StudentResourceRow } from '@/components/resources/StudentResourceRow';
import { SearchInput } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { ResourceRowSkeleton, SubjectCardSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { SubjectCard } from '@/components/ui/SubjectCard';
import { useLanguage } from '@/i18n';
import { isValidResourceCategory } from '@/lib/validation';
import { publicDataClient } from '@/services/data';
import {
  RESOURCE_CATEGORIES,
  type Resource,
  type ResourceCategory,
  type Subject,
} from '@/types/domain';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { language, t } = useLanguage();

  const initialQ = searchParams.get('q') ?? '';
  const initialSubject = searchParams.get('subject') ?? '';
  const rawCategory = searchParams.get('category') ?? '';
  const initialCategory: ResourceCategory | '' = isValidResourceCategory(rawCategory)
    ? rawCategory
    : '';

  const [queryText, setQueryText] = useState(initialQ);
  const [selectedSubjectId, setSelectedSubjectId] = useState(initialSubject);
  const [selectedCategory, setSelectedCategory] = useState<ResourceCategory | ''>(
    initialCategory,
  );

  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [matchedSubjects, setMatchedSubjects] = useState<Subject[]>([]);
  const [matchedResources, setMatchedResources] = useState<Resource[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void publicDataClient
      .listPublishedSubjects()
      .then(setAllSubjects)
      .catch(() => {
        // Handled by main search request if Supabase fails
      });
  }, []);

  const runSearch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await publicDataClient.search({
        term: queryText.trim() || undefined,
        subjectId: selectedSubjectId || undefined,
        category: selectedCategory || undefined,
      });
      setMatchedSubjects(result.subjects);
      setMatchedResources(result.resources);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [queryText, selectedSubjectId, selectedCategory, t.states.errorDescription]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void runSearch();
    }, 180);
    return () => window.clearTimeout(timer);
  }, [runSearch]);

  const syncParams = (q: string, subject: string, category: string) => {
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (subject) next.set('subject', subject);
    if (category) next.set('category', category);
    setSearchParams(next, { replace: true });
  };

  const subjectNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of allSubjects) {
      map.set(s.id, language === 'ar' ? s.nameAr : s.nameEn);
    }
    return map;
  }, [allSubjects, language]);

  const hasResults = matchedSubjects.length > 0 || matchedResources.length > 0;

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title={t.search.title} subtitle={t.search.subtitle} />

      <div className="grid grid-cols-1 gap-3.5 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)] md:grid-cols-[1.5fr_1fr_1fr]">
        <SearchInput
          value={queryText}
          onChange={(e) => {
            const val = e.target.value;
            setQueryText(val);
            syncParams(val, selectedSubjectId, selectedCategory);
          }}
          onClear={() => {
            setQueryText('');
            syncParams('', selectedSubjectId, selectedCategory);
          }}
          placeholder={t.search.placeholder}
          ariaLabel={t.search.label}
          clearLabel={t.actions.clear}
        />

        <select
          aria-label={t.search.subjectFilter}
          value={selectedSubjectId}
          onChange={(e) => {
            const val = e.target.value;
            setSelectedSubjectId(val);
            syncParams(queryText, val, selectedCategory);
          }}
          className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
        >
          <option value="">{t.search.allSubjects}</option>
          {allSubjects.map((s) => (
            <option key={s.id} value={s.id}>
              {language === 'ar' ? s.nameAr : s.nameEn}
            </option>
          ))}
        </select>

        <select
          aria-label={t.search.categoryFilter}
          value={selectedCategory}
          onChange={(e) => {
            const val = e.target.value as ResourceCategory | '';
            setSelectedCategory(val);
            syncParams(queryText, selectedSubjectId, val);
          }}
          className="min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 text-sm text-[var(--text-primary)]"
        >
          <option value="">{t.search.allCategories}</option>
          {RESOURCE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {t.categories[cat]}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <SubjectCardSkeleton />
            <SubjectCardSkeleton />
          </div>
          <div className="flex flex-col gap-3">
            <ResourceRowSkeleton />
            <ResourceRowSkeleton />
          </div>
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void runSearch()}
        />
      ) : !hasResults ? (
        <EmptyState
          icon={<Search className="h-6 w-6" aria-hidden="true" />}
          title={t.search.noResults}
          description={t.search.noResultsHint}
        />
      ) : (
        <div className="flex flex-col gap-8">
          {matchedSubjects.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="bh-section-title">{t.search.matchingSubjects}</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {matchedSubjects.map((subject) => {
                  const name = language === 'ar' ? subject.nameAr : subject.nameEn;
                  return (
                    <SubjectCard
                      key={subject.id}
                      name={name}
                      to={`/subjects/${subject.id}`}
                      pastelVariant={subject.pastelVariant}
                      coverImage={subject.coverImage}
                      coverAlt={name}
                      className="min-h-40"
                    />
                  );
                })}
              </div>
            </section>
          )}

          {matchedResources.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className="bh-section-title">{t.search.matchingResources}</h2>
              <div className="flex flex-col gap-3">
                {matchedResources.map((resource) => {
                  const subjectLabel = subjectNameById.get(resource.subjectId);
                  const categoryLabel = t.categories[resource.category];
                  const subtitle = subjectLabel ? `${subjectLabel} · ${categoryLabel}` : categoryLabel;

                  return (
                    <StudentResourceRow
                      key={resource.id}
                      resource={resource}
                      descriptionOverride={subtitle}
                    />
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
