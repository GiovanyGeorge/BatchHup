import { useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  BookMarked,
  CalendarDays,
  Home,
  Info,
  LogIn,
  Menu,
  NotebookPen,
  Search,
  UserCircle2,
  X,
} from 'lucide-react';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { useAuth } from '@/services/auth/AuthContext';

interface PublicLayoutProps {
  children: ReactNode;
}

export function PublicLayout({ children }: PublicLayoutProps) {
  const { t } = useLanguage();
  const { isStudent, studentProfile } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { to: '/', label: t.nav.home, icon: Home, end: true },
    { to: '/calendar', label: t.nav.calendar, icon: CalendarDays },
    { to: '/search', label: t.nav.search, icon: Search },
    { to: '/my-notes', label: t.nav.myNotes, icon: NotebookPen },
    { to: '/about', label: t.nav.about, icon: Info },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="sticky top-2 sm:top-3 z-30 bh-container">
        <header className="bh-glass-nav rounded-[var(--radius-xl)] text-[var(--nav-text)] transition-shadow duration-200">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[var(--nav-text)] focus-visible:outline-white shrink-0"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--nav-border)] bg-[var(--nav-surface-hover)] text-[var(--nav-text)] transition-transform duration-150 hover:scale-[1.03]">
                <BookMarked className="h-5 w-5 text-[var(--nav-text)]" aria-hidden="true" />
              </span>
              <span>{t.brand.name}</span>
            </Link>

            <nav
              aria-label={t.nav.primaryNav}
              className="hidden lg:flex items-center gap-1.5"
            >
              {navItems.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] px-3.5 py-2 text-sm font-medium transition-all duration-150 focus-visible:outline-white',
                      isActive
                        ? 'bg-[var(--nav-surface-active)] text-[var(--nav-text)] shadow-[inset_0_0_0_1px_var(--nav-border)]'
                        : 'text-[var(--nav-text-muted)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-text)]',
                    )
                  }
                >
                  <Icon className="h-4 w-4 text-[var(--nav-text)]" aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              {isStudent && studentProfile ? (
                <Link
                  to="/student/profile"
                  className="hidden sm:inline-flex min-h-9 max-w-44 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--nav-border)] bg-[var(--nav-surface-hover)] px-3 text-sm font-medium text-[var(--nav-text)] transition-colors duration-150 hover:bg-[var(--nav-surface-active)] focus-visible:outline-white"
                >
                  <UserCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{studentProfile.displayName}</span>
                </Link>
              ) : (
                <Link
                  to="/student/login"
                  className="hidden sm:inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--nav-border)] bg-[var(--nav-surface-hover)] px-3 text-sm font-medium text-[var(--nav-text)] transition-colors duration-150 hover:bg-[var(--nav-surface-active)] focus-visible:outline-white"
                >
                  <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.studentSignIn}</span>
                </Link>
              )}

              <LanguageSwitcher variant="onNav" />

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? t.nav.menuClose : t.nav.menuOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--nav-border)] bg-[var(--nav-surface-hover)] text-[var(--nav-text)] transition-colors duration-150 hover:bg-[var(--nav-surface-active)] lg:hidden cursor-pointer focus-visible:outline-white"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5 text-[var(--nav-text)]" aria-hidden="true" />
                ) : (
                  <Menu className="h-5 w-5 text-[var(--nav-text)]" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav
              aria-label={t.nav.primaryNav}
              className="bh-glass-nav-drawer rounded-b-[var(--radius-xl)] border-t border-[var(--nav-border)] lg:hidden"
            >
              <div className="flex flex-col gap-1.5 p-3">
                {navItems.map(({ to, label, icon: Icon, end }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    onClick={() => setMobileMenuOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        'flex min-h-11 items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-medium transition-colors focus-visible:outline-white',
                        isActive
                          ? 'bg-[var(--nav-surface-active)] text-[var(--nav-text)] shadow-[inset_0_0_0_1px_var(--nav-border)]'
                          : 'text-[var(--nav-text-muted)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-text)]',
                      )
                    }
                  >
                    <Icon className="h-4 w-4 text-[var(--nav-text)]" aria-hidden="true" />
                    <span>{label}</span>
                  </NavLink>
                ))}

                <div className="mt-1 border-t border-[var(--nav-border)] pt-2">
                  {isStudent && studentProfile ? (
                    <Link
                      to="/student/profile"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-medium text-[var(--nav-text)] hover:bg-[var(--nav-surface-hover)]"
                    >
                      <UserCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>{studentProfile.displayName}</span>
                    </Link>
                  ) : (
                    <Link
                      to="/student/login"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-11 items-center gap-3 rounded-[var(--radius-md)] px-3.5 text-sm font-medium text-[var(--nav-text)] hover:bg-[var(--nav-surface-hover)]"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      <span>{t.nav.studentSignIn}</span>
                    </Link>
                  )}
                </div>
              </div>
            </nav>
          )}
        </header>
      </div>

      <main className="flex-1 py-8 sm:py-10">
        <div className="bh-container">{children}</div>
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] py-6">
        <div className="bh-container flex flex-col gap-2 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>{t.footer.note}</p>
          <p>{t.brand.tagline}</p>
        </div>
      </footer>
    </div>
  );
}
