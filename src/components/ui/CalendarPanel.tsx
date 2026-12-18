import { CalendarDays, Clock, MapPin } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { formatExamTimeRange, formatReadableDate } from '@/lib/date';
import { Badge } from './Badge';

export interface CalendarDayCellProps {
  dayNumber: number;
  isCurrentMonth?: boolean;
  isSelected?: boolean;
  hasExam?: boolean;
  isToday?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export function CalendarDayCell({
  dayNumber,
  isCurrentMonth = true,
  isSelected = false,
  hasExam = false,
  isToday = false,
  onClick,
  ariaLabel,
}: CalendarDayCellProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      className={cn(
        'relative flex min-h-12 flex-col items-center justify-center rounded-[var(--radius-md)] border text-sm font-medium transition-colors cursor-pointer',
        !isCurrentMonth && 'opacity-40',
        isSelected
          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--text-inverse)]'
          : hasExam
            ? 'border-[var(--accent-primary-border)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] hover:border-[var(--accent-primary)]'
            : isToday
              ? 'border-[var(--border-strong)] bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
              : 'border-transparent bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)]',
      )}
    >
      <span>{dayNumber}</span>
      {hasExam && (
        <span
          aria-hidden="true"
          className={cn(
            'mt-0.5 h-1.5 w-1.5 rounded-full',
            isSelected ? 'bg-white' : 'bg-[var(--accent-primary)]',
          )}
        />
      )}
    </button>
  );
}

export interface ExamDetailItem {
  id: string;
  subjectName: string;
  examTitle?: string | null;
  examDate: string;
  examTime?: string | null;
  endTime?: string | null;
  location?: string | null;
}

interface ExamDetailPanelProps {
  selectedDate: string | null;
  exams: ExamDetailItem[];
  className?: string;
}

export function ExamDetailPanel({
  selectedDate,
  exams,
  className,
}: ExamDetailPanelProps) {
  const { language, t } = useLanguage();
  const formattedDate = formatReadableDate(selectedDate, language);

  return (
    <section
      aria-live="polite"
      className={cn(
        'flex flex-col gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 shadow-[var(--shadow-xs)]',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
          <h3 className="font-semibold text-[var(--text-primary)]">
            {formattedDate ?? t.calendar.title}
          </h3>
        </div>
        <Badge tone="primary">{t.calendar.examBadge}</Badge>
      </div>

      {!selectedDate ? (
        <p className="text-sm text-[var(--text-secondary)]">{t.calendar.selectDayHint}</p>
      ) : exams.length === 0 ? (
        <p className="text-sm text-[var(--text-secondary)]">{t.calendar.noExamsOnDay}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {exams.map((exam) => {
            const timeDisplay = formatExamTimeRange(exam.examTime, exam.endTime);
            return (
              <li
                key={exam.id}
                className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-3.5"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold text-[var(--text-primary)]">
                    {exam.examTitle || exam.subjectName}
                  </span>
                  {exam.examTitle && (
                    <span className="text-xs font-medium text-[var(--text-secondary)]">
                      {exam.subjectName}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" aria-hidden="true" />
                    <span>
                      {t.calendar.time}: {timeDisplay ?? t.calendar.tbd}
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
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
