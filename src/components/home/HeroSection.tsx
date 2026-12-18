import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Code2, Cpu, Database, Network, Terminal } from 'lucide-react';
import heroCsItImg from '@/assets/hero-cs-it.jpg';
import { HeroNetworkPattern } from '@/components/illustrations/NetworkPatterns';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { useLanguage } from '@/i18n';

interface HeroSectionProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  onSearchSubmit?: () => void;
}

function HeroFallbackVisual({ altLabel }: { altLabel: string }) {
  return (
    <div
      role="img"
      aria-label={altLabel}
      className="flex aspect-[4/3] lg:aspect-[16/11] w-full flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-6"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-[var(--accent-primary)]">
          <Cpu className="h-5 w-5" aria-hidden="true" />
          <Code2 className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2 text-[var(--text-muted)]">
          <Network className="h-5 w-5" aria-hidden="true" />
          <Database className="h-5 w-5" aria-hidden="true" />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 my-auto py-4">
        <div className="h-24 rounded-[var(--radius-md)] border border-[var(--pastel-blue-border)] bg-[var(--pastel-blue-bg)] p-3 flex items-end">
          <Code2 className="h-5 w-5 text-[var(--pastel-blue-ink)]" aria-hidden="true" />
        </div>
        <div className="h-24 rounded-[var(--radius-md)] border border-[var(--pastel-sage-border)] bg-[var(--pastel-sage-bg)] p-3 flex items-end">
          <Network className="h-5 w-5 text-[var(--pastel-sage-ink)]" aria-hidden="true" />
        </div>
        <div className="h-24 rounded-[var(--radius-md)] border border-[var(--pastel-lavender-border)] bg-[var(--pastel-lavender-bg)] p-3 flex items-end">
          <Cpu className="h-5 w-5 text-[var(--pastel-lavender-ink)]" aria-hidden="true" />
        </div>
        <div className="h-24 rounded-[var(--radius-md)] border border-[var(--pastel-peach-border)] bg-[var(--pastel-peach-bg)] p-3 flex items-end">
          <Database className="h-5 w-5 text-[var(--pastel-peach-ink)]" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function HeroSection({
  searchValue,
  onSearchChange,
  onSearchClear,
  onSearchSubmit,
}: HeroSectionProps) {
  const { t } = useLanguage();
  const [imageError, setImageError] = useState(false);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="bh-digital-grid relative w-full overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-[var(--shadow-sm)]"
    >
      <HeroNetworkPattern className="pointer-events-none absolute inset-x-0 top-0 h-56 w-full opacity-75" />
      <div className="relative z-10 grid items-center gap-8 p-6 sm:p-8 lg:grid-cols-[1.02fr_1.08fr] lg:gap-12 lg:p-12 xl:grid-cols-[1fr_1.15fr] xl:gap-16 xl:p-14">
        {/* Content & Prominent Search Column */}
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.home.heroEyebrow}</span>
            </Badge>
          </div>

          <div className="flex flex-col gap-3.5">
            <h1 className="bh-display max-w-2xl text-[var(--text-primary)]">
              {t.home.heroTitle}
            </h1>
            <p className="max-w-2xl text-base sm:text-lg text-[var(--text-secondary)]">
              {t.home.heroSubtitle}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit?.();
            }}
            className="flex w-full max-w-2xl flex-col gap-2.5 pt-1 sm:flex-row sm:items-center"
          >
            <div className="flex-1">
              <SearchInput
                value={searchValue}
                onChange={(e) => onSearchChange(e.target.value)}
                onClear={onSearchClear}
                placeholder={t.search.placeholder}
                ariaLabel={t.search.label}
                clearLabel={t.actions.clear}
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="sm:shrink-0"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              {t.actions.search}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-[var(--text-secondary)]">
            <Link
              to="/calendar"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] px-3.5 py-2 font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-muted)]"
            >
              <CalendarDays className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              <span>{t.nav.calendar}</span>
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 font-medium text-[var(--text-secondary)] transition-colors hover:text-[var(--text-primary)]"
            >
              <span>{t.nav.about}</span>
            </Link>
          </div>
        </div>

        {/* Prominent CS/IT Editorial Visual Column */}
        <div className="relative w-full">
          <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] shadow-[var(--shadow-xs)]">
            {imageError ? (
              <HeroFallbackVisual altLabel={t.home.heroImageAlt} />
            ) : (
              <img
                src={heroCsItImg}
                alt={t.home.heroImageAlt}
                width={1152}
                height={864}
                decoding="async"
                fetchPriority="high"
                onError={() => setImageError(true)}
                className="block aspect-[4/3] lg:aspect-[16/11] w-full object-cover"
              />
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
