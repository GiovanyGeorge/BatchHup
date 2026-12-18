-- ============================================================================
-- BatchHub Row Level Security (RLS) & Supabase Storage Policies
-- ============================================================================

-- Helper checks (SECURITY DEFINER avoids recursive RLS queries on profiles)
CREATE OR REPLACE FUNCTION public.is_active_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role IN ('admin', 'super_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND is_active = true
      AND role = 'super_admin'
  );
$$;

-- Prevent removing or demoting the last active super_admin
CREATE OR REPLACE FUNCTION public.prevent_last_super_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  remaining_super_admins integer;
BEGIN
  IF (TG_OP = 'DELETE' AND OLD.role = 'super_admin' AND OLD.is_active = true)
     OR (TG_OP = 'UPDATE' AND OLD.role = 'super_admin' AND OLD.is_active = true
         AND (NEW.role <> 'super_admin' OR NEW.is_active = false)) THEN
    SELECT count(*)
      INTO remaining_super_admins
      FROM public.profiles
     WHERE role = 'super_admin'
       AND is_active = true
       AND id <> OLD.id;

    IF remaining_super_admins = 0 THEN
      RAISE EXCEPTION 'Cannot deactivate or demote the last active super_admin';
    END IF;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_protect_last_super_admin
BEFORE UPDATE OR DELETE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.prevent_last_super_admin_removal();

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exam_events ENABLE ROW LEVEL SECURITY;

-- Ensure PostgREST roles have table-level privileges (RLS remains the row boundary)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.subjects, public.resources, public.exam_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.profiles,
  public.subjects,
  public.resources,
  public.exam_events
TO authenticated;

-- ----------------------------------------------------------------------------
-- Profiles Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (id = auth.uid());

CREATE POLICY "Super admins can view all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());

CREATE POLICY "Super admins can insert profiles"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins can update profiles"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

CREATE POLICY "Super admins can delete profiles"
  ON public.profiles
  FOR DELETE
  TO authenticated
  USING (public.is_super_admin() AND id <> auth.uid());

-- ----------------------------------------------------------------------------
-- Subjects Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Public can read published subjects"
  ON public.subjects
  FOR SELECT
  TO anon, authenticated
  USING (is_published = true);

CREATE POLICY "Active admins can read all subjects"
  ON public.subjects
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Active admins can insert subjects"
  ON public.subjects
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can update subjects"
  ON public.subjects
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can delete subjects"
  ON public.subjects
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- ----------------------------------------------------------------------------
-- Resources Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Public can read published resources of published subjects"
  ON public.resources
  FOR SELECT
  TO anon, authenticated
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1
      FROM public.subjects s
      WHERE s.id = resources.subject_id
        AND s.is_published = true
    )
  );

CREATE POLICY "Active admins can read all resources"
  ON public.resources
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Active admins can insert resources"
  ON public.resources
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can update resources"
  ON public.resources
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can delete resources"
  ON public.resources
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- ----------------------------------------------------------------------------
-- Exam Events Policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Public can read exam events of published subjects"
  ON public.exam_events
  FOR SELECT
  TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.subjects s
      WHERE s.id = exam_events.subject_id
        AND s.is_published = true
    )
  );

CREATE POLICY "Active admins can read all exam events"
  ON public.exam_events
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Active admins can insert exam events"
  ON public.exam_events
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can update exam events"
  ON public.exam_events
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can delete exam events"
  ON public.exam_events
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- ----------------------------------------------------------------------------
-- Supabase Storage: Public `subject-covers` Bucket
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'subject-covers',
  'subject-covers',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can view subject covers"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'subject-covers');

CREATE POLICY "Active admins can upload subject covers"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'subject-covers'
    AND public.is_active_admin()
  );

CREATE POLICY "Active admins can update subject covers"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'subject-covers'
    AND public.is_active_admin()
  )
  WITH CHECK (
    bucket_id = 'subject-covers'
    AND public.is_active_admin()
  );

CREATE POLICY "Active admins can delete subject covers"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'subject-covers'
    AND public.is_active_admin()
  );
