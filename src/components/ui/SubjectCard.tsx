import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SubjectFallbackArt } from '@/components/illustrations/CoverFallbacks';
import { cn } from '@/lib/cn';
import type { PastelVariant } from '@/types/domain';

export interface SubjectCardProps {
  /** Strictly the subject name — Home cards must never display extra metadata. */
  name: string;
  to: string;
  pastelVariant: PastelVariant;
  coverImage?: string | null;
  coverAlt?: string;
  className?: string;
}

const pastelStyles: Record<PastelVariant, string> = {
  blue: 'bg-[var(--pastel-blue-bg)] border-[var(--pastel-blue-border)] text-[var(--pastel-blue-ink)]',
  lavender:
    'bg-[var(--pastel-lavender-bg)] border-[var(--pastel-lavender-border)] text-[var(--pastel-lavender-ink)]',
  sage: 'bg-[var(--pastel-sage-bg)] border-[var(--pastel-sage-border)] text-[var(--pastel-sage-ink)]',
  peach:
    'bg-[var(--pastel-peach-bg)] border-[var(--pastel-peach-border)] text-[var(--pastel-peach-ink)]',
  butter:
    'bg-[var(--pastel-butter-bg)] border-[var(--pastel-butter-border)] text-[var(--pastel-butter-ink)]',
};

/**
 * Home Subject Card.
 * Enforces the core product rule: displays ONLY the subject name as visible text.
 */
export function SubjectCard({
  name,
  to,
  pastelVariant,
  coverImage,
  coverAlt,
  className,
}: SubjectCardProps) {
  const [imageError, setImageError] = useState(false);
  const showCoverImage = Boolean(coverImage && !imageError);

  return (
    <Link
      to={to}
      className={cn(
        'group relative flex min-h-40 flex-col justify-end overflow-hidden rounded-[var(--radius-lg)] border p-5 shadow-[var(--shadow-xs)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[var(--shadow-md)] focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)]',
        pastelStyles[pastelVariant],
        className,
      )}
    >
      {showCoverImage ? (
        <>
          <img
            src={coverImage ?? undefined}
            alt={coverAlt ?? name}
            loading="lazy"
            onError={() => setImageError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-20 transition-opacity duration-200 group-hover:opacity-25"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-white/75 via-white/30 to-transparent"
          />
        </>
      ) : (
        <SubjectFallbackArt
          variant={pastelVariant}
          className="pointer-events-none absolute end-0 top-0 h-32 w-52 opacity-90 transition-transform duration-200 group-hover:scale-[1.03]"
        />
      )}

      <h3 className="relative z-10 text-lg font-semibold leading-snug text-start">
        {name}
      </h3>
    </Link>
  );
}
