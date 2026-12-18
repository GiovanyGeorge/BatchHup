import { getSupabaseClient } from '@/services/supabase/client';
import type {
  AdminDataRepository,
  CoverStorageService,
  PublicDataRepository,
  StudentStudyRepository,
} from './DataClient';
import {
  DevFallbackAdminDataClient,
  DevFallbackCoverStorageService,
  DevFallbackPublicDataClient,
  DevFallbackStudentStudyClient,
} from './DevDataClient';
import {
  SupabaseAdminDataClient,
  SupabaseCoverStorageService,
  SupabasePublicDataClient,
  SupabaseStudentStudyClient,
} from './SupabaseDataClient';

const supabase = getSupabaseClient();

export const publicDataClient: PublicDataRepository = supabase
  ? new SupabasePublicDataClient(supabase)
  : new DevFallbackPublicDataClient();

export const adminDataClient: AdminDataRepository = supabase
  ? new SupabaseAdminDataClient(supabase)
  : new DevFallbackAdminDataClient();

export const coverStorageService: CoverStorageService = supabase
  ? new SupabaseCoverStorageService(supabase)
  : new DevFallbackCoverStorageService();

export const studentStudyClient: StudentStudyRepository = supabase
  ? new SupabaseStudentStudyClient(supabase)
  : new DevFallbackStudentStudyClient();

export { DataAccessError } from './DataClient';
export type {
  AdminDataRepository,
  AdminOverviewStats,
  CoverStorageService,
  PublicDataRepository,
  PublishedResourceWithSubject,
  SearchQuery,
  SearchResult,
  StudyBookmarksFilter,
  StudentStudyRepository,
  StudyHighlightsFilter,
  StudyNotesFilter,
} from './DataClient';
