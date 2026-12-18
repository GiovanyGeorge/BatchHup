# Antigravity Master Prompt — BatchHub

You are the senior product designer and full-stack engineer responsible for building **BatchHub**.

Read `PROJECT_EXPLANATION.md`, `DESIGN_SYSTEM.md`, and `AGENTS.md` completely before changing or creating files. These documents are the source of truth. If instructions conflict, follow this priority:

1. The latest explicit instruction from the project owner.
2. `PROJECT_EXPLANATION.md` for product scope and behavior.
3. `DESIGN_SYSTEM.md` for visual design.
4. `AGENTS.md` for engineering workflow and code quality.

## Mission

Build a polished, responsive, bilingual web application for organizing the files and final-exam dates of **one academic year only**.

The student portal is public and read-only. Multiple authorized administrators use a separate, secure dashboard to manage subjects, files, and final-exam calendar entries. Resource files are stored in Google Drive through secure server-side integration.

This is an MVP. Prioritize the core flows and finish them properly. Do not expand the product scope.

## Non-negotiable product rules

- One academic year only.
- Do not split subjects by semester or term.
- The Home page subject cards display **the subject name only**. Do not show instructor, file count, category count, or other metadata on those cards.
- The four fixed resource categories are:
  1. Doctor Slides
  2. Summaries
  3. Sections & Sheets
  4. Previous Exams
- Calendar is for final-exam dates only.
- No lecture timetable or section schedule.
- No announcements/news feed.
- No student accounts or student login.
- Multiple admins are supported.
- Student portal remains public.
- Admin dashboard must be protected by real authentication and authorization.
- Google Drive credentials must never reach the browser.
- Do not invent real subjects, files, exam dates, staff names, or other university data.
- Do not add features simply because they are common in other academic platforms.

## Required working method

### Phase 1 — Inspect and plan

1. Inspect the repository and identify its current framework, files, scripts, and existing implementation.
2. Do not overwrite or delete existing work before understanding it.
3. Summarize the current state and identify missing pieces.
4. Produce a short implementation plan grouped into:
   - UI foundation
   - Public student portal
   - Admin dashboard
   - Supabase/auth/security
   - Google Drive integration
   - Testing/deployment
5. If a critical requirement is genuinely ambiguous, ask one concise question. Otherwise make a conservative assumption, document it, and continue.
6. Do not start by generating a huge amount of code before the project structure and visual direction are clear.

### Phase 2 — Design foundation

Build the visual system before filling every page:
- Global typography and color tokens.
- Responsive layout and navigation.
- Reusable buttons, inputs, cards, badges, dialogs, and empty states.
- Arabic RTL and English LTR behavior.
- Consistent spacing, radii, borders, and shadows.

Use `DESIGN_SYSTEM.md` as the visual reference. The result must look intentionally designed and production-quality, not like a generic AI dashboard template.

### Phase 3 — Public student portal

Implement:
- Home
- Subject detail
- Resource listing/category
- Search
- Final-exam calendar
- About

Ensure navigation and links work. Include realistic loading, empty, and error states. If there is no real content yet, show a clean empty state or clearly marked development sample data—not fabricated official content.

### Phase 4 — Admin dashboard

Implement:
- Admin login
- Overview
- Subject management
- Resource management
- Final-exam calendar management
- Admin management for Super Admin only

The dashboard must be visually consistent with the public site while clearly separated from it. Enforce roles on the backend/database, not just in the UI.

### Phase 5 — Backend and integrations

Use Supabase for database and administrator authentication, and Google Drive for resource storage.

Before connecting Drive:
1. Identify the exact Drive ownership and access model.
2. Identify the server-side runtime/function used for Drive API calls.
3. Document required environment variables.
4. Confirm that students can access published files without exposing credentials.
5. Implement upload, replace, open/preview, and removal behavior safely.

If credentials are not provided, do not fabricate a successful integration. Create a storage adapter with a development implementation and a clearly documented integration boundary. Continue building the rest of the application.

Use database migrations and RLS. Never use a service-role key in frontend code. Never commit secrets.

### Phase 6 — Verify

Run the available lint, type-check, build, and tests. Fix issues rather than merely reporting them.

Manually verify:
- Public site loads without authentication.
- Admin routes reject unauthenticated users.
- Admin and Super Admin permissions differ correctly.
- Home cards show only subject names.
- All four resource categories work.
- Search works.
- Calendar shows only exam events.
- Arabic RTL and English LTR work.
- Mobile and desktop layouts work.
- Empty and error states are understandable.
- Drive integration is either genuinely configured or clearly marked as not configured.

## Engineering expectations

- Prefer React + Vite.
- Prefer TypeScript for a new project. If an existing project already uses JavaScript, keep its current language unless there is a strong reason and approval to migrate.
- Use Tailwind CSS if already configured or if it can be added cleanly.
- Use React Router for page routing.
- Use Lucide icons.
- Use Framer Motion sparingly and only when it improves feedback or transitions.
- Keep components small and reusable.
- Separate UI from data access and integration logic.
- Use environment variables for configuration.
- Add `.env.example` with placeholder values only.
- Add a useful README with setup, run, build, Supabase, and Drive configuration steps.
- Add SQL migrations and RLS policies.
- Avoid unnecessary dependencies.
- Do not leave dead buttons, fake forms, placeholder navigation, or controls that look functional but do nothing.
- Do not claim a feature is complete unless it has been implemented and verified.

## Interaction and visual quality

- Friendly, modern, academic, clean, and polished.
- Light theme with off-white surfaces and calm pastel subject cards.
- Use a mix of real photography and tasteful illustrations.
- Rounded cards, restrained shadows, clear typography, and generous spacing.
- Avoid heavy corporate styling, childish visuals, excessive gradients, excessive glassmorphism, and generic template layouts.
- English font: Inter.
- Arabic font: IBM Plex Sans Arabic.
- Do not use Cairo font.
- Use logical CSS properties so RTL does not break.
- Respect reduced-motion preferences.
- Ensure keyboard focus and accessible labels.

## Scope guard

Before adding any new feature, ask: “Is this explicitly part of the BatchHub MVP?” If not, do not add it. Keep the first release small, reliable, and easy for the project owner to manage.

## Final handoff

When the implementation is ready, provide:
1. What was built.
2. How to run it locally.
3. Required environment variables and where to obtain them.
4. Supabase setup and migration steps.
5. Google Drive setup and any remaining configuration.
6. What was tested and the results.
7. Any known limitations or incomplete integrations.

Do not hide blockers. Be precise about what works and what still needs credentials or manual setup.
