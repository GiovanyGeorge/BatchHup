import { BookOpen, CalendarDays, FolderKanban, ShieldCheck } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLanguage } from '@/i18n';

export function AboutPage() {
  const { t } = useLanguage();

  const sections = [
    {
      icon: BookOpen,
      title: t.about.purposeTitle,
      body: t.about.purposeBody,
      toneClass: 'bg-[var(--pastel-blue-bg)] text-[var(--pastel-blue-ink)]',
    },
    {
      icon: FolderKanban,
      title: t.about.structureTitle,
      body: t.about.structureBody,
      toneClass: 'bg-[var(--pastel-sage-bg)] text-[var(--pastel-sage-ink)]',
    },
    {
      icon: CalendarDays,
      title: t.about.calendarTitle,
      body: t.about.calendarBody,
      toneClass: 'bg-[var(--pastel-lavender-bg)] text-[var(--pastel-lavender-ink)]',
    },
    {
      icon: ShieldCheck,
      title: t.about.accessTitle,
      body: t.about.accessBody,
      toneClass: 'bg-[var(--pastel-peach-bg)] text-[var(--pastel-peach-ink)]',
    },
  ];

  return (
    <div className="flex w-full flex-col gap-8">
      <PageHeader title={t.about.title} subtitle={t.about.subtitle} />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {sections.map(({ icon: Icon, title, body, toneClass }) => (
          <article
            key={title}
            className="flex flex-col gap-3 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)]"
          >
            <span
              className={`inline-flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] ${toneClass}`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {body}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
