-- ============================================================================
-- BatchHub Migration 0007: Announcements System
-- - Adds `public.announcements` and `public.announcement_subjects`
-- - Enforces strict RLS for public visitors, active admins, and super admins
-- - Scheduled announcements stay hidden until `publish_at <= now()`
-- - Expired announcements stay hidden once `expires_at <= now()`
-- - Association policies never expose unpublished announcements or subjects
-- ============================================================================

-- Announcement classification enums
CREATE TYPE public.announcement_type AS ENUM (
  'general',
  'exam',
  'new_material',
  'important',
  'update'
);

CREATE TYPE public.announcement_priority AS ENUM (
  'normal',
  'important',
  'urgent'
);

CREATE TYPE public.announcement_status AS ENUM (
  'draft',
  'scheduled',
  'published',
  'archived'
);

-- ----------------------------------------------------------------------------
-- 1. Announcements
-- ----------------------------------------------------------------------------
CREATE TABLE public.announcements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  content text NOT NULL CHECK (char_length(btrim(content)) BETWEEN 1 AND 10000),
  announcement_type public.announcement_type NOT NULL DEFAULT 'general',
  priority public.announcement_priority NOT NULL DEFAULT 'normal',
  status public.announcement_status NOT NULL DEFAULT 'draft',
  publish_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT announcements_expires_after_publish CHECK (
    expires_at IS NULL OR expires_at > publish_at
  )
);

CREATE INDEX idx_announcements_visibility_publish
  ON public.announcements (status, publish_at DESC, expires_at);

CREATE INDEX idx_announcements_type_priority
  ON public.announcements (announcement_type, priority);

CREATE INDEX idx_announcements_created_by
  ON public.announcements (created_by);

CREATE TRIGGER trg_announcements_updated_at
BEFORE UPDATE ON public.announcements
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Announcement ↔ Subject Many-to-Many Join Table
--    No rows = General announcement (all students)
--    1+ rows = Targeted to those specific subject(s)
-- ----------------------------------------------------------------------------
CREATE TABLE public.announcement_subjects (
  announcement_id uuid NOT NULL REFERENCES public.announcements(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (announcement_id, subject_id)
);

CREATE INDEX idx_announcement_subjects_subject
  ON public.announcement_subjects (subject_id, announcement_id);

-- ----------------------------------------------------------------------------
-- 3. Row Level Security (RLS)
-- ----------------------------------------------------------------------------
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_subjects ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE
  public.announcements,
  public.announcement_subjects
TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.announcements,
  public.announcement_subjects
TO authenticated;

-- Helper: returns true if an announcement is currently visible to students/public.
-- SECURITY DEFINER prevents RLS recursion when referenced from join-table policies.
CREATE OR REPLACE FUNCTION public.is_announcement_publicly_visible(target_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.announcements a
    WHERE a.id = target_id
      AND a.status IN ('published', 'scheduled')
      AND a.publish_at <= now()
      AND (a.expires_at IS NULL OR a.expires_at > now())
  );
$$;

-- announcements policies
CREATE POLICY "Public can read currently visible announcements"
  ON public.announcements
  FOR SELECT
  TO anon, authenticated
  USING (
    status IN ('published', 'scheduled')
    AND publish_at <= now()
    AND (expires_at IS NULL OR expires_at > now())
  );

CREATE POLICY "Active admins can read all announcements"
  ON public.announcements
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Active admins can insert announcements"
  ON public.announcements
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can update announcements"
  ON public.announcements
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can delete announcements"
  ON public.announcements
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());

-- announcement_subjects policies
CREATE POLICY "Public can read subject links for visible announcements and published subjects"
  ON public.announcement_subjects
  FOR SELECT
  TO anon, authenticated
  USING (
    public.is_announcement_publicly_visible(announcement_id)
    AND EXISTS (
      SELECT 1
      FROM public.subjects s
      WHERE s.id = announcement_subjects.subject_id
        AND s.is_published = true
    )
  );

CREATE POLICY "Active admins can read all announcement subject links"
  ON public.announcement_subjects
  FOR SELECT
  TO authenticated
  USING (public.is_active_admin());

CREATE POLICY "Active admins can insert announcement subject links"
  ON public.announcement_subjects
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can update announcement subject links"
  ON public.announcement_subjects
  FOR UPDATE
  TO authenticated
  USING (public.is_active_admin())
  WITH CHECK (public.is_active_admin());

CREATE POLICY "Active admins can delete announcement subject links"
  ON public.announcement_subjects
  FOR DELETE
  TO authenticated
  USING (public.is_active_admin());
