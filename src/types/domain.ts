export type Language = 'en' | 'ar';
export type TextDirection = 'ltr' | 'rtl';

/**
 * Fixed BatchHub resource categories — never add unapproved categories.
 */
export const RESOURCE_CATEGORIES = [
  'doctor_slides',
  'summaries',
  'sections_sheets',
  'previous_exams',
] as const;

export type ResourceCategory = (typeof RESOURCE_CATEGORIES)[number];

export type PastelVariant = 'blue' | 'lavender' | 'sage' | 'peach' | 'butter';

export type AdminRole = 'super_admin' | 'admin';

export interface AdminProfile {
  id: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Subject {
  id: string;
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  instructorName?: string | null;
  coverImage?: string | null;
  pastelVariant: PastelVariant;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface Resource {
  id: string;
  subjectId: string;
  category: ResourceCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  storageBucket: string;
  storagePath?: string | null;
  driveFileId?: string | null;
  driveViewUrl?: string | null;
  driveDownloadUrl?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  fileSizeBytes?: number | null;
  uploadedAt?: string | null;
  isPublished: boolean;
  sortOrder: number;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ExamEvent {
  id: string;
  subjectId: string;
  titleAr?: string | null;
  titleEn?: string | null;
  examDate: string; // YYYY-MM-DD
  examTime?: string | null; // Start time (HH:mm or formatted)
  endTime?: string | null; // Optional end time
  location?: string | null;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfile {
  id: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export type StudyNoteType = 'page_note' | 'external_note';

export type HighlightColor = 'butter' | 'mint' | 'sky' | 'lavender' | 'peach';

export interface HighlightRect {
  x: number; // Normalized 0..1 relative to page width
  y: number; // Normalized 0..1 relative to page height
  width: number; // Normalized 0..1
  height: number; // Normalized 0..1
}

export interface HighlightPositionData {
  rects: HighlightRect[];
}

export interface StudyNote {
  id: string;
  studentId: string;
  subjectId?: string | null;
  resourceId?: string | null;
  pageNumber?: number | null;
  title: string;
  content: string;
  noteType: StudyNoteType;
  createdAt: string;
  updatedAt: string;
}

export interface StudyHighlight {
  id: string;
  studentId: string;
  resourceId: string;
  pageNumber: number;
  selectedText: string;
  annotationNote?: string | null;
  color: HighlightColor;
  positionData: HighlightPositionData;
  createdAt: string;
  updatedAt: string;
}

export interface StudyBookmark {
  id: string;
  studentId: string;
  resourceId: string;
  pageNumber: number;
  title?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StudyHistoryEntry {
  id: string;
  studentId: string;
  resourceId: string;
  lastPage: number;
  lastOpenedAt: string;
  createdAt: string;
  updatedAt: string;
}

export const ANNOUNCEMENT_TYPES = [
  'general',
  'exam',
  'new_material',
  'important',
  'update',
] as const;

export type AnnouncementType = (typeof ANNOUNCEMENT_TYPES)[number];

export const ANNOUNCEMENT_PRIORITIES = ['normal', 'important', 'urgent'] as const;

export type AnnouncementPriority = (typeof ANNOUNCEMENT_PRIORITIES)[number];

export const ANNOUNCEMENT_STATUSES = ['draft', 'scheduled', 'published', 'archived'] as const;

export type AnnouncementStatus = (typeof ANNOUNCEMENT_STATUSES)[number];

export interface Announcement {
  id: string;
  title: string;
  content: string;
  announcementType: AnnouncementType;
  priority: AnnouncementPriority;
  status: AnnouncementStatus;
  publishAt: string;
  expiresAt?: string | null;
  subjectIds: string[];
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
}
