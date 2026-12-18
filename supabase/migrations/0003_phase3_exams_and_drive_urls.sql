-- ============================================================================
-- BatchHub Phase 3 Schema Additions
-- - Resource Drive URLs (optional explicit viewer/download URLs)
-- - Exam event titles (AR/EN), start/end times, and publish toggle
-- - Updated RLS policy on exam_events so unpublished exams stay hidden publicly
-- ============================================================================

ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS drive_view_url text,
  ADD COLUMN IF NOT EXISTS drive_download_url text;

ALTER TABLE public.exam_events
  ADD COLUMN IF NOT EXISTS title_ar text,
  ADD COLUMN IF NOT EXISTS title_en text,
  ADD COLUMN IF NOT EXISTS end_time text,
  ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT true;

CREATE INDEX IF NOT EXISTS idx_exam_events_published_date
  ON public.exam_events (is_published, exam_date);

-- Ensure PostgREST roles have table-level privileges (RLS remains the row boundary)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.subjects, public.resources, public.exam_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.subjects,
  public.resources,
  public.exam_events
TO authenticated;

-- Replace public exam_events read policy to enforce exam is_published = true as well
DROP POLICY IF EXISTS "Public can read exam events of published subjects" ON public.exam_events;

CREATE POLICY "Public can read published exam events of published subjects"
  ON public.exam_events
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.subjects s
      WHERE s.id = exam_events.subject_id
        AND s.is_published = true
    )
  );
