import type { ReactNode } from 'react';
import { AlertTriangle, Inbox } from 'lucide-react';
import { EmptyStateNetworkPattern } from '@/components/illustrations/NetworkPatterns';
import { useLanguage } from '@/i18n';
import { cn } from '@/lib/cn';
import { Button } from './Button';

interface StatePanelProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon,
  action,
  className,
}: StatePanelProps) {
  const { t } = useLanguage();

  return (
    <div
      className={cn(
        'relative overflow-hidden flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-6 py-12 text-center',
        className,
      )}
    >
      <EmptyStateNetworkPattern className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-70" />
      <span className="relative z-10 mb-3 inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--bg-surface-subtle)] text-[var(--text-muted)]">
        {icon ?? <Inbox className="h-6 w-6" aria-hidden="true" />}
      </span>
      <h3 className="relative z-10 text-base font-semibold text-[var(--text-primary)]">
        {title ?? t.states.emptyTitle}
      </h3>
      <p className="relative z-10 mt-1 max-w-md text-sm text-[var(--text-secondary)]">
        {description ?? t.states.emptyDescription}
      </p>
      {action && <div className="relative z-10 mt-5">{action}</div>}
    </div>
  );
}

interface ErrorStateProps extends StatePanelProps {
  onRetry?: () => void;
}

export function ErrorState({
  title,
  description,
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const { t } = useLanguage();

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-[var(--radius-xl)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-6 py-10 text-center',
        className,
      )}
    >
      <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-lg)] bg-white/80 text-[var(--status-danger-text)]">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <h3 className="text-base font-semibold text-[var(--status-danger-text)]">
        {title ?? t.states.errorTitle}
      </h3>
      <p className="mt-1 max-w-md text-sm text-[var(--status-danger-text)]/90">
        {description ?? t.states.errorDescription}
      </p>
      {(onRetry || action) && (
        <div className="mt-5">
          {action ?? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              {t.actions.retry}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
