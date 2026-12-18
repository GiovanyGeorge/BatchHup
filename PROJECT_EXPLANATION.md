# BatchHub — Project Explanation

## 1. What is BatchHub?

BatchHub is a lightweight, bilingual web platform for organizing and sharing the academic files of **one academic year** in a single, easy-to-use place.

The main problem it solves is that students currently receive files through multiple WhatsApp and Telegram groups, making important material difficult to find later. BatchHub gives students one public link where they can browse subjects, open resource categories, search for files, and check final-exam dates.

**BatchHub is a files-first platform.** It is not an LMS, a social network, or a course-management system.

## 2. Product scope

### Included in the first release

- One academic year only.
- All subjects for that year appear together; do not split them into semesters or terms.
- Public student portal: students do not need accounts.
- Multiple administrators can sign in to a protected admin dashboard.
- Administrators manage subjects, resources, and final-exam calendar entries.
- Resource files are stored in Google Drive.
- Search across subject names and resource titles.
- Arabic and English interface with a language switcher.
- Correct RTL layout in Arabic and LTR layout in English.
- Responsive layout for phones, tablets, and laptops.

### Explicitly out of scope

Do not add these unless the project owner asks later:

- Lecture or section timetable.
- Semester/term selection.
- Announcements or news feed.
- Student accounts, profiles, or student roles.
- Chat, comments, likes, or social features.
- Attendance, grades, assignments, or quizzes.
- Payments or subscriptions.
- Multiple academic years or multiple faculties.
- AI-generated summaries or automatic file processing.

## 3. Student portal

The student portal is public and read-only.

### Navigation

- Home
- Calendar
- Search
- About
- Language switcher

Do not add a Schedule page.

### Home page

- A welcoming hero area with a relevant Computer Science / IT visual.
- A clear search field.
- A subjects section.
- Subject cards use calm pastel variations and show **the subject name only** as their text content.
- Do not show instructor names, file counts, semester labels, or extra metadata on subject cards.
- Each subject card may use a relevant subject image/illustration as its visual background or image area, while keeping the subject name as the only displayed text.
- Subject cards navigate to the relevant subject page.

### Subject page

Show:
- Subject cover image.
- Subject name in the selected language.
- Optional short description and instructor information if entered by an administrator; these details belong on the subject page, not the Home subject card.
- Four resource categories, in this order:
  1. Doctor Slides
  2. Summaries
  3. Sections & Sheets
  4. Previous Exams

Each category opens a resource listing for that subject and category.

### Resource listing

Each resource item can show:
- Resource title.
- File format/type.
- File size, when available.
- Upload date.
- Preview action when the file type and Drive permissions support preview.
- Download/open action.

Include useful sorting (newest first) and simple filtering where appropriate. Never show fake file metadata. If a field is unavailable, omit it or show a clear neutral fallback.

### Calendar

- Calendar is for final-exam dates only.
- Monthly calendar view.
- Highlight dates that have exam entries.
- Selecting an exam date shows the subject, date, time, and location/room if supplied.
- Do not add lectures, sections, assignment deadlines, reminders, or general events.

### Search

Search subject names and resource titles. Provide filters for subject and resource category. Search results link to the corresponding subject or resource.

### About

A short explanation of BatchHub and its purpose. Keep it simple and factual.

## 4. Admin dashboard

The admin dashboard is separate from the student experience and must be protected by real authentication.

### Roles

- **Super Admin:** full control, including managing administrator accounts and roles.
- **Admin:** can manage subjects, resources, and exam calendar entries.
- Support multiple administrator accounts.

Do not rely on hiding dashboard links in the frontend as security. Enforce authorization on the server/database side.

### Dashboard sections

1. **Login**
   - Secure administrator sign-in.
   - No public administrator registration.
2. **Overview**
   - Useful summary cards such as subject count, resource count, and upcoming exam count.
   - Recent uploads and quick actions.
   - These counts are dashboard-only and must not appear on Home subject cards.
3. **Subjects**
   - Create, edit, publish/unpublish, reorder, and archive/delete subjects as appropriate.
   - Store Arabic and English names.
   - Optional Arabic and English descriptions.
   - Optional instructor name.
   - Subject image/cover.
   - Published status and display order.
4. **Resources**
   - Upload a file.
   - Choose subject and one of the four fixed categories.
   - Enter Arabic and English titles; description is optional.
   - Edit metadata, replace a file, publish/unpublish, reorder, or remove a resource.
   - Store the Google Drive file ID and safe access/preview information, not exposed credentials.
5. **Exam calendar**
   - Create, edit, and remove final-exam entries.
   - Fields: subject, date, time, and optional location/room.
6. **Admin management**
   - Super Admin only.
   - Invite/add an administrator by email, assign role, and disable access.
   - No public sign-up.

