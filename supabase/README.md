# BatchHub Supabase Setup

## 1. Apply Database & Storage Migrations

Run the migration scripts in order inside the **Supabase Dashboard → SQL Editor** (or via Supabase CLI `supabase db push`):

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_rls_and_storage.sql`
3. `supabase/migrations/0003_phase3_exams_and_drive_urls.sql`
4. `supabase/migrations/0004_supabase_resources_storage.sql`
5. `supabase/migrations/0005_student_study_workspace.sql`
6. `supabase/migrations/0006_bookmarks_and_study_history.sql`

This creates:
- Tables: `profiles` (admins), `subjects`, `resources`, `exam_events`, `student_profiles`, `study_notes`, `study_highlights`, `study_bookmarks`, `study_history`
- Fixed enums: `admin_role`, `resource_category`, `pastel_variant`, `study_note_type`, `highlight_color`
- Row Level Security (RLS) policies protecting admin writes, ensuring students only read published subjects/resources/exams, and locking `student_profiles`, `study_notes`, and `study_highlights` strictly to their owning `auth.uid()`
- Public Storage bucket `subject-covers` (5 MB image limit, admin-only upload/delete)
- Private Storage bucket `batchhub-resources` (50 MB configurable limit, signed URL access gated by RLS)

## 2. Authentication Settings (Student Signup & Admin Separation)

- **Student Signup (Phase 4):** Students sign up via `/student/login` using Supabase Email/Password Auth, which only creates a row in `public.student_profiles`. Students **cannot** insert into `public.profiles` (admins) and **cannot** access `/admin/*` routes.
- In **Supabase Dashboard → Authentication → URL Configuration**, add your site URL and redirect URLs (e.g. `http://localhost:5173/student/reset-password` and your production `/student/reset-password` URL) so password reset emails redirect cleanly back to BatchHub.
- Confirm **Email provider** is enabled in **Authentication → Providers → Email**.

## 3. Bootstrap the First Super Admin

1. Create your first admin user in **Supabase Dashboard → Authentication → Users → Add User**.
2. Copy the user's UUID and email, then run in **SQL Editor**:

```sql
INSERT INTO public.profiles (id, email, role, is_active)
VALUES ('<AUTH_USER_UUID>', 'admin@example.com', 'super_admin', true)
ON CONFLICT (id) DO UPDATE
SET role = 'super_admin', is_active = true;
```

After this, the Super Admin can sign in to `/admin` and manage subjects, upload files to `batchhub-resources`, manage exam dates, and invite additional `admin` or `super_admin` accounts.
