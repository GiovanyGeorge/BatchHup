import type { Language } from '@/types/domain';

export function formatReadableDate(isoDate: string | null | undefined, lang: Language): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed);
}

export function formatFileSize(bytes: number | null | undefined, lang: Language): string | null {
  if (bytes == null || bytes < 0 || Number.isNaN(bytes)) return null;
  if (bytes < 1024) {
    return lang === 'ar' ? `${bytes} بايت` : `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return lang === 'ar' ? `${kb.toFixed(1)} ك.ب` : `${kb.toFixed(1)} KB`;
  }
  const mb = kb / 1024;
  return lang === 'ar' ? `${mb.toFixed(1)} م.ب` : `${mb.toFixed(1)} MB`;
}

export function formatExamTimeRange(
  startTime?: string | null,
  endTime?: string | null,
): string | null {
  if (!startTime && !endTime) return null;
  if (startTime && endTime) return `${startTime} – ${endTime}`;
  return startTime || endTime || null;
}
