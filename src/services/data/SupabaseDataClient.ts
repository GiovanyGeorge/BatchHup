import type { SupabaseClient } from '@supabase/supabase-js';
import {
  isValidHighlightColor,
  isValidUuid,
  validateAnnouncementInput,
  validateCoverImageFile,
  validateExamEventInput,
  validateResourceInput,
  validateStudyBookmarkInput,
  validateStudyHighlightInput,
  validateStudyNoteInput,
  validateSubjectInput,
  type AnnouncementInput,
  type ExamEventInput,
  type ResourceInput,
  type StudyBookmarkInput,
  type StudyHighlightInput,
  type StudyNoteInput,
  type SubjectInput,
} from '@/lib/validation';
import type { Database } from '@/services/supabase/database.types';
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

type ProfileRow = Database['public']['Tables']['profiles']['Row'];
type SubjectRow = Database['public']['Tables']['subjects']['Row'];
type ResourceRow = Database['public']['Tables']['resources']['Row'];
type ExamEventRow = Database['public']['Tables']['exam_events']['Row'];
type StudyNoteRow = Database['public']['Tables']['study_notes']['Row'];
type StudyHighlightRow = Database['public']['Tables']['study_highlights']['Row'];
type StudyBookmarkRow = Database['public']['Tables']['study_bookmarks']['Row'];
type StudyHistoryRow = Database['public']['Tables']['study_history']['Row'];
type AnnouncementRow = Database['public']['Tables']['announcements']['Row'];

