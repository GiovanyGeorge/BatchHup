-- ============================================================================
-- BatchHub Migration 0004: Replace Google Drive with Supabase Storage
-- - Creates private bucket `batchhub-resources`
-- - Adds `storage_bucket` and `storage_path` columns to `public.resources`
-- - Preserves any existing `drive_file_id` rows safely
-- - Enforces strict RLS on `storage.objects` for `batchhub-resources`
-- ============================================================================

-- 1. Extend public.resources for Supabase Storage object metadata
ALTER TABLE public.resources
  ADD COLUMN IF NOT EXISTS storage_bucket text NOT NULL DEFAULT 'batchhub-resources',
  ADD COLUMN IF NOT EXISTS storage_path text;

-- Safely make drive_file_id optional for new Supabase Storage uploads while
-- guaranteeing every resource still has a non-empty storage_path or drive_file_id
ALTER TABLE public.resources
  ALTER COLUMN drive_file_id DROP NOT NULL;

DO $$
DECLARE
  chk_name text;
BEGIN
  SELECT con.conname
    INTO chk_name
    FROM pg_constraint con
    JOIN pg_class rel ON rel.oid = con.conrelid
    JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
   WHERE nsp.nspname = 'public'
     AND rel.relname = 'resources'
     AND con.contype = 'c'
     AND pg_get_constraintdef(con.oid) ILIKE '%drive_file_id%';

  IF chk_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.resources DROP CONSTRAINT %I', chk_name);
  END IF;
END $$;

ALTER TABLE public.resources
  DROP CONSTRAINT IF EXISTS resources_file_reference_check;

ALTER TABLE public.resources
  ADD CONSTRAINT resources_file_reference_check
  CHECK (char_length(btrim(COALESCE(storage_path, drive_file_id, ''))) > 0);

CREATE INDEX IF NOT EXISTS idx_resources_storage_path
  ON public.resources (storage_bucket, storage_path)
  WHERE storage_path IS NOT NULL;

-- 2. Create private `batchhub-resources` bucket (50 MB default limit)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'batchhub-resources',
  'batchhub-resources',
  false,
  52428800,
  ARRAY[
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
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 3. Storage RLS Policies for `batchhub-resources`
DROP POLICY IF EXISTS "Public can read published resource objects" ON storage.objects;
CREATE POLICY "Public can read published resource objects"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (
    bucket_id = 'batchhub-resources'
    AND EXISTS (
      SELECT 1
      FROM public.resources r
      JOIN public.subjects s ON s.id = r.subject_id
      WHERE r.storage_bucket = 'batchhub-resources'
        AND r.storage_path = storage.objects.name
        AND r.is_published = true
        AND s.is_published = true
    )
  );

DROP POLICY IF EXISTS "Active admins can read all resource objects" ON storage.objects;
CREATE POLICY "Active admins can read all resource objects"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'batchhub-resources'
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "Active admins can upload resource objects" ON storage.objects;
CREATE POLICY "Active admins can upload resource objects"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'batchhub-resources'
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "Active admins can update resource objects" ON storage.objects;
CREATE POLICY "Active admins can update resource objects"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'batchhub-resources'
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id = 'batchhub-resources'
    AND public.is_active_admin()
  );

DROP POLICY IF EXISTS "Active admins can delete resource objects" ON storage.objects;
CREATE POLICY "Active admins can delete resource objects"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'batchhub-resources'
    AND public.is_active_admin()
  );
