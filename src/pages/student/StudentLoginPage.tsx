import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { AlertCircle, BookOpen, CheckCircle2, Lock, Mail, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/Input';
import { useLanguage } from '@/i18n';
import { useAuth } from '@/services/auth/AuthContext';

type AuthMode = 'login' | 'register' | 'reset';

export function StudentLoginPage() {
  const { t } = useLanguage();
  const {
    isStudent,
    isLoading,
    isAuthConfigured,
    studentSignIn,
    studentSignUp,
    studentResetPassword,
  } = useAuth();
  const location = useLocation();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/my-notes';

  if (!isLoading && isStudent) {
    return <Navigate to={redirectTo} replace />;
  }

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg(t.studentAuth.emailPlaceholder);
      return;
    }

    if (mode === 'reset') {
      setSubmitting(true);
      const { error } = await studentResetPassword(cleanEmail);
      setSubmitting(false);
      if (error) {
        setErrorMsg(error);
      } else {
        setInfoMsg(t.studentAuth.resetSentMessage);
      }
      return;
    }

    if (password.length < 6) {
      setErrorMsg(t.studentAuth.passwordMinLength);
      return;
    }

    setSubmitting(true);
    if (mode === 'register') {
      const res = await studentSignUp({
        email: cleanEmail,
        password,
        displayName,
      });
      setSubmitting(false);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.requiresEmailConfirmation) {
        setInfoMsg(t.studentAuth.confirmEmailNotice);
      }
      return;
    }

    const { error } = await studentSignIn(cleanEmail, password);
    setSubmitting(false);
    if (error) {
      setErrorMsg(error);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6 sm:py-10">
      <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-sm)] sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary)]">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
          </span>
          <h1 className="text-xl font-bold text-[var(--text-primary)]">
            {t.studentAuth.loginTitle}
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            {t.studentAuth.loginSubtitle}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-1.5 rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] p-1">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`min-h-9 rounded-[var(--radius-sm)] text-sm font-medium transition-colors cursor-pointer ${
              mode === 'login'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.studentAuth.loginTab}
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`min-h-9 rounded-[var(--radius-sm)] text-sm font-medium transition-colors cursor-pointer ${
              mode === 'register'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-xs)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.studentAuth.registerTab}
          </button>
        </div>

        {!isAuthConfigured && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-3 text-sm text-[var(--status-warning-text)]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.studentAuth.notConfigured}</span>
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

        {infoMsg && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--status-success-border)] bg-[var(--status-success-bg)] p-3 text-sm text-[var(--status-success-text)]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
          {mode === 'register' && (
            <TextField
              name="displayName"
              type="text"
              required
              label={t.studentAuth.displayNameLabel}
              placeholder={t.studentAuth.displayNamePlaceholder}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              leadingIcon={<User className="h-4 w-4" />}
            />
          )}

          <TextField
            name="email"
            type="email"
            autoComplete="email"
            required
            label={t.studentAuth.emailLabel}
            placeholder={t.studentAuth.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leadingIcon={<Mail className="h-4 w-4" />}
          />

          {mode !== 'reset' && (
            <TextField
              name="password"
              type="password"
              autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
              required
              label={t.studentAuth.passwordLabel}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leadingIcon={<Lock className="h-4 w-4" />}
            />
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            isLoading={submitting}
            disabled={!isAuthConfigured}
            className="mt-1 w-full"
          >
            {mode === 'login'
              ? t.studentAuth.submitLogin
              : mode === 'register'
                ? t.studentAuth.submitRegister
                : t.studentAuth.submitReset}
          </Button>
        </form>

        <div className="mt-4 flex justify-center">
          {mode !== 'reset' ? (
            <button
              type="button"
              onClick={() => switchMode('reset')}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {t.studentAuth.forgotPasswordLink}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
            >
              {t.studentAuth.backToLogin}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