function mapAnnouncement(row: AnnouncementRow, subjectIds: string[]): Announcement {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    announcementType: row.announcement_type,
    priority: row.priority,
    status: row.status,
    publishAt: row.publish_at,
    expiresAt: row.expires_at,
    subjectIds,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function fetchAnnouncementSubjectMap(
  supabase: SupabaseClient<Database>,
  announcementIds: string[],
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (announcementIds.length === 0) return map;

  const { data, error } = await supabase
    .from('announcement_subjects')
    .select('announcement_id, subject_id')
    .in('announcement_id', announcementIds);

  throwIfError(error);
  for (const row of data ?? []) {
    const list = map.get(row.announcement_id) ?? [];
    list.push(row.subject_id);
    map.set(row.announcement_id, list);
  }
  return map;
}

function mapProfile(row: ProfileRow): AdminProfile {
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSubject(row: SubjectRow): Subject {
  return {
    id: row.id,
    nameAr: row.name_ar,
    nameEn: row.name_en,
    descriptionAr: row.description_ar,
    descriptionEn: row.description_en,
    instructorName: row.instructor_name,
    coverImage: row.cover_image,
    pastelVariant: row.pastel_variant,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapResource(row: ResourceRow): Resource {
  return {
    id: row.id,
    subjectId: row.subject_id,
    category: row.category,
    titleAr: row.title_ar,
    titleEn: row.title_en,
    descriptionAr: row.description_ar,
    descriptionEn: row.description_en,
    storageBucket: row.storage_bucket,
    storagePath: row.storage_path,
    driveFileId: row.drive_file_id,
    driveViewUrl: row.drive_view_url,
    driveDownloadUrl: row.drive_download_url,
    fileName: row.file_name,
    mimeType: row.mime_type,
    fileSizeBytes: row.file_size_bytes,
    uploadedAt: row.uploaded_at,
    isPublished: row.is_published,
    sortOrder: row.sort_order,
    createdBy: row.created_by,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapExamEvent(row: ExamEventRow): ExamEvent {
  return {
    id: row.id,
    subjectId: row.subject_id,
    titleAr: row.title_ar,
    titleEn: row.title_en,
    examDate: row.exam_date,
    examTime: row.exam_time,
    endTime: row.end_time,
    location: row.location,
    isPublished: row.is_published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapStudyNote(row: StudyNoteRow): StudyNote {
  return {
    id: row.id,
    studentId: row.student_id,
    subjectId: row.subject_id,
    resourceId: row.resource_id,
    pageNumber: row.page_number,
    title: row.title,
    content: row.content,
    noteType: row.note_type,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapStudyHighlight(row: StudyHighlightRow): StudyHighlight {
  return {
    id: row.id,
    studentId: row.student_id,
    resourceId: row.resource_id,
    pageNumber: row.page_number,
    selectedText: row.selected_text,
    annotationNote: row.annotation_note,
    color: row.color,
    positionData: row.position_data,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapStudyBookmark(row: StudyBookmarkRow): StudyBookmark {
  return {
    id: row.id,
    studentId: row.student_id,
    resourceId: row.resource_id,
    pageNumber: row.page_number,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapStudyHistory(row: StudyHistoryRow): StudyHistoryEntry {
  return {
    id: row.id,
    studentId: row.student_id,
    resourceId: row.resource_id,
    lastPage: row.last_page,
    lastOpenedAt: row.last_opened_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function throwIfError(error: { message: string; code?: string } | null): void {
  if (error) {
    throw new DataAccessError(error.message, error.code);
  }
}

export class SupabasePublicDataClient implements PublicDataRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async listPublishedSubjects(): Promise<Subject[]> {
    const { data, error } = await this.supabase
      .from('subjects')
      .select('*')
      .eq('is_published', true)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    throwIfError(error);
    return (data ?? []).map(mapSubject);
  }

  async getPublishedSubjectById(id: string): Promise<Subject | null> {
    const { data, error } = await this.supabase
      .from('subjects')
      .select('*')
      .eq('id', id)
      .eq('is_published', true)
      .maybeSingle();

    throwIfError(error);
    return data ? mapSubject(data) : null;
  }

  async listPublishedResources(
    subjectId: string,
    category?: ResourceCategory,
  ): Promise<Resource[]> {
    let query = this.supabase
      .from('resources')
      .select('*')
      .eq('subject_id', subjectId)
      .eq('is_published', true);

    if (category) {
      query = query.eq('category', category);
    }

    const { data, error } = await query
      .order('sort_order', { ascending: true })
      .order('uploaded_at', { ascending: false });

    throwIfError(error);
    return (data ?? []).map(mapResource);
  }

  async listAllPublishedResources(): Promise<Resource[]> {
    const { data, error } = await this.supabase
      .from('resources')
      .select('*')
      .eq('is_published', true)
      .order('uploaded_at', { ascending: false });

    throwIfError(error);
    return (data ?? []).map(mapResource);
  }

  async getPublishedResourceById(
    id: string,
  ): Promise<PublishedResourceWithSubject | null> {
    const { data: resData, error: resError } = await this.supabase
      .from('resources')
      .select('*')
      .eq('id', id)
      .eq('is_published', true)
      .maybeSingle();

    throwIfError(resError);
    if (!resData) return null;

    const subject = await this.getPublishedSubjectById(resData.subject_id);
    if (!subject) return null;

    return {
      resource: mapResource(resData),
      subject,
    };
  }

  async listExamEvents(): Promise<ExamEvent[]> {
    const { data, error } = await this.supabase
      .from('exam_events')
      .select('*')
      .eq('is_published', true)
      .order('exam_date', { ascending: true });

    throwIfError(error);
    return (data ?? []).map(mapExamEvent);
  }

  async listPublishedAnnouncements(
    options: { subjectId?: string; limit?: number } = {},
  ): Promise<Announcement[]> {
    const nowIso = new Date().toISOString();

    if (options.subjectId) {
      if (!isValidUuid(options.subjectId)) return [];
      const { data: links, error: linksError } = await this.supabase
        .from('announcement_subjects')
        .select('announcement_id')
        .eq('subject_id', options.subjectId);

      throwIfError(linksError);
      const ids = Array.from(new Set((links ?? []).map((l) => l.announcement_id)));
      if (ids.length === 0) return [];

      let query = this.supabase
        .from('announcements')
        .select('*')
        .in('id', ids)
        .in('status', ['published', 'scheduled'])
        .lte('publish_at', nowIso)
        .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
        .order('publish_at', { ascending: false });

      if (options.limit && options.limit > 0) {
        query = query.limit(options.limit);
      }

      const { data, error } = await query;
      throwIfError(error);
      const rows = data ?? [];
      const subjectMap = await fetchAnnouncementSubjectMap(
        this.supabase,
        rows.map((r) => r.id),
      );
      return rows.map((row) => mapAnnouncement(row, subjectMap.get(row.id) ?? []));
    }

    let query = this.supabase
      .from('announcements')
      .select('*')
      .in('status', ['published', 'scheduled'])
      .lte('publish_at', nowIso)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .order('publish_at', { ascending: false });

    if (options.limit && options.limit > 0) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;
    throwIfError(error);
    const rows = data ?? [];
    const subjectMap = await fetchAnnouncementSubjectMap(
      this.supabase,
      rows.map((r) => r.id),
    );
    return rows.map((row) => mapAnnouncement(row, subjectMap.get(row.id) ?? []));
  }

  async getPublishedAnnouncementById(id: string): Promise<Announcement | null> {
    if (!isValidUuid(id)) return null;
    const nowIso = new Date().toISOString();

    const { data, error } = await this.supabase
      .from('announcements')
      .select('*')
      .eq('id', id)
      .in('status', ['published', 'scheduled'])
      .lte('publish_at', nowIso)
      .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
      .maybeSingle();

    throwIfError(error);
    if (!data) return null;

    const subjectMap = await fetchAnnouncementSubjectMap(this.supabase, [data.id]);
    return mapAnnouncement(data, subjectMap.get(data.id) ?? []);
  }

  async search(query: SearchQuery): Promise<SearchResult> {
    const rawTerm = query.term?.trim() ?? '';
    const sanitizedTerm = rawTerm.replace(/[,%()]/g, ' ').trim();
    const pattern = sanitizedTerm ? `%${sanitizedTerm}%` : null;

    let subjectsQuery = this.supabase
      .from('subjects')
      .select('*')
      .eq('is_published', true);

    if (query.subjectId) {
      subjectsQuery = subjectsQuery.eq('id', query.subjectId);
    }
    if (pattern) {
      subjectsQuery = subjectsQuery.or(`name_en.ilike.${pattern},name_ar.ilike.${pattern}`);
    }

    let resourcesQuery = this.supabase
      .from('resources')
      .select('*')
      .eq('is_published', true);

    if (query.subjectId) {
      resourcesQuery = resourcesQuery.eq('subject_id', query.subjectId);
    }
    if (query.category) {
      resourcesQuery = resourcesQuery.eq('category', query.category);
    }
    if (pattern) {
      resourcesQuery = resourcesQuery.or(`title_en.ilike.${pattern},title_ar.ilike.${pattern}`);
    }

    const [subjectsRes, resourcesRes] = await Promise.all([
      query.category
        ? Promise.resolve({ data: [] as SubjectRow[], error: null })
        : subjectsQuery.order('sort_order', { ascending: true }),
      resourcesQuery.order('uploaded_at', { ascending: false }).limit(50),
    ]);

    throwIfError(subjectsRes.error);
    throwIfError(resourcesRes.error);

    return {
      subjects: (subjectsRes.data ?? []).map(mapSubject),
      resources: (resourcesRes.data ?? []).map(mapResource),
    };
  }
}

export class SupabaseAdminDataClient implements AdminDataRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async getOverviewStats(): Promise<AdminOverviewStats> {
    const todayIso = new Date().toISOString().slice(0, 10);

    const [subjectsRes, resourcesRes, examsRes, recentRes] = await Promise.all([
      this.supabase.from('subjects').select('id, is_published'),
      this.supabase.from('resources').select('id, is_published'),
      this.supabase
        .from('exam_events')
        .select('id')
        .eq('is_published', true)
        .gte('exam_date', todayIso),
      this.supabase
        .from('resources')
        .select('*')
        .order('uploaded_at', { ascending: false })
        .limit(5),
    ]);

    throwIfError(subjectsRes.error);
    throwIfError(resourcesRes.error);
    throwIfError(examsRes.error);
    throwIfError(recentRes.error);

    const subjects = subjectsRes.data ?? [];
    const resources = resourcesRes.data ?? [];

    return {
      subjectCount: subjects.length,
      publishedSubjectCount: subjects.filter((s) => s.is_published).length,
      resourceCount: resources.length,
      publishedResourceCount: resources.filter((r) => r.is_published).length,
      upcomingExamCount: (examsRes.data ?? []).length,
      recentResources: (recentRes.data ?? []).map(mapResource),
    };
  }

  async listAllSubjects(): Promise<Subject[]> {
    const { data, error } = await this.supabase
      .from('subjects')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    throwIfError(error);
    return (data ?? []).map(mapSubject);
  }

  async createSubject(input: SubjectInput): Promise<Subject> {
    const parsed = validateSubjectInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError('Validation failed for subject.', 'VALIDATION_ERROR', parsed.errors);
    }

    const { data, error } = await this.supabase
      .from('subjects')
      .insert({
        name_ar: parsed.data.nameAr,
        name_en: parsed.data.nameEn,
        description_ar: parsed.data.descriptionAr ?? null,
        description_en: parsed.data.descriptionEn ?? null,
        instructor_name: parsed.data.instructorName ?? null,
        cover_image: parsed.data.coverImage ?? null,
        pastel_variant: parsed.data.pastelVariant,
        is_published: parsed.data.isPublished,
        sort_order: parsed.data.sortOrder,
      })
      .select('*')
      .single();

    throwIfError(error);
    return mapSubject(data!);
  }

  async updateSubject(id: string, input: SubjectInput): Promise<Subject> {
    const parsed = validateSubjectInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError('Validation failed for subject.', 'VALIDATION_ERROR', parsed.errors);
    }

    const { data, error } = await this.supabase
      .from('subjects')
      .update({
        name_ar: parsed.data.nameAr,
        name_en: parsed.data.nameEn,
        description_ar: parsed.data.descriptionAr ?? null,
        description_en: parsed.data.descriptionEn ?? null,
        instructor_name: parsed.data.instructorName ?? null,
        cover_image: parsed.data.coverImage ?? null,
        pastel_variant: parsed.data.pastelVariant,
        is_published: parsed.data.isPublished,
        sort_order: parsed.data.sortOrder,
      })
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    return mapSubject(data!);
  }

  async deleteSubject(id: string): Promise<void> {
    const { error } = await this.supabase.from('subjects').delete().eq('id', id);
    throwIfError(error);
  }

  async listAllResources(subjectId?: string): Promise<Resource[]> {
    let query = this.supabase.from('resources').select('*');
    if (subjectId) {
      query = query.eq('subject_id', subjectId);
    }
    const { data, error } = await query
      .order('sort_order', { ascending: true })
      .order('uploaded_at', { ascending: false });

    throwIfError(error);
    return (data ?? []).map(mapResource);
  }

  async createResource(input: ResourceInput, createdBy?: string | null): Promise<Resource> {
    const parsed = validateResourceInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for resource.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('resources')
      .insert({
        subject_id: parsed.data.subjectId,
        category: parsed.data.category,
        title_ar: parsed.data.titleAr,
        title_en: parsed.data.titleEn,
        description_ar: parsed.data.descriptionAr ?? null,
        description_en: parsed.data.descriptionEn ?? null,
        storage_bucket: parsed.data.storageBucket ?? 'batchhub-resources',
        storage_path: parsed.data.storagePath ?? null,
        drive_file_id: parsed.data.driveFileId ?? null,
        drive_view_url: parsed.data.driveViewUrl ?? null,
        drive_download_url: parsed.data.driveDownloadUrl ?? null,
        file_name: parsed.data.fileName ?? null,
        mime_type: parsed.data.mimeType ?? null,
        file_size_bytes: parsed.data.fileSizeBytes ?? null,
        uploaded_at: parsed.data.uploadedAt ?? new Date().toISOString(),
        is_published: parsed.data.isPublished,
        sort_order: parsed.data.sortOrder,
        created_by: createdBy ?? null,
      })
      .select('*')
      .single();

    throwIfError(error);
    return mapResource(data!);
  }

  async updateResource(id: string, input: ResourceInput): Promise<Resource> {
    const parsed = validateResourceInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for resource.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('resources')
      .update({
        subject_id: parsed.data.subjectId,
        category: parsed.data.category,
        title_ar: parsed.data.titleAr,
        title_en: parsed.data.titleEn,
        description_ar: parsed.data.descriptionAr ?? null,
        description_en: parsed.data.descriptionEn ?? null,
        storage_bucket: parsed.data.storageBucket ?? 'batchhub-resources',
        storage_path: parsed.data.storagePath ?? null,
        drive_file_id: parsed.data.driveFileId ?? null,
        drive_view_url: parsed.data.driveViewUrl ?? null,
        drive_download_url: parsed.data.driveDownloadUrl ?? null,
        file_name: parsed.data.fileName ?? null,
        mime_type: parsed.data.mimeType ?? null,
        file_size_bytes: parsed.data.fileSizeBytes ?? null,
        uploaded_at: parsed.data.uploadedAt ?? undefined,
        is_published: parsed.data.isPublished,
        sort_order: parsed.data.sortOrder,
      })
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    return mapResource(data!);
  }

  async deleteResource(id: string): Promise<void> {
    const { error } = await this.supabase.from('resources').delete().eq('id', id);
    throwIfError(error);
  }

  async listAllExamEvents(): Promise<ExamEvent[]> {
    const { data, error } = await this.supabase
      .from('exam_events')
      .select('*')
      .order('exam_date', { ascending: true });

    throwIfError(error);
    return (data ?? []).map(mapExamEvent);
  }

  async createExamEvent(input: ExamEventInput): Promise<ExamEvent> {
    const parsed = validateExamEventInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for exam event.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('exam_events')
      .insert({
        subject_id: parsed.data.subjectId,
        title_ar: parsed.data.titleAr ?? null,
        title_en: parsed.data.titleEn ?? null,
        exam_date: parsed.data.examDate,
        exam_time: parsed.data.examTime ?? null,
        end_time: parsed.data.endTime ?? null,
        location: parsed.data.location ?? null,
        is_published: parsed.data.isPublished,
      })
      .select('*')
      .single();

    throwIfError(error);
    return mapExamEvent(data!);
  }

  async updateExamEvent(id: string, input: ExamEventInput): Promise<ExamEvent> {
    const parsed = validateExamEventInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for exam event.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('exam_events')
      .update({
        subject_id: parsed.data.subjectId,
        title_ar: parsed.data.titleAr ?? null,
        title_en: parsed.data.titleEn ?? null,
        exam_date: parsed.data.examDate,
        exam_time: parsed.data.examTime ?? null,
        end_time: parsed.data.endTime ?? null,
        location: parsed.data.location ?? null,
        is_published: parsed.data.isPublished,
      })
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    return mapExamEvent(data!);
  }

  async deleteExamEvent(id: string): Promise<void> {
    const { error } = await this.supabase.from('exam_events').delete().eq('id', id);
    throwIfError(error);
  }

  async listAdminProfiles(): Promise<AdminProfile[]> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: true });

    throwIfError(error);
    return (data ?? []).map(mapProfile);
  }

  async updateAdminProfile(
    id: string,
    patch: { role?: AdminRole; isActive?: boolean },
  ): Promise<AdminProfile> {
    const updatePayload: Database['public']['Tables']['profiles']['Update'] = {};
    if (patch.role !== undefined) {
      updatePayload.role = patch.role;
    }
    if (patch.isActive !== undefined) {
      updatePayload.is_active = patch.isActive;
    }

    const { data, error } = await this.supabase
      .from('profiles')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    return mapProfile(data!);
  }

  async listAllAnnouncements(): Promise<Announcement[]> {
    const { data, error } = await this.supabase
      .from('announcements')
      .select('*')
      .order('publish_at', { ascending: false })
      .order('created_at', { ascending: false });

    throwIfError(error);
    const rows = data ?? [];
    const subjectMap = await fetchAnnouncementSubjectMap(
      this.supabase,
      rows.map((r) => r.id),
    );
    return rows.map((row) => mapAnnouncement(row, subjectMap.get(row.id) ?? []));
  }

  private async syncAnnouncementSubjects(
    announcementId: string,
    subjectIds: string[],
  ): Promise<void> {
    const { error: deleteError } = await this.supabase
      .from('announcement_subjects')
      .delete()
      .eq('announcement_id', announcementId);
    throwIfError(deleteError);

    if (subjectIds.length > 0) {
      const { error: insertError } = await this.supabase
        .from('announcement_subjects')
        .insert(
          subjectIds.map((subjectId) => ({
            announcement_id: announcementId,
            subject_id: subjectId,
          })),
        );
      throwIfError(insertError);
    }
  }

  async createAnnouncement(
    input: AnnouncementInput,
    createdBy?: string | null,
  ): Promise<Announcement> {
    const parsed = validateAnnouncementInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for announcement.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('announcements')
      .insert({
        title: parsed.data.title,
        content: parsed.data.content,
        announcement_type: parsed.data.announcementType,
        priority: parsed.data.priority,
        status: parsed.data.status,
        publish_at: parsed.data.publishAt,
        expires_at: parsed.data.expiresAt ?? null,
        created_by: createdBy ?? null,
      })
      .select('*')
      .single();

    throwIfError(error);
    await this.syncAnnouncementSubjects(data!.id, parsed.data.subjectIds);
    return mapAnnouncement(data!, parsed.data.subjectIds);
  }

  async updateAnnouncement(id: string, input: AnnouncementInput): Promise<Announcement> {
    const parsed = validateAnnouncementInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for announcement.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('announcements')
      .update({
        title: parsed.data.title,
        content: parsed.data.content,
        announcement_type: parsed.data.announcementType,
        priority: parsed.data.priority,
        status: parsed.data.status,
        publish_at: parsed.data.publishAt,
        expires_at: parsed.data.expiresAt ?? null,
      })
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    await this.syncAnnouncementSubjects(data!.id, parsed.data.subjectIds);
    return mapAnnouncement(data!, parsed.data.subjectIds);
  }

  async deleteAnnouncement(id: string): Promise<void> {
    const { error } = await this.supabase.from('announcements').delete().eq('id', id);
    throwIfError(error);
  }
}

const COVER_BUCKET = 'subject-covers';

export class SupabaseCoverStorageService implements CoverStorageService {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async uploadSubjectCover(file: File, subjectKey = 'subject'): Promise<string> {
    const validationError = validateCoverImageFile(file);
    if (validationError) {
      throw new DataAccessError(validationError, 'VALIDATION_ERROR');
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const safePrefix = subjectKey.replace(/[^a-zA-Z0-9_-]/g, '');
    const objectPath = `${safePrefix}-${Date.now()}.${ext}`;

    const { error } = await this.supabase.storage
      .from(COVER_BUCKET)
      .upload(objectPath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    throwIfError(error);

    const { data } = this.supabase.storage.from(COVER_BUCKET).getPublicUrl(objectPath);
    return data.publicUrl;
  }

  async deleteSubjectCover(publicUrl: string): Promise<void> {
    const marker = `/storage/v1/object/public/${COVER_BUCKET}/`;
    const index = publicUrl.indexOf(marker);
    if (index === -1) return;

    const objectPath = decodeURIComponent(publicUrl.slice(index + marker.length));
    if (!objectPath) return;

    const { error } = await this.supabase.storage.from(COVER_BUCKET).remove([objectPath]);
    throwIfError(error);
  }
}

export class SupabaseStudentStudyClient implements StudentStudyRepository {
  constructor(private readonly supabase: SupabaseClient<Database>) {}

  async listNotes(filter: StudyNotesFilter = {}): Promise<StudyNote[]> {
    let query = this.supabase.from('study_notes').select('*');

    if (filter.noteType) {
      query = query.eq('note_type', filter.noteType);
    }
    if (filter.subjectId) {
      query = query.eq('subject_id', filter.subjectId);
    }
    if (filter.resourceId) {
      query = query.eq('resource_id', filter.resourceId);
    }
    if (filter.pageNumber != null) {
      query = query.eq('page_number', filter.pageNumber);
    }

    query = query.order('updated_at', { ascending: false });
    if (filter.limit != null) {
      query = query.limit(filter.limit);
    }

    const { data, error } = await query;
    throwIfError(error);
    return (data ?? []).map(mapStudyNote);
  }

  async createNote(studentId: string, input: StudyNoteInput): Promise<StudyNote> {
    const parsed = validateStudyNoteInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for study note.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('study_notes')
      .insert({
        student_id: studentId,
        subject_id: parsed.data.subjectId ?? null,
        resource_id: parsed.data.resourceId ?? null,
        page_number: parsed.data.pageNumber ?? null,
        title: parsed.data.title,
        content: parsed.data.content,
        note_type: parsed.data.noteType,
      })
      .select('*')
      .single();

    throwIfError(error);
    return mapStudyNote(data!);
  }

  async updateNote(id: string, input: StudyNoteInput): Promise<StudyNote> {
    const parsed = validateStudyNoteInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for study note.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('study_notes')
      .update({
        subject_id: parsed.data.subjectId ?? null,
        resource_id: parsed.data.resourceId ?? null,
        page_number: parsed.data.pageNumber ?? null,
        title: parsed.data.title,
        content: parsed.data.content,
        note_type: parsed.data.noteType,
      })
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    return mapStudyNote(data!);
  }

  async deleteNote(id: string): Promise<void> {
    const { error } = await this.supabase.from('study_notes').delete().eq('id', id);
    throwIfError(error);
  }

  async listHighlights(filter: StudyHighlightsFilter = {}): Promise<StudyHighlight[]> {
    let query = this.supabase.from('study_highlights').select('*');

    if (filter.resourceId) {
      query = query.eq('resource_id', filter.resourceId);
    }
    if (filter.pageNumber != null) {
      query = query.eq('page_number', filter.pageNumber);
    }

    query = query.order('page_number', { ascending: true }).order('created_at', {
      ascending: true,
    });

    if (filter.limit != null) {
      query = query.limit(filter.limit);
    }

    const { data, error } = await query;
    throwIfError(error);
    return (data ?? []).map(mapStudyHighlight);
  }

  async createHighlight(
    studentId: string,
    input: StudyHighlightInput,
  ): Promise<StudyHighlight> {
    const parsed = validateStudyHighlightInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for highlight.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('study_highlights')
      .insert({
        student_id: studentId,
        resource_id: parsed.data.resourceId,
        page_number: parsed.data.pageNumber,
        selected_text: parsed.data.selectedText,
        annotation_note: parsed.data.annotationNote ?? null,
        color: parsed.data.color,
        position_data: parsed.data.positionData,
      })
      .select('*')
      .single();

    throwIfError(error);
    return mapStudyHighlight(data!);
  }

  async updateHighlight(
    id: string,
    patch: { annotationNote?: string | null; color?: HighlightColor },
  ): Promise<StudyHighlight> {
    const updatePayload: Database['public']['Tables']['study_highlights']['Update'] = {};
    if (patch.annotationNote !== undefined) {
      const cleaned = patch.annotationNote?.trim() ?? '';
      if (cleaned.length > 5000) {
        throw new DataAccessError(
          'Annotation note must be 5,000 characters or fewer.',
          'VALIDATION_ERROR',
        );
      }
      updatePayload.annotation_note = cleaned.length > 0 ? cleaned : null;
    }
    if (patch.color !== undefined) {
      if (!isValidHighlightColor(patch.color)) {
        throw new DataAccessError('Invalid highlight color.', 'VALIDATION_ERROR');
      }
      updatePayload.color = patch.color;
    }

    const { data, error } = await this.supabase
      .from('study_highlights')
      .update(updatePayload)
      .eq('id', id)
      .select('*')
      .single();

    throwIfError(error);
    return mapStudyHighlight(data!);
  }

  async deleteHighlight(id: string): Promise<void> {
    const { error } = await this.supabase.from('study_highlights').delete().eq('id', id);
    throwIfError(error);
  }

  async listBookmarks(filter: StudyBookmarksFilter = {}): Promise<StudyBookmark[]> {
    let query = this.supabase.from('study_bookmarks').select('*');
    if (filter.resourceId) {
      query = query.eq('resource_id', filter.resourceId);
    }
    const { data, error } = await query
      .order('updated_at', { ascending: false })
      .order('page_number', { ascending: true });
    throwIfError(error);
    return (data ?? []).map(mapStudyBookmark);
  }

  async upsertBookmark(
    studentId: string,
    input: StudyBookmarkInput,
  ): Promise<StudyBookmark> {
    const parsed = validateStudyBookmarkInput(input);
    if (!parsed.ok || !parsed.data) {
      throw new DataAccessError(
        'Validation failed for bookmark.',
        'VALIDATION_ERROR',
        parsed.errors,
      );
    }

    const { data, error } = await this.supabase
      .from('study_bookmarks')
      .upsert(
        {
          student_id: studentId,
          resource_id: parsed.data.resourceId,
          page_number: parsed.data.pageNumber,
          title: parsed.data.title ?? null,
        },
        { onConflict: 'student_id,resource_id,page_number' },
      )
      .select('*')
      .single();

    throwIfError(error);
    return mapStudyBookmark(data!);
  }

  async deleteBookmark(id: string): Promise<void> {
    const { error } = await this.supabase.from('study_bookmarks').delete().eq('id', id);
    throwIfError(error);
  }

  async listStudyHistory(limit = 30): Promise<StudyHistoryEntry[]> {
    const { data, error } = await this.supabase
      .from('study_history')
      .select('*')
      .order('last_opened_at', { ascending: false })
      .limit(limit);
    throwIfError(error);
    return (data ?? []).map(mapStudyHistory);
  }

  async recordStudyProgress(
    studentId: string,
    resourceId: string,
    lastPage: number,
  ): Promise<StudyHistoryEntry> {
    if (!isValidUuid(resourceId)) {
      throw new DataAccessError('Invalid resource ID for study history.', 'VALIDATION_ERROR');
    }
    const safePage = Number.isInteger(lastPage) && lastPage >= 1 ? lastPage : 1;

    const { data, error } = await this.supabase
      .from('study_history')
      .upsert(
        {
          student_id: studentId,
          resource_id: resourceId,
          last_page: safePage,
          last_opened_at: new Date().toISOString(),
        },
        { onConflict: 'student_id,resource_id' },
      )
      .select('*')
      .single();

    throwIfError(error);
    return mapStudyHistory(data!);
  }

  async clearStudyHistory(): Promise<void> {
    const { error } = await this.supabase
      .from('study_history')
      .delete()
      .not('id', 'is', null);
    throwIfError(error);
  }
}
