import { Globe } from 'lucide-react';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';

interface LanguageSwitcherProps {
  variant?: 'surface' | 'onNav';
  className?: string;
}

export function LanguageSwitcher({ variant = 'surface', className }: LanguageSwitcherProps) {
  const { language, toggleLanguage, t } = useLanguage();
  const nextLabel = language === 'en' ? t.language.switchToArabic : t.language.switchToEnglish;

  const isOnNav = variant === 'onNav';

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      aria-label={`${t.language.ariaLabel}: ${nextLabel}`}
      className={cn(
        'inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] border px-3.5 text-sm font-medium transition-colors cursor-pointer shrink-0',
        isOnNav
          ? 'border-[var(--nav-border)] bg-[var(--nav-surface-hover)] text-[var(--nav-text)] hover:bg-[var(--nav-surface-active)] focus-visible:outline-white'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)]',
        className,
      )}
    >
      <Globe
        className={cn('h-4 w-4', isOnNav ? 'text-[var(--nav-text)]' : 'text-[var(--accent-primary)]')}
        aria-hidden="true"
      />
      <span>{nextLabel}</span>
    </button>
  );
}
