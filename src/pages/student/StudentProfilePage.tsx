import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, NotebookPen, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { useToast } from '@/components/ui/Toast';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/services/auth/AuthContext';

export function StudentProfilePage() {
  const { t } = useLanguage();
  const { user, studentProfile, updateStudentDisplayName, signOut } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(studentProfile?.displayName ?? '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (studentProfile?.displayName) {
      setDisplayName(studentProfile.displayName);
    }
  }, [studentProfile?.displayName]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const { error } = await updateStudentDisplayName(displayName);
    setSaving(false);

    if (error) {
      showToast(error, 'error');
    } else {
      showToast(t.studentAuth.profileSaved, 'success');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <PageHeader
        title={t.studentAuth.profileTitle}
        subtitle={t.studentAuth.profileSubtitle}
        actions={
          <Link to="/my-notes">
            <Button variant="secondary" leadingIcon={<NotebookPen className="h-4 w-4" />}>
              {t.studentAuth.goToMyNotes}
            </Button>
          </Link>
        }
      />

      <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-xs)]">
        <form onSubmit={(e) => void handleSave(e)} className="flex flex-col gap-4">
          <TextField
            label={t.studentAuth.emailLabel}
            value={user?.email ?? ''}
            disabled
          />

          <TextField
            label={t.studentAuth.displayNameLabel}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            required
            leadingIcon={<User className="h-4 w-4" />}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <Button
              variant="tertiary"
              onClick={() => void handleSignOut()}
              leadingIcon={<LogOut className="h-4 w-4" />}
              className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-bg)]"
            >
              {t.studentAuth.signOut}
            </Button>

            <Button type="submit" variant="primary" isLoading={saving}>
              {saving ? t.actions.saving : t.actions.save}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
