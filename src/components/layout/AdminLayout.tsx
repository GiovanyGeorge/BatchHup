import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  FolderOpen,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { useAuth } from '@/services/auth/AuthContext';

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const { t } = useLanguage();
  const { profile, isSuperAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const adminNav = [
    { to: '/admin', label: t.admin.overview, icon: LayoutDashboard, end: true, superOnly: false },
    { to: '/admin/subjects', label: t.admin.subjects, icon: BookOpen, superOnly: false },
    { to: '/admin/resources', label: t.admin.resources, icon: FolderOpen, superOnly: false },
    { to: '/admin/exams', label: t.admin.exams, icon: CalendarDays, superOnly: false },
    { to: '/admin/announcements', label: t.admin.announcements, icon: Megaphone, superOnly: false },
    { to: '/admin/users', label: t.admin.admins, icon: Users, superOnly: true },
  ].filter((item) => !item.superOnly || isSuperAdmin);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="flex min-h-dvh bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside
        className="relative hidden w-64 shrink-0 flex-col border-e border-white/10 bg-[#192857] text-white lg:flex"
        style={{
          backgroundImage:
            "linear-gradient(rgba(3, 15, 45, 0.35), rgba(3, 15, 45, 0.35)), url('/images/batchhub-sidebar-tech-bg.png')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] border border-white/25 bg-white/15 text-white">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col">
            <span className="text-sm font-bold leading-tight text-white">{t.brand.name}</span>
            <span className="text-[11px] text-[#b8c7f3]">{t.admin.title}</span>
          </div>
        </div>

        <nav aria-label={t.nav.adminNav} className="flex flex-1 flex-col gap-1 p-3">
          {adminNav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'flex min-h-10 items-center gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium transition-all duration-150 focus-visible:outline-white',
                  isActive
                    ? 'bg-white/20 text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.22)]'
                    : 'text-[#d4defa] hover:bg-white/10 hover:text-white',
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="flex flex-col gap-2 border-t border-white/10 p-3">
          {profile && (
            <div className="flex flex-col gap-1.5 rounded-[var(--radius-md)] border border-white/10 bg-white/10 p-2.5">
              <span className="truncate text-xs font-medium text-white">
                {profile.email}
              </span>
              <div>
                <Badge
                  tone={isSuperAdmin ? 'primary' : 'neutral'}
                  className={isSuperAdmin ? 'bg-white/20 text-white border-white/25' : 'bg-white/10 text-[#e2e8fa] border-white/15'}
                >
                  {isSuperAdmin ? t.admin.roleSuperAdmin : t.admin.roleAdmin}
                </Badge>
              </div>
            </div>
          )}

          <Link
            to="/"
            className="flex min-h-10 items-center gap-2 rounded-[var(--radius-md)] px-3 text-sm font-medium text-[#d4defa] transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-white"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            <span>{t.nav.backToPortal}</span>
          </Link>

          <Button
            variant="tertiary"
            size="sm"
            onClick={() => void handleSignOut()}
            leadingIcon={<LogOut className="h-4 w-4" />}
            className="justify-start px-3 text-[#d4defa] hover:bg-white/10 hover:text-white focus-visible:outline-white"
          >
            {t.admin.signOut}
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Royal Blue Glassmorphism Admin Navbar */}
        <div className="sticky top-2 sm:top-3 z-30 px-4 sm:px-6 lg:px-8 pt-2 sm:pt-3">
          <header className="bh-glass-nav rounded-[var(--radius-xl)] text-[var(--nav-text)] transition-shadow duration-200">
            <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-5">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSidebarOpen((prev) => !prev)}
                  aria-expanded={sidebarOpen}
                  aria-label={sidebarOpen ? t.nav.menuClose : t.nav.menuOpen}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] border border-[var(--nav-border)] bg-[var(--nav-surface-hover)] text-[var(--nav-text)] hover:bg-[var(--nav-surface-active)] lg:hidden cursor-pointer focus-visible:outline-white"
                >
                  {sidebarOpen ? (
                    <X className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Menu className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
                <span className="font-semibold text-sm sm:text-base text-[var(--nav-text)]">
                  {t.admin.title}
                </span>
              </div>

              <div className="flex items-center gap-2.5">
                <LanguageSwitcher variant="onNav" />
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--nav-border)] bg-[var(--nav-surface-hover)] px-3 text-sm font-medium text-[var(--nav-text)] transition-colors hover:bg-[var(--nav-surface-active)] lg:hidden cursor-pointer focus-visible:outline-white"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  <span className="hidden sm:inline">{t.admin.signOut}</span>
                </button>
              </div>
            </div>

            {sidebarOpen && (
              <nav
                aria-label={t.nav.adminNav}
                className="bh-glass-nav-drawer rounded-b-[var(--radius-xl)] border-t border-[var(--nav-border)] p-3 lg:hidden"
              >
                <div className="flex flex-col gap-1">
                  {adminNav.map(({ to, label, icon: Icon, end }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        cn(
                          'flex min-h-10 items-center gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-[var(--nav-surface-active)] text-[var(--nav-text)] shadow-[inset_0_0_0_1px_var(--nav-border)]'
                            : 'text-[var(--nav-text-muted)] hover:bg-[var(--nav-surface-hover)] hover:text-[var(--nav-text)]',
                        )
                      }
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                  <Link
                    to="/"
                    onClick={() => setSidebarOpen(false)}
                    className="mt-1 flex min-h-10 items-center gap-2 border-t border-[var(--nav-border)] px-3 pt-2 text-sm font-medium text-[var(--nav-text-muted)] hover:text-[var(--nav-text)]"
                  >
                    <ArrowLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                    <span>{t.nav.backToPortal}</span>
                  </Link>
                </div>
              </nav>
            )}
          </header>
        </div>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
