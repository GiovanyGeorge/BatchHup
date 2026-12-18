import { cn } from '@/lib/cn';

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return <div aria-hidden="true" className={cn('bh-skeleton rounded-[var(--radius-md)]', className)} />;
}

export function SubjectCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex min-h-40 flex-col justify-end rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
    >
      <Skeleton className="h-5 w-3/4 rounded-[var(--radius-sm)]" />
    </div>
  );
}

export function ResourceRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-center gap-3.5 w-full">
        <Skeleton className="h-10 w-10 shrink-0 rounded-[var(--radius-md)]" />
        <div className="flex flex-col gap-2 w-full max-w-sm">
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="flex gap-2 shrink-0">
        <Skeleton className="h-9 w-20" />
        <Skeleton className="h-9 w-24" />
      </div>
    </div>
  );
}
