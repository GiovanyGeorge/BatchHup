import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  ExternalLink,
  FileText,
  FolderOpen,
  Layers,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import { formatReadableDate } from '@/lib/date';
import { adminDataClient, type AdminOverviewStats } from '@/services/data';
import type { Subject } from '@/types/domain';

export function AdminOverviewPage() {
  const { language, t } = useLanguage();
  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [overview, subjectList] = await Promise.all([
        adminDataClient.getOverviewStats(),
        adminDataClient.listAllSubjects(),
      ]);
      setStats(overview);
      setSubjects(subjectList);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const subjectMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of subjects) {
      map.set(s.id, language === 'ar' ? s.nameAr : s.nameEn);
    }
    return map;
  }, [subjects, language]);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title={t.admin.overviewPage.title}
        subtitle={t.admin.overviewPage.subtitle}
        actions={
          <Link to="/" target="_blank" rel="noopener noreferrer">
            <Button
              variant="secondary"
              size="sm"
              trailingIcon={<ExternalLink className="h-4 w-4" />}
            >
              {t.admin.overviewPage.openStudentPortal}
            </Button>
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-[var(--radius-xl)]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void loadOverview()}
        />
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                label: t.admin.overviewPage.totalSubjects,
                value: stats.subjectCount,
                icon: BookOpen,
                tone: 'bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-ink)]',
              },
              {
                label: t.admin.overviewPage.publishedSubjects,
                value: stats.publishedSubjectCount,
                icon: Layers,
                tone: 'bg-[var(--pastel-sage-bg)] text-[var(--pastel-sage-ink)]',
              },
              {
                label: t.admin.overviewPage.totalResources,
                value: stats.resourceCount,
                icon: FolderOpen,
                tone: 'bg-[var(--pastel-lavender-bg)] text-[var(--pastel-lavender-ink)]',
              },
              {
                label: t.admin.overviewPage.upcomingExams,
                value: stats.upcomingExamCount,
                icon: CalendarDays,
                tone: 'bg-[var(--pastel-peach-bg)] text-[var(--pastel-peach-ink)]',
              },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]"
              >
                <div className="flex flex-col gap-1">
                  <span className="text-sm text-[var(--text-secondary)]">{label}</span>
                  <span className="text-2xl font-bold text-[var(--text-primary)]">{value}</span>
                </div>
                <span
                  className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] ${tone}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.8fr_1.2fr]">
            {/* Quick Actions */}
            <section className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {t.admin.overviewPage.quickActions}
              </h2>
              <div className="flex flex-col gap-2.5">
                <Link to="/admin/subjects">
                  <Button
                    variant="secondary"
                    className="w-full justify-start"
                    leadingIcon={<BookOpen className="h-4 w-4 text-[var(--accent-primary)]" />}
                  >
                    {t.admin.overviewPage.addSubject}
                  </Button>
                </Link>
                <Link to="/admin/resources">
                  <Button
                    variant="secondary"
                    className="w-full justify-start"
                    leadingIcon={<FolderOpen className="h-4 w-4 text-[var(--accent-primary)]" />}
                  >
                    {t.admin.overviewPage.addResource}
                  </Button>
                </Link>
                <Link to="/admin/exams">
                  <Button
                    variant="secondary"
                    className="w-full justify-start"
                    leadingIcon={<CalendarDays className="h-4 w-4 text-[var(--accent-primary)]" />}
                  >
                    {t.admin.overviewPage.addExam}
                  </Button>
                </Link>
              </div>
            </section>

            {/* Recent Uploaded Resources (only real DB rows) */}
            <section className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {t.admin.overviewPage.recentActivity}
              </h2>

              {stats.recentResources.length === 0 ? (
                <EmptyState
                  icon={<FileText className="h-5 w-5" aria-hidden="true" />}
                  title={t.admin.overviewPage.noRecentActivity}
                  description={t.admin.resourcesPage.emptyDescription}
                  className="py-8"
                />
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {stats.recentResources.map((res) => {
                    const title = language === 'ar' ? res.titleAr : res.titleEn;
                    const subjectName = subjectMap.get(res.subjectId) ?? '—';
                    const dateStr = formatReadableDate(res.uploadedAt, language);
                    return (
                      <li
                        key={res.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-medium text-sm text-[var(--text-primary)] truncate">
                            {title}
                          </span>
                          <span className="text-xs text-[var(--text-muted)]">
                            {subjectName} · {t.categories[res.category]}
                            {dateStr ? ` · ${dateStr}` : ''}
                          </span>
                        </div>
                        <Badge tone={res.isPublished ? 'success' : 'neutral'}>
                          {res.isPublished
                            ? t.admin.subjectsPage.statusPublished
                            : t.admin.subjectsPage.statusDraft}
                        </Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      ) : null}
    </div>
  );
}
