import type {
  AdminRole,
  AnnouncementPriority,
  AnnouncementStatus,
  AnnouncementType,
  HighlightColor,
  HighlightPositionData,
  PastelVariant,
  ResourceCategory,
  StudyNoteType,
} from '@/types/domain';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          role: AdminRole;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role?: AdminRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          role?: AdminRole;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      subjects: {
        Row: {
          id: string;
          name_ar: string;
          name_en: string;
          description_ar: string | null;
          description_en: string | null;
          instructor_name: string | null;
          cover_image: string | null;
          pastel_variant: PastelVariant;
          is_published: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name_ar: string;
          name_en: string;
          description_ar?: string | null;
          description_en?: string | null;
          instructor_name?: string | null;
          cover_image?: string | null;
          pastel_variant?: PastelVariant;
          is_published?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string | null;
          description_en?: string | null;
          instructor_name?: string | null;
          cover_image?: string | null;
          pastel_variant?: PastelVariant;
          is_published?: boolean;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      resources: {
        Row: {
          id: string;
          subject_id: string;
          category: ResourceCategory;
          title_ar: string;
          title_en: string;
          description_ar: string | null;
          description_en: string | null;
          storage_bucket: string;
          storage_path: string | null;
          drive_file_id: string | null;
          drive_view_url: string | null;
          drive_download_url: string | null;
          file_name: string | null;
          mime_type: string | null;
          file_size_bytes: number | null;
          uploaded_at: string;
          is_published: boolean;
          sort_order: number;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subject_id: string;
          category: ResourceCategory;
          title_ar: string;
          title_en: string;
          description_ar?: string | null;
          description_en?: string | null;
          storage_bucket?: string;
          storage_path?: string | null;
          drive_file_id?: string | null;
          drive_view_url?: string | null;
          drive_download_url?: string | null;
          file_name?: string | null;
          mime_type?: string | null;
          file_size_bytes?: number | null;
          uploaded_at?: string;
          is_published?: boolean;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          category?: ResourceCategory;
          title_ar?: string;
          title_en?: string;
          description_ar?: string | null;
          description_en?: string | null;
          storage_bucket?: string;
          storage_path?: string | null;
          drive_file_id?: string | null;
          drive_view_url?: string | null;
          drive_download_url?: string | null;
          file_name?: string | null;
          mime_type?: string | null;
          file_size_bytes?: number | null;
          uploaded_at?: string;
          is_published?: boolean;
          sort_order?: number;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'resources_subject_id_fkey';
            columns: ['subject_id'];
            isOneToOne: false;
            referencedRelation: 'subjects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'resources_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      exam_events: {
        Row: {
          id: string;
          subject_id: string;
          title_ar: string | null;
          title_en: string | null;
          exam_date: string;
          exam_time: string | null;
          end_time: string | null;
          location: string | null;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          subject_id: string;
          title_ar?: string | null;
          title_en?: string | null;
          exam_date: string;
          exam_time?: string | null;
          end_time?: string | null;
          location?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          subject_id?: string;
          title_ar?: string | null;
          title_en?: string | null;
          exam_date?: string;
          exam_time?: string | null;
          end_time?: string | null;
          location?: string | null;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exam_events_subject_id_fkey';
            columns: ['subject_id'];
            isOneToOne: false;
            referencedRelation: 'subjects';
            referencedColumns: ['id'];
          },
        ];
      };
      student_profiles: {
        Row: {
          id: string;
          display_name: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      study_notes: {
        Row: {
          id: string;
          student_id: string;
          subject_id: string | null;
          resource_id: string | null;
          page_number: number | null;
          title: string;
          content: string;
          note_type: StudyNoteType;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          subject_id?: string | null;
          resource_id?: string | null;
          page_number?: number | null;
          title: string;
          content?: string;
          note_type: StudyNoteType;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          subject_id?: string | null;
          resource_id?: string | null;
          page_number?: number | null;
          title?: string;
          content?: string;
          note_type?: StudyNoteType;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'study_notes_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'student_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      study_highlights: {
        Row: {
          id: string;
          student_id: string;
          resource_id: string;
          page_number: number;
          selected_text: string;
          annotation_note: string | null;
          color: HighlightColor;
          position_data: HighlightPositionData;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          resource_id: string;
          page_number: number;
          selected_text: string;
          annotation_note?: string | null;
          color?: HighlightColor;
          position_data: HighlightPositionData;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          resource_id?: string;
          page_number?: number;
          selected_text?: string;
          annotation_note?: string | null;
          color?: HighlightColor;
          position_data?: HighlightPositionData;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'study_highlights_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'student_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      study_bookmarks: {
        Row: {
          id: string;
          student_id: string;
          resource_id: string;
          page_number: number;
          title: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          resource_id: string;
          page_number: number;
          title?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          resource_id?: string;
          page_number?: number;
          title?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'study_bookmarks_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'student_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      study_history: {
        Row: {
          id: string;
          student_id: string;
          resource_id: string;
          last_page: number;
          last_opened_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          resource_id: string;
          last_page?: number;
          last_opened_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          resource_id?: string;
          last_page?: number;
          last_opened_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'study_history_student_id_fkey';
            columns: ['student_id'];
            isOneToOne: false;
            referencedRelation: 'student_profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      announcements: {
        Row: {
          id: string;
          title: string;
          content: string;
          announcement_type: AnnouncementType;
          priority: AnnouncementPriority;
          status: AnnouncementStatus;
          publish_at: string;
          expires_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          content: string;
          announcement_type?: AnnouncementType;
          priority?: AnnouncementPriority;
          status?: AnnouncementStatus;
          publish_at?: string;
          expires_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          content?: string;
          announcement_type?: AnnouncementType;
          priority?: AnnouncementPriority;
          status?: AnnouncementStatus;
          publish_at?: string;
          expires_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'announcements_created_by_fkey';
            columns: ['created_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      announcement_subjects: {
        Row: {
          announcement_id: string;
          subject_id: string;
          created_at: string;
        };
        Insert: {
          announcement_id: string;
          subject_id: string;
          created_at?: string;
        };
        Update: {
          announcement_id?: string;
          subject_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'announcement_subjects_announcement_id_fkey';
            columns: ['announcement_id'];
            isOneToOne: false;
            referencedRelation: 'announcements';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'announcement_subjects_subject_id_fkey';
            columns: ['subject_id'];
            isOneToOne: false;
            referencedRelation: 'subjects';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_active_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_super_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_registered_student: {
        Args: Record<string, never>;
        Returns: boolean;
      };
      is_announcement_publicly_visible: {
        Args: { target_id: string };
        Returns: boolean;
      };
    };
    Enums: {
      admin_role: AdminRole;
      resource_category: ResourceCategory;
      pastel_variant: PastelVariant;
      study_note_type: StudyNoteType;
      highlight_color: HighlightColor;
      announcement_type: AnnouncementType;
      announcement_priority: AnnouncementPriority;
      announcement_status: AnnouncementStatus;
    };
  };
}
