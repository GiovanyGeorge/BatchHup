import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Lock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/services/auth/AuthContext';

export function StudentResetPasswordPage() {
  const { t } = useLanguage();
  const { isAuthConfigured, updateStudentPassword } = useAuth();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    if (password.length < 6) {
      setErrorMsg(t.studentAuth.passwordMinLength);
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg(t.studentAuth.passwordMismatch);
      return;
    }

    setSubmitting(true);
    const { error } = await updateStudentPassword(password);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
    } else {
      setDone(true);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8">
      <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
        <h1 className="text-xl font-bold text-[var(--text-primary)] mb-2">
          {t.studentAuth.resetTab}
        </h1>

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {done ? (
          <div className="flex flex-col gap-4">
            <div
              role="status"
              className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-sm text-[var(--status-success-text)]"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.studentAuth.passwordUpdated}</span>
            </div>
            <Link to="/my-notes">
              <Button variant="primary" className="w-full">
                {t.studentAuth.goToMyNotes}
              </Button>
            </Link>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
            <TextField
              name="newPassword"
              type="password"
              required
              label={t.studentAuth.newPasswordLabel}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leadingIcon={<Lock className="h-4 w-4" />}
            />
            <TextField
              name="confirmPassword"
              type="password"
              required
              label={t.studentAuth.confirmPasswordLabel}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              leadingIcon={<Lock className="h-4 w-4" />}
            />
            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={submitting}
              disabled={!isAuthConfigured}
            >
              {t.studentAuth.submitUpdatePassword}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
