-- ============================================================================
-- BatchHub Migration 0005: Student Profiles, Study Notes & Highlights (Phase 4)
-- - Completely separates student_profiles from administrator profiles
-- - Enforces strict per-student RLS (students only access their own rows)
-- - Admins do NOT receive access to student personal notes or highlights
-- ============================================================================

CREATE TYPE public.study_note_type AS ENUM ('page_note', 'external_note');

CREATE TYPE public.highlight_color AS ENUM (
  'butter',
  'mint',
  'sky',
  'lavender',
  'peach'
);

-- ----------------------------------------------------------------------------
-- 1. Student Profiles (separate from public.profiles used for admins)
-- ----------------------------------------------------------------------------
CREATE TABLE public.student_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(btrim(display_name)) BETWEEN 1 AND 80),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_student_profiles_updated_at
BEFORE UPDATE ON public.student_profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Helper check ensuring caller has an active student profile
CREATE OR REPLACE FUNCTION public.is_registered_student()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.student_profiles
    WHERE id = auth.uid()
  );
$$;

-- ----------------------------------------------------------------------------
-- 2. Study Notes (page_note linked to resource/page, or standalone external_note)
-- ----------------------------------------------------------------------------
CREATE TABLE public.study_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  subject_id uuid REFERENCES public.subjects(id) ON DELETE SET NULL,
  resource_id uuid REFERENCES public.resources(id) ON DELETE SET NULL,
  page_number integer CHECK (page_number IS NULL OR page_number >= 1),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 180),
  content text NOT NULL DEFAULT '' CHECK (char_length(content) <= 20000),
  note_type public.study_note_type NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT study_notes_type_requirements CHECK (
    (note_type = 'page_note' AND resource_id IS NOT NULL AND page_number IS NOT NULL)
    OR (note_type = 'external_note')
  )
);

CREATE INDEX idx_study_notes_student_updated
  ON public.study_notes (student_id, updated_at DESC);

CREATE INDEX idx_study_notes_student_type
  ON public.study_notes (student_id, note_type, updated_at DESC);

CREATE INDEX idx_study_notes_student_resource_page
  ON public.study_notes (student_id, resource_id, page_number)
  WHERE resource_id IS NOT NULL;

CREATE INDEX idx_study_notes_student_subject
  ON public.study_notes (student_id, subject_id)
  WHERE subject_id IS NOT NULL;

CREATE TRIGGER trg_study_notes_updated_at
BEFORE UPDATE ON public.study_notes
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Study Highlights (page-relative JSONB coordinates for PDF text selection)
-- ----------------------------------------------------------------------------
CREATE TABLE public.study_highlights (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  page_number integer NOT NULL CHECK (page_number >= 1),
  selected_text text NOT NULL CHECK (char_length(btrim(selected_text)) BETWEEN 1 AND 4000),
  annotation_note text CHECK (annotation_note IS NULL OR char_length(annotation_note) <= 5000),
  color public.highlight_color NOT NULL DEFAULT 'butter',
  position_data jsonb NOT NULL CHECK (
    jsonb_typeof(position_data) = 'object'
    AND jsonb_typeof(position_data->'rects') = 'array'
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_study_highlights_student_resource_page
  ON public.study_highlights (student_id, resource_id, page_number);

CREATE INDEX idx_study_highlights_student_updated
  ON public.study_highlights (student_id, updated_at DESC);

CREATE TRIGGER trg_study_highlights_updated_at
BEFORE UPDATE ON public.study_highlights
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Strict Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.student_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_highlights ENABLE ROW LEVEL SECURITY;

-- Only authenticated users get table grants (anon is denied completely)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.student_profiles,
  public.study_notes,
  public.study_highlights
TO authenticated;

-- student_profiles: owner-only
CREATE POLICY "Students can view own profile"
  ON public.student_profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Students can create own profile"
  ON public.student_profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "Students can update own profile"
  ON public.student_profiles
  FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Students can delete own profile"
  ON public.student_profiles
  FOR DELETE
  TO authenticated
  USING (id = auth.uid());

-- study_notes: owner-only (and requires registered student_profile)
CREATE POLICY "Students can view own study notes"
  ON public.study_notes
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can create own study notes"
  ON public.study_notes
  FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can update own study notes"
  ON public.study_notes
  FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student())
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can delete own study notes"
  ON public.study_notes
  FOR DELETE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());

-- study_highlights: owner-only (and requires registered student_profile)
CREATE POLICY "Students can view own study highlights"
  ON public.study_highlights
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can create own study highlights"
  ON public.study_highlights
  FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can update own study highlights"
  ON public.study_highlights
  FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student())
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can delete own study highlights"
  ON public.study_highlights
  FOR DELETE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());
