import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  leadingIcon?: ReactNode;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  { label, hint, error, leadingIcon, id, className, ...props },
  ref,
) {
  const inputId = id ?? props.name;

  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[var(--text-primary)]"
        >
          {label}
        </label>
      )}
      <div className="relative flex items-center">
        {leadingIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute start-3.5 text-[var(--text-muted)] inline-flex"
          >
            {leadingIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : undefined}
          className={cn(
            'w-full min-h-11 rounded-[var(--radius-md)] border bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150',
            leadingIcon ? 'ps-10 pe-3.5' : 'px-3.5',
            error
              ? 'border-[var(--status-danger-solid)] focus:border-[var(--status-danger-solid)]'
              : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)]',
            className,
          )}
          {...props}
        />
      </div>
      {error && (
        <p role="alert" className="text-xs text-[var(--status-danger-text)]">
          {error}
        </p>
      )}
      {!error && hint && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
});

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  ariaLabel: string;
  clearLabel?: string;
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  { ariaLabel, clearLabel = 'Clear', value, onClear, className, ...props },
  ref,
) {
  const hasValue = typeof value === 'string' && value.length > 0;

  return (
    <div className="relative flex items-center w-full">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute start-4 h-4 w-4 text-[var(--text-muted)]"
      />
      <input
        ref={ref}
        type="search"
        aria-label={ariaLabel}
        value={value}
        className={cn(
          'w-full min-h-12 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] ps-11 pe-11 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-[var(--shadow-xs)] transition-colors duration-150 hover:border-[var(--border-strong)] focus:border-[var(--accent-primary)]',
          className,
        )}
        {...props}
      />
      {hasValue && onClear && (
        <button
          type="button"
          onClick={onClear}
          aria-label={clearLabel}
          className="absolute end-2.5 inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
});
