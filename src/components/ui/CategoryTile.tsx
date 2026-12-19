import { Link } from 'react-router-dom';
import { BookOpen, ChevronRight, FileCheck2, FileText, FolderKanban, LibraryBig } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ResourceCategory } from '@/types/domain';

interface CategoryTileProps {
  category: ResourceCategory;
  label: string;
  to: string;
  isActive?: boolean;
  className?: string;
}

const categoryIconMap: Record<ResourceCategory, typeof BookOpen> = {
  doctor_slides: BookOpen,
  summaries: FileText,
  sections_sheets: FolderKanban,
  previous_exams: FileCheck2,
  exam_bank: LibraryBig,
};

export function CategoryTile({
  category,
  label,
  to,
  isActive = false,
  className,
}: CategoryTileProps) {
  const Icon = categoryIconMap[category];

  return (
    <Link
      to={to}
      className={cn(
        'group flex items-center justify-between gap-3 rounded-[var(--radius-lg)] border p-4 transition-all duration-150',
        isActive
          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary-soft)] text-[var(--accent-primary-text)] shadow-[var(--shadow-xs)]'
          : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)]',
        className,
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={cn(
            'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition-colors',
            isActive
              ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)]'
              : 'bg-[var(--bg-surface-subtle)] text-[var(--accent-primary)] group-hover:bg-[var(--bg-surface)]',
          )}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="font-semibold text-sm sm:text-base truncate">{label}</span>
      </div>
      <ChevronRight
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-[var(--text-muted)] rtl:rotate-180 transition-transform duration-150 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
      />
    </Link>
  );
}
