import type { HighlightColor } from '@/types/domain';

export const HIGHLIGHT_SWATCH_STYLES: Record<
  HighlightColor,
  { overlay: string; swatch: string; border: string }
> = {
  butter: {
    overlay: 'rgba(250, 224, 107, 0.42)',
    swatch: '#fae06b',
    border: '#d9b526',
  },
  mint: {
    overlay: 'rgba(134, 227, 179, 0.38)',
    swatch: '#86e3b3',
    border: '#3fa873',
  },
  sky: {
    overlay: 'rgba(139, 195, 255, 0.38)',
    swatch: '#8bc3ff',
    border: '#3b82d6',
  },
  lavender: {
    overlay: 'rgba(196, 179, 255, 0.4)',
    swatch: '#c4b3ff',
    border: '#7c62d6',
  },
  peach: {
    overlay: 'rgba(255, 194, 158, 0.42)',
    swatch: '#ffc29e',
    border: '#d97b45',
  },
};
