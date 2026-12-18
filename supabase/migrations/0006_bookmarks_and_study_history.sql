-- ============================================================================
-- BatchHub Migration 0006: Bookmarks & Private Study History
-- - Adds `public.study_bookmarks` and `public.study_history`
-- - Enforces strict per-student RLS (requires registered student_profile)
-- - Never exposes private bookmarks or study history to public/anon or admins
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Study Bookmarks (page-level bookmarks for published resources)
-- ----------------------------------------------------------------------------
CREATE TABLE public.study_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  page_number integer NOT NULL CHECK (page_number >= 1),
  title text CHECK (title IS NULL OR char_length(btrim(title)) <= 160),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT study_bookmarks_unique_student_resource_page UNIQUE (
    student_id,
    resource_id,
    page_number
  )
);

CREATE INDEX idx_study_bookmarks_student_updated
  ON public.study_bookmarks (student_id, updated_at DESC);

CREATE INDEX idx_study_bookmarks_student_resource
  ON public.study_bookmarks (student_id, resource_id, page_number);

CREATE TRIGGER trg_study_bookmarks_updated_at
BEFORE UPDATE ON public.study_bookmarks
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Private Study History (last opened resource & last viewed page)
-- ----------------------------------------------------------------------------
CREATE TABLE public.study_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.student_profiles(id) ON DELETE CASCADE,
  resource_id uuid NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  last_page integer NOT NULL DEFAULT 1 CHECK (last_page >= 1),
  last_opened_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT study_history_unique_student_resource UNIQUE (student_id, resource_id)
);

CREATE INDEX idx_study_history_student_opened
  ON public.study_history (student_id, last_opened_at DESC);

CREATE TRIGGER trg_study_history_updated_at
BEFORE UPDATE ON public.study_history
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Strict Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.study_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.study_history ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.study_bookmarks,
  public.study_history
TO authenticated;

-- study_bookmarks: strictly owner-only registered students
CREATE POLICY "Students can view own bookmarks"
  ON public.study_bookmarks
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can create own bookmarks"
  ON public.study_bookmarks
  FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can update own bookmarks"
  ON public.study_bookmarks
  FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student())
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can delete own bookmarks"
  ON public.study_bookmarks
  FOR DELETE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());

-- study_history: strictly owner-only registered students
CREATE POLICY "Students can view own study history"
  ON public.study_history
  FOR SELECT
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can create own study history"
  ON public.study_history
  FOR INSERT
  TO authenticated
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can update own study history"
  ON public.study_history
  FOR UPDATE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student())
  WITH CHECK (student_id = auth.uid() AND public.is_registered_student());

CREATE POLICY "Students can delete own study history"
  ON public.study_history
  FOR DELETE
  TO authenticated
  USING (student_id = auth.uid() AND public.is_registered_student());
