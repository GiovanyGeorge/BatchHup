import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarDays, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { SearchInput } from '@/components/ui/Input';
import { useLanguage } from '@/i18n';

interface HeroSectionProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  onSearchSubmit?: () => void;
}

export function HeroSection({
  searchValue,
  onSearchChange,
  onSearchClear,
  onSearchSubmit,
}: HeroSectionProps) {
  const { language, t } = useLanguage();
  const isRtl = language === 'ar';

  const overlayGradient = isRtl
    ? 'linear-gradient(265deg, rgba(8, 22, 58, 0.92) 0%, rgba(12, 30, 74, 0.76) 50%, rgba(10, 26, 66, 0.34) 100%)'
    : 'linear-gradient(95deg, rgba(8, 22, 58, 0.92) 0%, rgba(12, 30, 74, 0.76) 50%, rgba(10, 26, 66, 0.34) 100%)';

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="relative w-full overflow-hidden rounded-[var(--radius-xl)] border border-white/15 bg-[#0a1a42] text-white shadow-[var(--shadow-md)]"
    >
      {/* Optimized Hero Background Image */}
      <img
        src="/images/batchhub-hero.png"
        alt=""
        aria-hidden="true"
        decoding="async"
        fetchPriority="high"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[72%_center] rtl:object-[28%_center] rtl:-scale-x-100"
      />

      {/* Subtle Navy Readability Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: overlayGradient }}
      />

      {/* Content & Prominent Search */}
      <div className="relative z-10 flex min-h-[21rem] flex-col justify-center gap-5 p-6 sm:min-h-[23rem] sm:p-10 lg:min-h-[26rem] lg:p-14 xl:p-16">
        <div className="flex max-w-2xl flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-[#e2ebff] backdrop-blur-sm">
              <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.home.heroEyebrow}</span>
            </span>
          </div>

          <div className="flex flex-col gap-3.5">
            <h1 className="bh-display max-w-2xl text-white">
              {t.home.heroTitle}
            </h1>
            <p className="max-w-2xl text-base sm:text-lg text-[#d6e1fb]">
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
            <div className="flex-1 text-[var(--text-primary)]">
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
              className="sm:shrink-0 shadow-sm"
              trailingIcon={<ArrowRight className="h-4 w-4 rtl:rotate-180" />}
            >
              {t.actions.search}
            </Button>
          </form>

          <div className="flex flex-wrap items-center gap-3 pt-1 text-sm">
            <Link
              to="/calendar"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-sm)] border border-white/25 bg-white/12 px-3.5 py-2 font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20 focus-visible:outline-white"
            >
              <CalendarDays className="h-4 w-4 text-[#a9c3ff]" aria-hidden="true" />
              <span>{t.nav.calendar}</span>
            </Link>
            <Link
              to="/about"
              className="inline-flex items-center gap-1.5 px-2.5 py-2 font-medium text-[#d6e1fb] transition-colors hover:text-white focus-visible:outline-white"
            >
              <span>{t.nav.about}</span>
            </Link>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
