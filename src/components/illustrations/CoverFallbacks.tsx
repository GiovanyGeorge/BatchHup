import type { PastelVariant } from '@/types/domain';

interface FallbackVisualProps {
  variant: PastelVariant;
  className?: string;
}

/**
 * Tasteful CS/IT geometric editorial illustrations used as subject cover fallbacks
 * when no custom image is provided or if an image fails to load.
 * Contains no university emblems or official marks.
 */
export function SubjectFallbackArt({ variant, className }: FallbackVisualProps) {
  switch (variant) {
    case 'blue':
      return (
        <svg
          viewBox="0 0 240 140"
          fill="none"
          aria-hidden="true"
          className={className}
        >
          <circle cx="192" cy="36" r="46" fill="var(--pastel-blue-accent)" opacity="0.9" />
          <rect
            x="148"
            y="62"
            width="64"
            height="48"
            rx="10"
            stroke="var(--pastel-blue-ink)"
            strokeOpacity="0.16"
            strokeWidth="2"
          />
          <circle cx="168" cy="86" r="6" fill="var(--pastel-blue-ink)" fillOpacity="0.18" />
          <circle cx="192" cy="86" r="6" fill="var(--pastel-blue-ink)" fillOpacity="0.18" />
          <path
            d="M174 86H186"
            stroke="var(--pastel-blue-ink)"
            strokeOpacity="0.24"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'lavender':
      return (
        <svg viewBox="0 0 240 140" fill="none" aria-hidden="true" className={className}>
          <rect
            x="142"
            y="22"
            width="78"
            height="78"
            rx="18"
            fill="var(--pastel-lavender-accent)"
          />
          <path
            d="M162 52L176 64L162 76M184 76H200"
            stroke="var(--pastel-lavender-ink)"
            strokeOpacity="0.28"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'sage':
      return (
        <svg viewBox="0 0 240 140" fill="none" aria-hidden="true" className={className}>
          <circle cx="188" cy="48" r="42" fill="var(--pastel-sage-accent)" />
          <path
            d="M164 48C164 34.745 174.745 24 188 24C201.255 24 212 34.745 212 48"
            stroke="var(--pastel-sage-ink)"
            strokeOpacity="0.2"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          <rect
            x="168"
            y="58"
            width="40"
            height="28"
            rx="6"
            stroke="var(--pastel-sage-ink)"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
        </svg>
      );
    case 'peach':
      return (
        <svg viewBox="0 0 240 140" fill="none" aria-hidden="true" className={className}>
          <rect
            x="146"
            y="26"
            width="72"
            height="72"
            rx="36"
            fill="var(--pastel-peach-accent)"
          />
          <rect
            x="162"
            y="42"
            width="40"
            height="12"
            rx="6"
            stroke="var(--pastel-peach-ink)"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
          <rect
            x="162"
            y="62"
            width="40"
            height="12"
            rx="6"
            stroke="var(--pastel-peach-ink)"
            strokeOpacity="0.22"
            strokeWidth="2"
          />
        </svg>
      );
    case 'butter':
      return (
        <svg viewBox="0 0 240 140" fill="none" aria-hidden="true" className={className}>
          <rect
            x="148"
            y="22"
            width="74"
            height="74"
            rx="16"
            transform="rotate(8 148 22)"
            fill="var(--pastel-butter-accent)"
          />
          <path
            d="M162 46H202M162 60H194M162 74H184"
            stroke="var(--pastel-butter-ink)"
            strokeOpacity="0.24"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>
      );
  }
}
