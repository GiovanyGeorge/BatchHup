import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AlertCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/services/auth/AuthContext';

export function AdminLoginPage() {
  const { t } = useLanguage();
  const { isAdmin, isLoading, isAuthConfigured, signIn } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/admin';

  if (!isLoading && isAdmin) {
    return <Navigate to={redirectTo} replace />;
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg(t.admin.login.invalidCredentials);
      return;
    }

    setSubmitting(true);
    const { error } = await signIn(trimmedEmail, password);
    setSubmitting(false);

    if (error) {
      setErrorMsg(error);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-8 sm:py-12">
      <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            {t.admin.login.title}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {t.admin.login.subtitle}
          </p>
        </div>

        {!isAuthConfigured && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-sm text-[var(--status-warning-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.admin.login.notConfigured}</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] p-3 text-sm text-[var(--status-danger-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          <TextField
            name="email"
            type="email"
            autoComplete="email"
            required
            label={t.admin.login.emailLabel}
            placeholder={t.admin.login.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leadingIcon={<Mail className="h-4 w-4" />}
          />

          <TextField
            name="password"
            type="password"
            autoComplete="current-password"
            required
            label={t.admin.login.passwordLabel}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leadingIcon={<Lock className="h-4 w-4" />}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={submitting}
            disabled={!isAuthConfigured}
            className="mt-1 w-full"
          >
            {submitting ? t.admin.login.signingIn : t.admin.login.submit}
          </Button>
        </form>

        <p className="mt-5 border-t border-[var(--border-subtle)] pt-4 text-center text-xs text-[var(--text-muted)]">
          {t.admin.login.restrictedNote}
        </p>
      </div>
    </div>
  );
}
