import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Info, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StatePanels';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import { validateAdminInviteInput } from '@/lib/validation';
import { useAuth } from '@/services/auth/AuthContext';
import { adminDataClient } from '@/services/data';
import { getSupabaseClient } from '@/services/supabase/client';
import type { AdminProfile, AdminRole } from '@/types/domain';

export function AdminUsersPage() {
  const { t } = useLanguage();
  const { profile: currentProfile, session } = useAuth();
  const { showToast } = useToast();

  const [profiles, setProfiles] = useState<AdminProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<AdminRole>('admin');
  const [inviteErrors, setInviteErrors] = useState<Record<string, string>>({});
  const [inviting, setInviting] = useState(false);

  const loadProfiles = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const rows = await adminDataClient.listAdminProfiles();
      setProfiles(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.states.errorDescription);
    } finally {
      setIsLoading(false);
    }
  }, [t.states.errorDescription]);

  useEffect(() => {
    void loadProfiles();
  }, [loadProfiles]);

  const activeSuperAdminCount = useMemo(
    () => profiles.filter((p) => p.role === 'super_admin' && p.isActive).length,
    [profiles],
  );

  const isLastActiveSuperAdmin = (target: AdminProfile): boolean =>
    target.role === 'super_admin' && target.isActive && activeSuperAdminCount <= 1;

  const handleRoleChange = async (target: AdminProfile, nextRole: AdminRole) => {
    if (target.role === nextRole) return;
    if (isLastActiveSuperAdmin(target) && nextRole !== 'super_admin') {
      showToast(t.admin.usersPage.lastSuperAdminError, 'error');
      return;
    }

    try {
      await adminDataClient.updateAdminProfile(target.id, { role: nextRole });
      showToast(t.admin.usersPage.profileUpdated, 'success');
      await loadProfiles();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    }
  };

  const handleToggleActive = async (target: AdminProfile) => {
    const nextActive = !target.isActive;
    if (!nextActive && isLastActiveSuperAdmin(target)) {
      showToast(t.admin.usersPage.lastSuperAdminError, 'error');
      return;
    }

    try {
      await adminDataClient.updateAdminProfile(target.id, { isActive: nextActive });
      showToast(t.admin.usersPage.profileUpdated, 'success');
      await loadProfiles();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    }
  };

  const handleInviteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validated = validateAdminInviteInput({
      email: inviteEmail,
      role: inviteRole,
    });
    if (!validated.ok || !validated.data) {
      setInviteErrors(validated.errors);
      return;
    }

    let accessToken = session?.access_token ?? '';
    const supabase = getSupabaseClient();
    if (supabase) {
      const { data: freshSession } = await supabase.auth.getSession();
      if (freshSession.session?.access_token) {
        accessToken = freshSession.session.access_token;
      }
    }

    if (!accessToken) {
      showToast(t.admin.login.notConfigured, 'error');
      return;
    }

    setInviting(true);
    setInviteErrors({});
    try {
      const response = await fetch('/api/admin/invite', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(validated.data),
      });

      const rawText = await response.text();
      let parsedError: string | undefined;
      try {
        const json = JSON.parse(rawText) as { error?: string };
        parsedError = json.error;
      } catch {
        // Non-JSON response (e.g. 404 on local Vite dev or Vercel crash page)
      }
      if (!response.ok) {
        const detail =
          parsedError ||
          (response.status === 404
            ? 'Invitation endpoint (/api/admin/invite) is not available here. Deploy to Vercel with SUPABASE_SERVICE_ROLE_KEY or run `vercel dev`.'
            : `Request failed (HTTP ${response.status}).`);
        throw new Error(detail);
      }

      setInviteOpen(false);
      setInviteEmail('');
      setInviteRole('admin');
      showToast(t.admin.usersPage.inviteSent, 'success');
      await loadProfiles();
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.states.errorDescription, 'error');
    } finally {
      setInviting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={t.admin.usersPage.title}
        subtitle={t.admin.usersPage.subtitle}
        eyebrow={<Badge tone="primary">{t.admin.roleSuperAdmin}</Badge>}
        actions={
          <Button
            variant="primary"
            onClick={() => setInviteOpen(true)}
            leadingIcon={<UserPlus className="h-4 w-4" />}
          >
            {t.admin.usersPage.inviteNew}
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-[var(--radius-lg)] border border-[var(--status-info-border)] bg-[var(--status-info-bg)] px-4 py-3 text-xs sm:text-sm text-[var(--status-info-text)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{t.admin.usersPage.inviteNote}</span>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-[var(--radius-lg)]" />
          ))}
        </div>
      ) : error ? (
        <ErrorState
          title={t.states.errorTitle}
          description={error}
          onRetry={() => void loadProfiles()}
        />
      ) : profiles.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" aria-hidden="true" />}
          title={t.admin.usersPage.emptyTitle}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {profiles.map((item) => {
            const isSelf = currentProfile?.id === item.id;
            const protectedLastSuper = isLastActiveSuperAdmin(item);

            return (
              <article
                key={item.id}
                className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-[var(--shadow-xs)] md:flex-row md:items-center md:justify-between"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-[var(--text-primary)] truncate">
                        {item.email}
                      </span>
                      {isSelf && <Badge tone="primary">{t.admin.usersPage.youBadge}</Badge>}
                      <Badge tone={item.isActive ? 'success' : 'danger'}>
                        {item.isActive
                          ? t.admin.usersPage.active
                          : t.admin.usersPage.disabled}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <select
                    aria-label={`${t.admin.usersPage.role} ${item.email}`}
                    value={item.role}
                    disabled={protectedLastSuper}
                    onChange={(e) => void handleRoleChange(item, e.target.value as AdminRole)}
                    className="min-h-9 rounded-[var(--radius-sm)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm disabled:opacity-60"
                  >
                    <option value="admin">{t.admin.roleAdmin}</option>
                    <option value="super_admin">{t.admin.roleSuperAdmin}</option>
                  </select>

                  <Button
                    variant={item.isActive ? 'secondary' : 'primary'}
                    size="sm"
                    disabled={protectedLastSuper && item.isActive}
                    onClick={() => void handleToggleActive(item)}
                  >
                    {item.isActive
                      ? t.admin.usersPage.deactivate
                      : t.admin.usersPage.activate}
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title={t.admin.usersPage.inviteTitle}
      >
        <form onSubmit={(e) => void handleInviteSubmit(e)} className="flex flex-col gap-4">
          <TextField
            label={t.admin.usersPage.email}
            type="email"
            required
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            error={inviteErrors.email}
          />

          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium text-[var(--text-primary)]">
              {t.admin.usersPage.role}
            </label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as AdminRole)}
              className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 text-sm"
            >
              <option value="admin">{t.admin.roleAdmin}</option>
              <option value="super_admin">{t.admin.roleSuperAdmin}</option>
            </select>
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              {t.actions.cancel}
            </Button>
            <Button type="submit" variant="primary" isLoading={inviting}>
              {t.admin.usersPage.inviteNew}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
