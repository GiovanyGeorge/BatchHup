import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import {
  CalendarDayCell,
  ExamDetailPanel,
  type ExamDetailItem,
} from '@/components/ui/CalendarPanel';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useLanguage } from '@/i18n';
import { formatExamTimeRange, formatReadableDate } from '@/lib/date';
import { publicDataClient } from '@/services/data';
import type { ExamEvent, Subject } from '@/types/domain';

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function CalendarPage() {
  const { language, t } = useLanguage();
  const today = useMemo(() => new Date(), []);
  const todayIso = toIsoDate(today.getFullYear(), today.getMonth(), today.getDate());

  const [viewDate, setViewDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState<string | null>(todayIso);

  const [events, setEvents] = useState<ExamEvent[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCalendarData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [examRows, subjectRows] = await Promise.all([
        publicDataClient.listExamEvents(),
        publicDataClient.listPublishedSubjects(),
      ]);
      setEvents(examRows);
      setSubjects(subjectRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadCalendarData();
  }, [loadCalendarData]);

  const subjectNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const subject of subjects) {
      map.set(subject.id, language === 'ar' ? subject.nameAr : subject.nameEn);
    }
    return map;
  }, [subjects, language]);

  const examsByDate = useMemo(() => {
    const map = new Map<string, ExamDetailItem[]>();
    for (const ev of events) {
      const subjectName = subjectNameById.get(ev.subjectId) ?? '—';
      const examTitle =
        language === 'ar' ? ev.titleAr || ev.titleEn : ev.titleEn || ev.titleAr;
      const item: ExamDetailItem = {
        id: ev.id,
        subjectName,
        examTitle,
        examDate: ev.examDate,
        examTime: ev.examTime,
        endTime: ev.endTime,
        location: ev.location,
      };
      const existing = map.get(ev.examDate) ?? [];
      existing.push(item);
      map.set(ev.examDate, existing);
    }
    return map;
  }, [events, subjectNameById, language]);

  const upcomingExams = useMemo(() => {
    return events
      .filter((ev) => ev.examDate >= todayIso)
      .map((ev) => ({
        id: ev.id,
        subjectName: subjectNameById.get(ev.subjectId) ?? '—',
        examTitle: language === 'ar' ? ev.titleAr || ev.titleEn : ev.titleEn || ev.titleAr,
        examDate: ev.examDate,
        examTime: ev.examTime,
        endTime: ev.endTime,
        location: ev.location,
      }));
  }, [events, todayIso, subjectNameById, language]);

  const monthTitle = useMemo(() => {
    return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
      month: 'long',
      year: 'numeric',
    }).format(viewDate);
  }, [viewDate, language]);

  const weekdayLabels = useMemo(() => {
    const baseSunday = new Date(2026, 0, 4); // Sunday
    return Array.from({ length: 7 }).map((_, i) => {
      const d = new Date(baseSunday);
      d.setDate(baseSunday.getDate() + i);
      return new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-US', {
        weekday: 'short',
      }).format(d);
    });
  }, [language]);

  const calendarCells = useMemo(() => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const firstDayWeekday = new Date(year, month, 1).getDay(); // 0=Sun
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPrevMonth = new Date(year, month, 0).getDate();

    const cells: Array<{ iso: string; day: number; isCurrentMonth: boolean }> = [];

    for (let i = firstDayWeekday - 1; i >= 0; i--) {
      const day = daysInPrevMonth - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      cells.push({
        iso: toIsoDate(prevYear, prevMonth, day),
        day,
        isCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({
        iso: toIsoDate(year, month, day),
        day,
        isCurrentMonth: true,
      });
    }

    const remaining = (7 - (cells.length % 7)) % 7;
    for (let day = 1; day <= remaining; day++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      cells.push({
        iso: toIsoDate(nextYear, nextMonth, day),
        day,
        isCurrentMonth: false,
      });
    }

    return cells;
  }, [viewDate]);

  const selectedExams = selectedDate ? examsByDate.get(selectedDate) ?? [] : [];

  const goToPrevMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const goToNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setViewDate(new Date(today.getFullYear(), today.getMonth(), 1));
    setSelectedDate(todayIso);
  };

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader
        title={t.calendar.title}
        subtitle={t.calendar.subtitle}
        eyebrow={<Badge tone="primary">{t.calendar.examBadge}</Badge>}
      />

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <Skeleton className="h-96 w-full rounded-[var(--radius-xl)]" />
          <Skeleton className="h-64 w-full rounded-[var(--radius-xl)]" />
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void loadCalendarData()}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
            {/* Monthly Calendar Grid */}
            <section className="flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-semibold text-[var(--text-primary)]">{monthTitle}</h2>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={goToPrevMonth}
                    aria-label={t.calendar.previousMonth}
                    leadingIcon={<ChevronLeft className="h-4 w-4 rtl:rotate-180" />}
                  >
                    <span className="sr-only">{t.calendar.previousMonth}</span>
                  </Button>
                  <Button variant="secondary" size="sm" onClick={goToToday}>
                    {t.calendar.today}
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={goToNextMonth}
                    aria-label={t.calendar.nextMonth}
                    leadingIcon={<ChevronRight className="h-4 w-4 rtl:rotate-180" />}
                  >
                    <span className="sr-only">{t.calendar.nextMonth}</span>
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[var(--text-muted)]">
                {weekdayLabels.map((label) => (
                  <div key={label} className="py-2">
                    {label}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {calendarCells.map((cell) => {
                  const hasExam = examsByDate.has(cell.iso);
                  return (
                    <CalendarDayCell
                      key={cell.iso}
                      dayNumber={cell.day}
                      isCurrentMonth={cell.isCurrentMonth}
                      isSelected={selectedDate === cell.iso}
                      isToday={cell.iso === todayIso}
                      hasExam={hasExam}
                      onClick={() => setSelectedDate(cell.iso)}
                      ariaLabel={cell.iso}
                    />
                  );
                })}
              </div>
            </section>

            {/* Selected Day Details */}
            <ExamDetailPanel selectedDate={selectedDate} exams={selectedExams} />
          </div>

          {/* Upcoming Final Exams List */}
          <section aria-labelledby="upcoming-exams-heading" className="flex flex-col gap-4">
            <h2 id="upcoming-exams-heading" className="bh-section-title">
              {t.calendar.upcomingTitle}
            </h2>

            {upcomingExams.length === 0 ? (
              <EmptyState
                icon={<CalendarDays className="h-6 w-6" aria-hidden="true" />}
                title={t.calendar.noUpcoming}
                description={t.calendar.subtitle}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {upcomingExams.map((exam) => {
                  const dateLabel = formatReadableDate(exam.examDate, language) ?? exam.examDate;
                  const timeLabel = formatExamTimeRange(exam.examTime, exam.endTime);

                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => {
                        const [y, m] = exam.examDate.split('-').map(Number);
                        if (y && m) {
                          setViewDate(new Date(y, m - 1, 1));
                        }
                        setSelectedDate(exam.examDate);
                      }}
                      className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-start shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--accent-primary-border)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {exam.examTitle || exam.subjectName}
                          </span>
                          {exam.examTitle && (
                            <span className="text-xs font-medium text-[var(--text-secondary)]">
                              {exam.subjectName}
                            </span>
                          )}
                        </div>
                        <Badge tone="primary">{dateLabel}</Badge>
                      </div>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                          <span>
                            {t.calendar.time}: {timeLabel ?? t.calendar.tbd}
                          </span>
                        </span>
                        {exam.location && (
                          <span className="inline-flex items-center gap-1.5">
                            <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                            <span>
                              {t.calendar.location}: {exam.location}
                            </span>
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
