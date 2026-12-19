import {
  ANNOUNCEMENT_PRIORITIES,
  ANNOUNCEMENT_STATUSES,
  ANNOUNCEMENT_TYPES,
  RESOURCE_CATEGORIES,
  type AdminRole,
  type Announcement,
  type AnnouncementPriority,
  type AnnouncementStatus,
  type AnnouncementType,
  type HighlightColor,
  type HighlightPositionData,
  type PastelVariant,
  type ResourceCategory,
  type StudyNoteType,
} from '../types/domain.ts';

export const PASTEL_VARIANTS: readonly PastelVariant[] = [
  'blue',
  'lavender',
  'sage',
  'peach',
  'butter',
] as const;

export const ADMIN_ROLES: readonly AdminRole[] = ['admin', 'super_admin'] as const;

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  errors: Record<string, string>;
}

export interface SubjectInput {
  nameAr: string;
  nameEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  instructorName?: string | null;
  coverImage?: string | null;
  pastelVariant: PastelVariant;
  isPublished: boolean;
  sortOrder: number;
}

export interface ResourceInput {
  subjectId: string;
  category: ResourceCategory;
  titleAr: string;
  titleEn: string;
  descriptionAr?: string | null;
  descriptionEn?: string | null;
  storageBucket?: string | null;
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
}

export interface ExamEventInput {
  subjectId: string;
  titleAr?: string | null;
  titleEn?: string | null;
  examDate: string;
  examTime?: string | null;
  endTime?: string | null;
  location?: string | null;
  isPublished: boolean;
}

export interface AdminInviteInput {
  email: string;
  role: AdminRole;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function cleanOptionalText(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isValidUuid(value: string): boolean {
  return UUID_REGEX.test(value.trim());
}

export function isValidResourceCategory(value: string): value is ResourceCategory {
  return (RESOURCE_CATEGORIES as readonly string[]).includes(value);
}

export function isValidPastelVariant(value: string): value is PastelVariant {
  return (PASTEL_VARIANTS as readonly string[]).includes(value);
}

export function isValidAdminRole(value: string): value is AdminRole {
  return (ADMIN_ROLES as readonly string[]).includes(value);
}

export function validateSubjectInput(input: SubjectInput): ValidationResult<SubjectInput> {
  const errors: Record<string, string> = {};

  const nameAr = input.nameAr.trim();
  const nameEn = input.nameEn.trim();

  if (!nameAr) {
    errors.nameAr = 'Arabic subject name is required.';
  } else if (nameAr.length > 120) {
    errors.nameAr = 'Arabic subject name must be 120 characters or fewer.';
  }

  if (!nameEn) {
    errors.nameEn = 'English subject name is required.';
  } else if (nameEn.length > 120) {
    errors.nameEn = 'English subject name must be 120 characters or fewer.';
  }

  if (!isValidPastelVariant(input.pastelVariant)) {
    errors.pastelVariant = 'Invalid pastel variant.';
  }

  if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0) {
    errors.sortOrder = 'Sort order must be a non-negative integer.';
  }

  const coverImage = cleanOptionalText(input.coverImage);
  if (coverImage && !/^https?:\/\//i.test(coverImage) && !coverImage.startsWith('/')) {
    errors.coverImage = 'Cover image must be a valid URL or relative path.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      nameAr,
      nameEn,
      descriptionAr: cleanOptionalText(input.descriptionAr),
      descriptionEn: cleanOptionalText(input.descriptionEn),
      instructorName: cleanOptionalText(input.instructorName),
      coverImage,
      pastelVariant: input.pastelVariant,
      isPublished: Boolean(input.isPublished),
      sortOrder: input.sortOrder,
    },
  };
}

