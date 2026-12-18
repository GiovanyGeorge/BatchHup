const LOCAL_PROGRESS_KEY = 'batchhub.local_reading_progress';

export interface LocalReadingProgress {
  resourceId: string;
  subjectId: string;
  titleAr: string;
  titleEn: string;
  subjectNameAr: string;
  subjectNameEn: string;
  lastPage: number;
  lastOpenedAt: string;
}

export function saveLocalReadingProgress(progress: LocalReadingProgress): void {
  try {
    window.localStorage.setItem(LOCAL_PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private-browsing restrictions
  }
}

export function readLocalReadingProgress(): LocalReadingProgress | null {
  try {
    const raw = window.localStorage.getItem(LOCAL_PROGRESS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LocalReadingProgress>;
    if (
      typeof parsed.resourceId === 'string' &&
      typeof parsed.subjectId === 'string' &&
      typeof parsed.lastPage === 'number' &&
      parsed.lastPage >= 1
    ) {
      return {
        resourceId: parsed.resourceId,
        subjectId: parsed.subjectId,
        titleAr: parsed.titleAr || '',
        titleEn: parsed.titleEn || '',
        subjectNameAr: parsed.subjectNameAr || '',
        subjectNameEn: parsed.subjectNameEn || '',
        lastPage: parsed.lastPage,
        lastOpenedAt: parsed.lastOpenedAt || new Date().toISOString(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function clearLocalReadingProgress(): void {
  try {
    window.localStorage.removeItem(LOCAL_PROGRESS_KEY);
  } catch {
    // Ignore storage errors
  }
}
