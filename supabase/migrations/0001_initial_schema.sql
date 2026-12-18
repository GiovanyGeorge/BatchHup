-- ============================================================================
-- BatchHub Initial Database Schema
-- Single academic year · No semester/term split · 4 fixed resource categories
-- ============================================================================

-- Role enum for multi-admin authorization
CREATE TYPE public.admin_role AS ENUM ('super_admin', 'admin');

-- Fixed resource categories (do not add unapproved categories)
CREATE TYPE public.resource_category AS ENUM (
  'doctor_slides',
  'summaries',
  'sections_sheets',
  'previous_exams'
);

-- Controlled pastel card variants
CREATE TYPE public.pastel_variant AS ENUM (
  'blue',
  'lavender',
  'sage',
  'peach',
  'butter'
);

-- Shared updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ----------------------------------------------------------------------------
-- 1. Administrator Profiles (linked to auth.users; no public registration)
-- ----------------------------------------------------------------------------
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE CHECK (char_length(btrim(email)) > 0),
  role public.admin_role NOT NULL DEFAULT 'admin',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 2. Subjects (one academic year, no semester/term columns)
-- ----------------------------------------------------------------------------
CREATE TABLE public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL CHECK (char_length(btrim(name_ar)) > 0),
  name_en text NOT NULL CHECK (char_length(btrim(name_en)) > 0),
  description_ar text,
  description_en text,
  instructor_name text,
  cover_image text,
  pastel_variant public.pastel_variant NOT NULL DEFAULT 'blue',
  is_published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_subjects_published_sort
  ON public.subjects (is_published, sort_order, created_at);

CREATE TRIGGER trg_subjects_updated_at
BEFORE UPDATE ON public.subjects
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Resources (stored in Google Drive; credentials never stored in DB)
-- ----------------------------------------------------------------------------
CREATE TABLE public.resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  category public.resource_category NOT NULL,
  title_ar text NOT NULL CHECK (char_length(btrim(title_ar)) > 0),
  title_en text NOT NULL CHECK (char_length(btrim(title_en)) > 0),
  description_ar text,
  description_en text,
  drive_file_id text NOT NULL CHECK (char_length(btrim(drive_file_id)) > 0),
  file_name text,
  mime_type text,
  file_size_bytes bigint CHECK (file_size_bytes IS NULL OR file_size_bytes >= 0),
  uploaded_at timestamptz NOT NULL DEFAULT now(),
  is_published boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_resources_subject_category_published
  ON public.resources (subject_id, category, is_published, sort_order, uploaded_at DESC);

CREATE INDEX idx_resources_uploaded_at
  ON public.resources (uploaded_at DESC);

CREATE TRIGGER trg_resources_updated_at
BEFORE UPDATE ON public.resources
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. Final Exam Calendar Events (final exams only)
-- ----------------------------------------------------------------------------
CREATE TABLE public.exam_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  exam_date date NOT NULL,
  exam_time text,
  location text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_exam_events_date
  ON public.exam_events (exam_date);

CREATE INDEX idx_exam_events_subject
  ON public.exam_events (subject_id);

CREATE TRIGGER trg_exam_events_updated_at
BEFORE UPDATE ON public.exam_events
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();