## 5. Visual direction

The visual style should feel friendly, modern, academic, and polished—not corporate-heavy and not childish.

- Light theme.
- Off-white / warm neutral page background.
- Calm pastel colors for subject cards.
- Rounded cards and restrained shadows.
- Clear typography and comfortable spacing.
- A mixture of real photography and tasteful illustrations.
- Strong responsive behavior.
- Avoid generic AI-generated-looking layouts, excessive gradients, excessive glassmorphism, and unnecessary decoration.

Suggested fonts:
- English: Inter.
- Arabic: IBM Plex Sans Arabic.
- Do not use Cairo font.

Use consistent icons (Lucide), subtle purposeful animation, and a small number of reusable components.

## 6. Suggested technology

Preferred frontend:
- React
- Vite
- TypeScript is preferred for maintainability; if the project is already JavaScript, do not migrate without approval.
- Tailwind CSS
- React Router
- Lucide icons
- Framer Motion only for subtle transitions

Backend/data:
- Supabase Database for application data.
- Supabase Auth for administrator authentication.
- Supabase Row Level Security (RLS) for authorization.
- Google Drive for resource file storage.
- A secure server-side function/API for Google Drive operations.
- Vercel or another suitable free-tier host for deployment.

### Important Google Drive security requirement

Never put Google service-account credentials, OAuth client secrets, refresh tokens, or privileged Drive credentials in frontend code, browser storage, public environment variables, or a committed file.

The browser should call a secure server-side endpoint for uploads and file operations. The server validates the administrator's Supabase session and role before using Drive credentials.

Before implementing Drive integration, confirm the chosen Drive ownership model and permissions. Files must be accessible to students through the intended public read-only flow without exposing private credentials. Do not assume a personal Drive folder can be safely used as a public file host without checking permissions, quotas, and deployment constraints.

If Google Drive credentials or configuration are not available yet, implement a clearly separated storage service interface and a safe development/mock mode. Do not pretend uploads are connected when they are not.

## 7. Core data model (suggested)

- `profiles`
  - `id` (matches authenticated user ID)
  - `email`
  - `role` (`super_admin` or `admin`)
  - `is_active`
  - timestamps
- `subjects`
  - `id`
  - `name_ar`, `name_en`
  - optional `description_ar`, `description_en`
  - optional `instructor_name`
  - optional `cover_image`
  - `is_published`
  - `sort_order`
  - timestamps
- `resources`
  - `id`
  - `subject_id`
  - `category` (one of the four fixed categories)
  - `title_ar`, `title_en`
  - optional descriptions
  - `drive_file_id`
  - optional file name, MIME type, size, and upload date
  - `is_published`
  - `sort_order`
  - `created_by`
  - timestamps
- `exam_events`
  - `id`
  - `subject_id`
  - `exam_date`
  - optional `exam_time`
  - optional `location`
  - timestamps

Use constraints, indexes, foreign keys, and RLS policies. Keep the category values fixed and validated. Avoid storing secrets in database rows.

## 8. Localization and accessibility

- Arabic is a first-class language, not an afterthought.
- Switching language must update text, direction, alignment, navigation, and layout correctly.
- Persist the selected language locally in the browser.
- Use semantic HTML, keyboard-accessible controls, visible focus states, descriptive labels, and sufficient contrast.
- Do not hardcode left/right spacing in ways that break RTL; use logical CSS properties where possible.

## 9. Quality expectations

- Build a coherent, working product, not just static mockups.
- Keep student pages fast and simple.
- Show loading, empty, error, and success states.
- Validate forms on both client and server.
- Confirm destructive actions.
- Handle missing images and unavailable Drive previews gracefully.
- Do not fabricate subjects, exam dates, files, counts, or administrator data. Use clearly labeled sample data only in development.
- Do not expose admin routes or data to unauthenticated users.
- Keep secrets out of Git.
- Add a README with setup instructions and an `.env.example` containing placeholder names only.
- Add database migrations and explain how to configure Supabase and Google Drive.
- Test the main student and admin flows before declaring the project complete.

## 10. Definition of done for the MVP

The first release is ready when:

1. A visitor can open the public site without signing in.
2. The visitor can browse published subjects.
3. Each subject shows the four resource categories.
4. Published resources can be opened/downloaded through the intended Drive flow.
5. Search works for subject names and resource titles.
6. The calendar shows only final exams.
7. Arabic/English switching works with correct RTL/LTR.
8. The layout works on mobile and desktop.
9. Multiple authorized admins can sign in.
10. Admins can manage subjects, resources, and exam entries according to their roles.
11. Super Admin can manage admin access.
12. Database rules and server endpoints enforce access securely.
13. No unrequested features have been added.
