import type {
  AnnouncementInput,
  ExamEventInput,
  ResourceInput,
  StudyBookmarkInput,
  StudyHighlightInput,
  StudyNoteInput,
  SubjectInput,
} from '@/lib/validation';
import type {
  AdminProfile,
  AdminRole,
  Announcement,
  ExamEvent,
  HighlightColor,
  Resource,
  ResourceCategory,
  StudyBookmark,
  StudyHighlight,
  StudyHistoryEntry,
  StudyNote,
  StudyNoteType,
  Subject,
} from '@/types/domain';

export interface SearchQuery {
  term?: string;
  subjectId?: string;
  category?: ResourceCategory;
}

export interface SearchResult {
  subjects: Subject[];
  resources: Resource[];
}

export interface AdminOverviewStats {
  subjectCount: number;
  publishedSubjectCount: number;
  resourceCount: number;
  publishedResourceCount: number;
  upcomingExamCount: number;
  recentResources: Resource[];
}

export class DataAccessError extends Error {
  public readonly code?: string;
  public readonly fieldErrors?: Record<string, string>;

  constructor(message: string, code?: string, fieldErrors?: Record<string, string>) {
    super(message);
    this.name = 'DataAccessError';
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export interface PublishedResourceWithSubject {
  resource: Resource;
  subject: Subject;
}

/**
 * Public read-only student portal data access.
 */
export interface PublicDataRepository {
  listPublishedSubjects(): Promise<Subject[]>;
  getPublishedSubjectById(id: string): Promise<Subject | null>;
  listPublishedResources(subjectId: string, category?: ResourceCategory): Promise<Resource[]>;
  listAllPublishedResources(): Promise<Resource[]>;
  getPublishedResourceById(id: string): Promise<PublishedResourceWithSubject | null>;
  listExamEvents(): Promise<ExamEvent[]>;
  listPublishedAnnouncements(options?: { subjectId?: string; limit?: number }): Promise<Announcement[]>;
  getPublishedAnnouncementById(id: string): Promise<Announcement | null>;
  search(query: SearchQuery): Promise<SearchResult>;
}

export interface StudyNotesFilter {
  noteType?: StudyNoteType;
  subjectId?: string;
  resourceId?: string;
  pageNumber?: number;
  limit?: number;
}

export interface StudyHighlightsFilter {
  resourceId?: string;
  pageNumber?: number;
  limit?: number;
}

export interface StudyBookmarksFilter {
  resourceId?: string;
}

/**
 * Private student study workspace data access (strictly owner-scoped via RLS).
 */
export interface StudentStudyRepository {
  listNotes(filter?: StudyNotesFilter): Promise<StudyNote[]>;
  createNote(studentId: string, input: StudyNoteInput): Promise<StudyNote>;
  updateNote(id: string, input: StudyNoteInput): Promise<StudyNote>;
  deleteNote(id: string): Promise<void>;

  listHighlights(filter?: StudyHighlightsFilter): Promise<StudyHighlight[]>;
  createHighlight(studentId: string, input: StudyHighlightInput): Promise<StudyHighlight>;
  updateHighlight(
    id: string,
    patch: { annotationNote?: string | null; color?: HighlightColor },
  ): Promise<StudyHighlight>;
  deleteHighlight(id: string): Promise<void>;

  listBookmarks(filter?: StudyBookmarksFilter): Promise<StudyBookmark[]>;
  upsertBookmark(studentId: string, input: StudyBookmarkInput): Promise<StudyBookmark>;
  deleteBookmark(id: string): Promise<void>;

  listStudyHistory(limit?: number): Promise<StudyHistoryEntry[]>;
  recordStudyProgress(
    studentId: string,
    resourceId: string,
    lastPage: number,
  ): Promise<StudyHistoryEntry>;
  clearStudyHistory(): Promise<void>;
}

/**
 * Protected admin dashboard data access (enforced by Supabase RLS + role checks).
 */
export interface AdminDataRepository {
  getOverviewStats(): Promise<AdminOverviewStats>;
  listAllSubjects(): Promise<Subject[]>;
  createSubject(input: SubjectInput): Promise<Subject>;
  updateSubject(id: string, input: SubjectInput): Promise<Subject>;
  deleteSubject(id: string): Promise<void>;

  listAllResources(subjectId?: string): Promise<Resource[]>;
  createResource(input: ResourceInput, createdBy?: string | null): Promise<Resource>;
  updateResource(id: string, input: ResourceInput): Promise<Resource>;
  deleteResource(id: string): Promise<void>;

  listAllExamEvents(): Promise<ExamEvent[]>;
  createExamEvent(input: ExamEventInput): Promise<ExamEvent>;
  updateExamEvent(id: string, input: ExamEventInput): Promise<ExamEvent>;
  deleteExamEvent(id: string): Promise<void>;

  listAllAnnouncements(): Promise<Announcement[]>;
  createAnnouncement(input: AnnouncementInput, createdBy?: string | null): Promise<Announcement>;
  updateAnnouncement(id: string, input: AnnouncementInput): Promise<Announcement>;
  deleteAnnouncement(id: string): Promise<void>;

  listAdminProfiles(): Promise<AdminProfile[]>;
  updateAdminProfile(
    id: string,
    patch: { role?: AdminRole; isActive?: boolean },
  ): Promise<AdminProfile>;
}

export interface CoverStorageService {
  uploadSubjectCover(file: File, subjectKey?: string): Promise<string>;
  deleteSubjectCover(publicUrl: string): Promise<void>;
}
