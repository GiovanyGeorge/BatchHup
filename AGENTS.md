# Repository Instructions for AI Coding Agents

These instructions apply to every AI coding agent working in this repository.

## Read first

Before making changes, read:
- `PROJECT_EXPLANATION.md`
- `ANTIGRAVITY_MASTER_PROMPT.md`
- `DESIGN_SYSTEM.md`

## Product constraints

- BatchHub serves one academic year only.
- No semester/term split.
- Home subject cards display the subject name only.
- The only resource categories are Doctor Slides, Summaries, Sections & Sheets, and Previous Exams.
- Calendar is for final exams only.
- Student portal is public and read-only.
- Admin dashboard requires authentication.
- Support multiple admins with Admin and Super Admin roles.
- Google Drive credentials stay server-side.
- Do not add schedules, announcements, student accounts, chat, grades, or unrelated features without explicit approval.

## Coding rules

- Inspect existing code before editing.
- Preserve working functionality.
- Prefer small, focused changes.
- Reuse components and design tokens.
- Keep data access separate from presentation.
- Validate inputs on the client and server.
- Handle loading, empty, success, and error states.
- Use accessible semantic HTML and keyboard navigation.
- Use CSS logical properties for RTL compatibility.
- Never commit secrets or real credentials.
- Never put Supabase service-role keys or privileged Google credentials in client-side code.
- Do not bypass RLS for convenience.
- Do not invent official content or report mock data as real.

## Before finishing a task

- Run relevant lint/type-check/build/test commands.
- Fix errors introduced by the change.
- Check mobile and desktop layouts where applicable.
- Check Arabic RTL and English LTR where applicable.
- Report exactly what changed and any remaining blockers.
