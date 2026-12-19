import { Link } from 'react-router-dom';
import { BookMarked } from 'lucide-react';
import { useLanguage } from '@/i18n';

export function Footer() {
  const { t } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="relative overflow-hidden border-t border-white/15 bg-[#192857] text-white">
      {/* Subtle networking-inspired decorative grid & nodes */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
        preserveAspectRatio="xMidYMid slice"
        viewBox="0 0 1200 260"
        fill="none"
      >
        <defs>
          <pattern id="bh-footer-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" stroke="currentColor" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="1200" height="260" fill="url(#bh-footer-grid)" />
        <path
          d="M90 190 L220 120 L380 155 L560 75 L760 130 L940 60 L1110 140"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="4 6"
        />
        <circle cx="90" cy="190" r="3.5" fill="currentColor" />
        <circle cx="220" cy="120" r="4" fill="currentColor" />
        <circle cx="380" cy="155" r="3" fill="currentColor" />
        <circle cx="560" cy="75" r="4.5" fill="currentColor" />
        <circle cx="760" cy="130" r="3.5" fill="currentColor" />
        <circle cx="940" cy="60" r="4" fill="currentColor" />
        <circle cx="1110" cy="140" r="3.5" fill="currentColor" />
      </svg>

      <div className="relative bh-container py-10 sm:py-12">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          {/* Brand */}
          <div className="flex flex-col gap-3 max-w-md">
            <Link
              to="/"
              className="inline-flex w-fit items-center gap-2.5 text-lg font-bold tracking-tight text-white focus-visible:outline-white"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-white/25 bg-white/10 text-white">
                <BookMarked className="h-5 w-5" aria-hidden="true" />
              </span>
              <span>{t.brand.name}</span>
            </Link>
            <p className="text-sm leading-relaxed text-[#cbd5f5]">
              {t.footer.description}
            </p>
          </div>

          {/* Quick Links */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9bb0f0]">
              {t.footer.quickLinksTitle}
            </h2>
            <nav aria-label={t.footer.quickLinksTitle} className="flex flex-col gap-2 text-sm">
              <Link to="/" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.nav.home}
              </Link>
              <Link to="/#home-subjects-heading" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.footer.subjects}
              </Link>
              <Link to="/announcements" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.nav.announcements}
              </Link>
              <Link to="/calendar" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.footer.finalExamCalendar}
              </Link>
              <Link to="/about" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.nav.about}
              </Link>
            </nav>
          </div>

          {/* Academic */}
          <div className="flex flex-col gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9bb0f0]">
              {t.footer.academicTitle}
            </h2>
            <nav aria-label={t.footer.academicTitle} className="flex flex-col gap-2 text-sm">
              <Link to="/" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.footer.browseSubjects}
              </Link>
              <Link to="/search" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.footer.studyResources}
              </Link>
              <Link to="/calendar" className="w-fit text-[#e2e8fa] transition-colors hover:text-white focus-visible:outline-white">
                {t.footer.finalExamCalendar}
              </Link>
            </nav>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-white/15 pt-5 text-xs text-[#b6c5f2] sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {currentYear} {t.brand.name}. {t.footer.allRightsReserved}
          </p>
          <p>{t.brand.tagline}</p>
        </div>
      </div>
    </footer>
  );
}
