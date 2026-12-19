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
  Subject,
} from '@/types/domain';
import {
  DataAccessError,
  type AdminDataRepository,
  type AdminOverviewStats,
  type CoverStorageService,
  type PublicDataRepository,
  type PublishedResourceWithSubject,
  type SearchQuery,
  type SearchResult,
  type StudyBookmarksFilter,
  type StudentStudyRepository,
  type StudyHighlightsFilter,
  type StudyNotesFilter,
} from './DataClient';

/**
 * Fallback client used only when Supabase env variables are not configured.
 * Returns honest empty states rather than fabricated academic data.
 */
export class DevFallbackPublicDataClient implements PublicDataRepository {
  async listPublishedSubjects(): Promise<Subject[]> {
    return [];
  }

  async getPublishedSubjectById(_id: string): Promise<Subject | null> {
    return null;
  }

  async listPublishedResources(
    _subjectId: string,
    _category?: ResourceCategory,
  ): Promise<Resource[]> {
    return [];
  }

  async listAllPublishedResources(): Promise<Resource[]> {
    return [];
  }

  async getPublishedResourceById(_id: string): Promise<PublishedResourceWithSubject | null> {
    return null;
  }

  async listExamEvents(): Promise<ExamEvent[]> {
    return [];
  }

  async listPublishedAnnouncements(): Promise<Announcement[]> {
    return [];
  }

  async getPublishedAnnouncementById(_id: string): Promise<Announcement | null> {
    return null;
  }

  async search(_query: SearchQuery): Promise<SearchResult> {
    return { subjects: [], resources: [] };
  }
}

export class DevFallbackAdminDataClient implements AdminDataRepository {
  private notConfigured(): never {
    throw new DataAccessError(
      'Supabase is not configured in this environment.',
      'SUPABASE_NOT_CONFIGURED',
    );
  }

  async getOverviewStats(): Promise<AdminOverviewStats> {
    return {
      subjectCount: 0,
      publishedSubjectCount: 0,
      resourceCount: 0,
      publishedResourceCount: 0,
      upcomingExamCount: 0,
      recentResources: [],
    };
  }

  async listAllSubjects(): Promise<Subject[]> {
    return [];
  }

  async createSubject(_input: SubjectInput): Promise<Subject> {
    this.notConfigured();
  }

  async updateSubject(_id: string, _input: SubjectInput): Promise<Subject> {
    this.notConfigured();
  }

  async deleteSubject(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listAllResources(_subjectId?: string): Promise<Resource[]> {
    return [];
  }

  async createResource(_input: ResourceInput): Promise<Resource> {
    this.notConfigured();
  }

  async updateResource(_id: string, _input: ResourceInput): Promise<Resource> {
    this.notConfigured();
  }

  async deleteResource(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listAllExamEvents(): Promise<ExamEvent[]> {
    return [];
  }

  async createExamEvent(_input: ExamEventInput): Promise<ExamEvent> {
    this.notConfigured();
  }

  async updateExamEvent(_id: string, _input: ExamEventInput): Promise<ExamEvent> {
    this.notConfigured();
  }

  async deleteExamEvent(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listAllAnnouncements(): Promise<Announcement[]> {
    return [];
  }

  async createAnnouncement(_input: AnnouncementInput): Promise<Announcement> {
    this.notConfigured();
  }

  async updateAnnouncement(_id: string, _input: AnnouncementInput): Promise<Announcement> {
    this.notConfigured();
  }

  async deleteAnnouncement(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listAdminProfiles(): Promise<AdminProfile[]> {
    return [];
  }

  async updateAdminProfile(
    _id: string,
    _patch: { role?: AdminRole; isActive?: boolean },
  ): Promise<AdminProfile> {
    this.notConfigured();
  }
}

export class DevFallbackCoverStorageService implements CoverStorageService {
  async uploadSubjectCover(): Promise<string> {
    throw new DataAccessError(
      'Supabase Storage is not configured in this environment.',
      'SUPABASE_NOT_CONFIGURED',
    );
  }

  async deleteSubjectCover(): Promise<void> {
    // No-op when Supabase is unconfigured
  }
}

export class DevFallbackStudentStudyClient implements StudentStudyRepository {
  private notConfigured(): never {
    throw new DataAccessError(
      'Supabase is not configured in this environment.',
      'SUPABASE_NOT_CONFIGURED',
    );
  }

  async listNotes(_filter?: StudyNotesFilter): Promise<StudyNote[]> {
    return [];
  }

  async createNote(_studentId: string, _input: StudyNoteInput): Promise<StudyNote> {
    this.notConfigured();
  }

  async updateNote(_id: string, _input: StudyNoteInput): Promise<StudyNote> {
    this.notConfigured();
  }

  async deleteNote(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listHighlights(_filter?: StudyHighlightsFilter): Promise<StudyHighlight[]> {
    return [];
  }

  async createHighlight(
    _studentId: string,
    _input: StudyHighlightInput,
  ): Promise<StudyHighlight> {
    this.notConfigured();
  }

  async updateHighlight(
    _id: string,
    _patch: { annotationNote?: string | null; color?: HighlightColor },
  ): Promise<StudyHighlight> {
    this.notConfigured();
  }

  async deleteHighlight(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listBookmarks(_filter?: StudyBookmarksFilter): Promise<StudyBookmark[]> {
    return [];
  }

  async upsertBookmark(
    _studentId: string,
    _input: StudyBookmarkInput,
  ): Promise<StudyBookmark> {
    this.notConfigured();
  }

  async deleteBookmark(_id: string): Promise<void> {
    this.notConfigured();
  }

  async listStudyHistory(_limit?: number): Promise<StudyHistoryEntry[]> {
    return [];
  }

  async recordStudyProgress(
    _studentId: string,
    _resourceId: string,
    _lastPage: number,
  ): Promise<StudyHistoryEntry> {
    this.notConfigured();
  }

  async clearStudyHistory(): Promise<void> {
    this.notConfigured();
  }
}