export function validateResourceInput(input: ResourceInput): ValidationResult<ResourceInput> {
  const errors: Record<string, string> = {};

  const subjectId = input.subjectId.trim();
  const titleAr = input.titleAr.trim();
  const titleEn = input.titleEn.trim();
  const storagePath = cleanOptionalText(input.storagePath);
  const driveFileId = cleanOptionalText(input.driveFileId);
  const storageBucket = cleanOptionalText(input.storageBucket) ?? 'batchhub-resources';

  if (!isValidUuid(subjectId)) {
    errors.subjectId = 'Valid subject selection is required.';
  }

  if (!isValidResourceCategory(input.category)) {
    errors.category = 'Category must be one of the four approved categories.';
  }

  if (!titleAr) {
    errors.titleAr = 'Arabic resource title is required.';
  } else if (titleAr.length > 180) {
    errors.titleAr = 'Arabic resource title must be 180 characters or fewer.';
  }

  if (!titleEn) {
    errors.titleEn = 'English resource title is required.';
  } else if (titleEn.length > 180) {
    errors.titleEn = 'English resource title must be 180 characters or fewer.';
  }

  if (!storagePath && !driveFileId) {
    errors.storagePath = 'Please upload a resource file before saving.';
  }

  if (!Number.isInteger(input.sortOrder) || input.sortOrder < 0) {
    errors.sortOrder = 'Sort order must be a non-negative integer.';
  }

  if (
    input.fileSizeBytes != null &&
    (!Number.isFinite(input.fileSizeBytes) || input.fileSizeBytes < 0)
  ) {
    errors.fileSizeBytes = 'File size must be a non-negative number.';
  }

  const driveViewUrl = cleanOptionalText(input.driveViewUrl);
  if (driveViewUrl && !/^https?:\/\//i.test(driveViewUrl)) {
    errors.driveViewUrl = 'Viewer URL must start with http:// or https://.';
  }

  const driveDownloadUrl = cleanOptionalText(input.driveDownloadUrl);
  if (driveDownloadUrl && !/^https?:\/\//i.test(driveDownloadUrl)) {
    errors.driveDownloadUrl = 'Download URL must start with http:// or https://.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      subjectId,
      category: input.category,
      titleAr,
      titleEn,
      descriptionAr: cleanOptionalText(input.descriptionAr),
      descriptionEn: cleanOptionalText(input.descriptionEn),
      storageBucket,
      storagePath,
      driveFileId,
      driveViewUrl,
      driveDownloadUrl,
      fileName: cleanOptionalText(input.fileName),
      mimeType: cleanOptionalText(input.mimeType),
      fileSizeBytes: input.fileSizeBytes ?? null,
      uploadedAt: input.uploadedAt ?? null,
      isPublished: Boolean(input.isPublished),
      sortOrder: input.sortOrder,
    },
  };
}

export function validateExamEventInput(input: ExamEventInput): ValidationResult<ExamEventInput> {
  const errors: Record<string, string> = {};

  const subjectId = input.subjectId.trim();
  const examDate = input.examDate.trim();

  if (!isValidUuid(subjectId)) {
    errors.subjectId = 'Valid subject selection is required.';
  }

  if (!DATE_REGEX.test(examDate)) {
    errors.examDate = 'Exam date must follow YYYY-MM-DD format.';
  } else {
    const parsed = new Date(`${examDate}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime())) {
      errors.examDate = 'Exam date is not a valid calendar date.';
    }
  }

  const titleAr = cleanOptionalText(input.titleAr);
  if (titleAr && titleAr.length > 160) {
    errors.titleAr = 'Arabic exam title must be 160 characters or fewer.';
  }

  const titleEn = cleanOptionalText(input.titleEn);
  if (titleEn && titleEn.length > 160) {
    errors.titleEn = 'English exam title must be 160 characters or fewer.';
  }

  const examTime = cleanOptionalText(input.examTime);
  if (examTime && examTime.length > 40) {
    errors.examTime = 'Start time must be 40 characters or fewer.';
  }

  const endTime = cleanOptionalText(input.endTime);
  if (endTime && endTime.length > 40) {
    errors.endTime = 'End time must be 40 characters or fewer.';
  }

  const location = cleanOptionalText(input.location);
  if (location && location.length > 120) {
    errors.location = 'Location must be 120 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      subjectId,
      titleAr,
      titleEn,
      examDate,
      examTime,
      endTime,
      location,
      isPublished: Boolean(input.isPublished),
    },
  };
}

export function validateAdminInviteInput(
  input: AdminInviteInput,
): ValidationResult<AdminInviteInput> {
  const errors: Record<string, string> = {};
  const email = input.email.trim().toLowerCase();

  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'A valid email address is required.';
  }

  if (!isValidAdminRole(input.role)) {
    errors.role = 'Role must be admin or super_admin.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      email,
      role: input.role,
    },
  };
}

export const COVER_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const COVER_IMAGE_ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export function validateCoverImageFile(file: File): string | null {
  if (!(COVER_IMAGE_ALLOWED_TYPES as readonly string[]).includes(file.type)) {
    return 'Cover image must be JPG, PNG, or WebP.';
  }
  if (file.size > COVER_IMAGE_MAX_BYTES) {
    return 'Cover image must be 5 MB or smaller.';
  }
  return null;
}

export const RESOURCE_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'text/csv',
  'text/html',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const RESOURCE_ALLOWED_EXTENSIONS = [
  'pdf',
  'ppt',
  'pptx',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'zip',
  'txt',
  'csv',
  'html',
  'htm',
  'jpg',
  'jpeg',
  'png',
  'webp',
] as const;

export const RESOURCE_BLOCKED_EXTENSIONS = [
  'exe',
  'bat',
  'cmd',
  'apk',
  'msi',
  'com',
  'scr',
  'ps1',
  'vbs',
  'sh',
  'dll',
] as const;

export function validateResourceUploadFile(
  file: File,
  maxBytes = 50 * 1024 * 1024,
): string | null {
  const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() ?? '' : '';

  if ((RESOURCE_BLOCKED_EXTENSIONS as readonly string[]).includes(ext)) {
    return `Executable files (.${ext}) are not allowed for security reasons.`;
  }

  const mimeAllowed = (RESOURCE_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type);
  const extAllowed = (RESOURCE_ALLOWED_EXTENSIONS as readonly string[]).includes(ext);

  if (!extAllowed || (!mimeAllowed && file.type !== '')) {
    return 'Unsupported file type. Allowed: PDF, PPT, PPTX, DOC, DOCX, XLS, XLSX, ZIP, TXT, CSV, HTML, HTM, JPG, PNG, WebP.';
  }
  if (file.size <= 0) {
    return 'Selected file is empty.';
  }
  if (file.size > maxBytes) {
    const mb = Math.round(maxBytes / (1024 * 1024));
    return `File exceeds the maximum allowed size of ${mb} MB.`;
  }
  return null;
}

export const HIGHLIGHT_COLORS: readonly HighlightColor[] = [
  'butter',
  'mint',
  'sky',
  'lavender',
  'peach',
] as const;

export function isValidHighlightColor(value: string): value is HighlightColor {
  return (HIGHLIGHT_COLORS as readonly string[]).includes(value);
}

export interface StudyNoteInput {
  subjectId?: string | null;
  resourceId?: string | null;
  pageNumber?: number | null;
  title: string;
  content: string;
  noteType: StudyNoteType;
}

export interface StudyHighlightInput {
  resourceId: string;
  pageNumber: number;
  selectedText: string;
  annotationNote?: string | null;
  color: HighlightColor;
  positionData: HighlightPositionData;
}

export function validateStudentDisplayName(name: string): ValidationResult<string> {
  const cleaned = name.trim();
  if (!cleaned) {
    return { ok: false, errors: { displayName: 'Display name is required.' } };
  }
  if (cleaned.length > 80) {
    return {
      ok: false,
      errors: { displayName: 'Display name must be 80 characters or fewer.' },
    };
  }
  return { ok: true, errors: {}, data: cleaned };
}

export function validateStudyNoteInput(
  input: StudyNoteInput,
): ValidationResult<StudyNoteInput> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const content = input.content.trim();
  const subjectId = cleanOptionalText(input.subjectId);
  const resourceId = cleanOptionalText(input.resourceId);

  if (!title) {
    errors.title = 'Note title is required.';
  } else if (title.length > 180) {
    errors.title = 'Note title must be 180 characters or fewer.';
  }

  if (content.length > 20000) {
    errors.content = 'Note content must be 20,000 characters or fewer.';
  }

  if (subjectId && !isValidUuid(subjectId)) {
    errors.subjectId = 'Invalid subject identifier.';
  }

  if (resourceId && !isValidUuid(resourceId)) {
    errors.resourceId = 'Invalid resource identifier.';
  }

  if (input.pageNumber != null && (!Number.isInteger(input.pageNumber) || input.pageNumber < 1)) {
    errors.pageNumber = 'Page number must be a positive integer.';
  }

  if (input.noteType === 'page_note') {
    if (!resourceId) {
      errors.resourceId = 'Page notes must be linked to a resource.';
    }
    if (input.pageNumber == null || input.pageNumber < 1) {
      errors.pageNumber = 'Page notes require a valid page number.';
    }
  } else if (input.noteType !== 'external_note') {
    errors.noteType = 'Invalid note type.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      subjectId,
      resourceId,
      pageNumber: input.pageNumber ?? null,
      title,
      content,
      noteType: input.noteType,
    },
  };
}

export function validateStudyHighlightInput(
  input: StudyHighlightInput,
): ValidationResult<StudyHighlightInput> {
  const errors: Record<string, string> = {};
  const resourceId = input.resourceId.trim();
  const selectedText = input.selectedText.trim();
  const annotationNote = cleanOptionalText(input.annotationNote);

  if (!isValidUuid(resourceId)) {
    errors.resourceId = 'Valid resource identifier is required.';
  }

  if (!Number.isInteger(input.pageNumber) || input.pageNumber < 1) {
    errors.pageNumber = 'Page number must be a positive integer.';
  }

  if (!selectedText) {
    errors.selectedText = 'Selected text cannot be empty.';
  } else if (selectedText.length > 4000) {
    errors.selectedText = 'Selected text must be 4,000 characters or fewer.';
  }

  if (annotationNote && annotationNote.length > 5000) {
    errors.annotationNote = 'Annotation note must be 5,000 characters or fewer.';
  }

  if (!isValidHighlightColor(input.color)) {
    errors.color = 'Invalid highlight color.';
  }

  if (
    !input.positionData ||
    !Array.isArray(input.positionData.rects) ||
    input.positionData.rects.length === 0
  ) {
    errors.positionData = 'Highlight coordinates are required.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const normalizedRects = input.positionData.rects
    .filter(
      (r) =>
        Number.isFinite(r.x) &&
        Number.isFinite(r.y) &&
        Number.isFinite(r.width) &&
        Number.isFinite(r.height) &&
        r.width > 0 &&
        r.height > 0,
    )
    .map((r) => ({
      x: Math.max(0, Math.min(1, r.x)),
      y: Math.max(0, Math.min(1, r.y)),
      width: Math.max(0, Math.min(1, r.width)),
      height: Math.max(0, Math.min(1, r.height)),
    }));

  if (normalizedRects.length === 0) {
    return { ok: false, errors: { positionData: 'Highlight coordinates are invalid.' } };
  }

  return {
    ok: true,
    errors: {},
    data: {
      resourceId,
      pageNumber: input.pageNumber,
      selectedText,
      annotationNote,
      color: input.color,
      positionData: { rects: normalizedRects },
    },
  };
}

export interface StudyBookmarkInput {
  resourceId: string;
  pageNumber: number;
  title?: string | null;
}

export function validateStudyBookmarkInput(
  input: StudyBookmarkInput,
): ValidationResult<StudyBookmarkInput> {
  const errors: Record<string, string> = {};
  const resourceId = input.resourceId.trim();
  const title = cleanOptionalText(input.title);

  if (!isValidUuid(resourceId)) {
    errors.resourceId = 'Valid resource identifier is required.';
  }

  if (!Number.isInteger(input.pageNumber) || input.pageNumber < 1) {
    errors.pageNumber = 'Page number must be a positive integer.';
  }

  if (title && title.length > 160) {
    errors.title = 'Bookmark title must be 160 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      resourceId,
      pageNumber: input.pageNumber,
      title,
    },
  };
}

export interface AnnouncementInput {
  title: string;
  content: string;
  announcementType: AnnouncementType;
  priority: AnnouncementPriority;
  status: AnnouncementStatus;
  publishAt: string;
  expiresAt?: string | null;
  subjectIds: string[];
}

export function isValidAnnouncementType(value: string): value is AnnouncementType {
  return (ANNOUNCEMENT_TYPES as readonly string[]).includes(value);
}

export function isValidAnnouncementPriority(value: string): value is AnnouncementPriority {
  return (ANNOUNCEMENT_PRIORITIES as readonly string[]).includes(value);
}

export function isValidAnnouncementStatus(value: string): value is AnnouncementStatus {
  return (ANNOUNCEMENT_STATUSES as readonly string[]).includes(value);
}

export function isAnnouncementVisibleNow(
  announcement: Pick<Announcement, 'status' | 'publishAt' | 'expiresAt'>,
  now: Date = new Date(),
): boolean {
  if (announcement.status !== 'published' && announcement.status !== 'scheduled') {
    return false;
  }
  const publishMs = Date.parse(announcement.publishAt);
  if (Number.isNaN(publishMs) || publishMs > now.getTime()) {
    return false;
  }
  if (announcement.expiresAt) {
    const expiresMs = Date.parse(announcement.expiresAt);
    if (Number.isNaN(expiresMs) || expiresMs <= now.getTime()) {
      return false;
    }
  }
  return true;
}

export function validateAnnouncementInput(
  input: AnnouncementInput,
): ValidationResult<AnnouncementInput> {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const content = input.content.trim();

  if (!title) {
    errors.title = 'Announcement title is required.';
  } else if (title.length > 200) {
    errors.title = 'Announcement title must be 200 characters or fewer.';
  }

  if (!content) {
    errors.content = 'Announcement content is required.';
  } else if (content.length > 10000) {
    errors.content = 'Announcement content must be 10,000 characters or fewer.';
  }

  if (!isValidAnnouncementType(input.announcementType)) {
    errors.announcementType = 'Invalid announcement type.';
  }

  if (!isValidAnnouncementPriority(input.priority)) {
    errors.priority = 'Invalid announcement priority.';
  }

  if (!isValidAnnouncementStatus(input.status)) {
    errors.status = 'Invalid announcement status.';
  }

  const publishDate = new Date(input.publishAt);
  if (!input.publishAt.trim() || Number.isNaN(publishDate.getTime())) {
    errors.publishAt = 'A valid publication date and time is required.';
  }

  let normalizedExpiresAt: string | null = null;
  if (input.expiresAt && input.expiresAt.trim()) {
    const expiresDate = new Date(input.expiresAt);
    if (Number.isNaN(expiresDate.getTime())) {
      errors.expiresAt = 'Expiration date must be a valid date and time.';
    } else if (!Number.isNaN(publishDate.getTime()) && expiresDate.getTime() <= publishDate.getTime()) {
      errors.expiresAt = 'Expiration date must be after the publication date.';
    } else {
      normalizedExpiresAt = expiresDate.toISOString();
    }
  }

  const uniqueSubjectIds = Array.from(
    new Set(input.subjectIds.map((id) => id.trim()).filter(Boolean)),
  );
  if (uniqueSubjectIds.some((id) => !isValidUuid(id))) {
    errors.subjectIds = 'One or more selected subjects are invalid.';
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  return {
    ok: true,
    errors: {},
    data: {
      title,
      content,
      announcementType: input.announcementType,
      priority: input.priority,
      status: input.status,
      publishAt: publishDate.toISOString(),
      expiresAt: normalizedExpiresAt,
      subjectIds: uniqueSubjectIds,
    },
  };
}
