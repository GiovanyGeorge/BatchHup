# BatchHub Design System

## Brand feeling

Friendly · Modern · Academic · Clean · Calm · Trustworthy

The interface should feel like a well-designed student resource hub. Avoid both corporate admin-template styling and childish school-themed visuals.

## Visual foundations

- Theme: light only for MVP.
- Main background: warm off-white.
- Surfaces: white or very light neutral.
- Cards: calm pastel color variations, used with restraint.
- Text: dark slate/ink for strong readability.
- Primary accent: a confident blue/indigo family.
- Secondary accents: muted lavender, soft blue, sage, pale peach, and butter yellow.
- Borders: subtle neutral borders.
- Shadows: soft and restrained; do not make every element float.
- Corners: rounded, consistent, not excessively pill-shaped.

Create actual design tokens in code and use them consistently. Do not scatter arbitrary hex values throughout components.

## Typography

- English: Inter.
- Arabic: IBM Plex Sans Arabic.
- Do not use Cairo.
- Use a clear type scale: display/hero, page title, section title, card title, body, caption.
- Keep Arabic line height comfortable.
- Avoid overly small text, especially on mobile.

## Layout

- Responsive from small mobile screens to wide desktop screens.
- Use a centered content container with a sensible maximum width.
- Maintain consistent horizontal gutters.
- Use a clear spacing scale.
- Prefer CSS logical properties (`margin-inline`, `padding-inline`, `inset-inline`) over left/right-specific properties.
- Navigation must adapt cleanly to mobile.

## Subject cards

Critical rule: Home subject cards show **only the subject name** as text.

- A subject image or tasteful illustration may provide visual identity.
- Use a controlled set of pastel treatments, not random colors.
- Keep text readable over images/backgrounds.
- Do not show file counts, instructor names, semester labels, or metadata on Home cards.
- Make the whole card keyboard and pointer accessible.

## Imagery

Use a coherent mix of:
- Realistic academic/technology photography.
- Clean editorial illustrations where photography is not suitable.

Image direction:
- Computer science, programming, networks, AI, data, electronics, mathematics, and study-related visual themes.
- Avoid cliché stock-photo compositions when possible.
- Use consistent image aspect ratios and deliberate cropping.
- Add meaningful alt text.
- Provide graceful fallbacks if an image fails.

Do not generate or insert images that imply official university endorsement unless supplied by the project owner.

## Components

Build reusable components for:
- Primary/secondary/tertiary buttons.
- Text fields and search input.
- Subject card.
- Resource row/card.
- Category tile.
- Page header.
- Breadcrumbs.
- Language switcher.
- Navigation.
- Calendar day and exam detail panel.
- Modal/dialog and confirmation dialog.
- Toast/feedback message.
- Loading skeleton.
- Empty state.
- Error state.

## Motion

- Use short, subtle transitions for hover, focus, page entry, and opening panels.
- Motion should clarify state, not decorate every element.
- Avoid long loading animations or animations that make the app feel slow.
- Respect `prefers-reduced-motion`.

## RTL and localization

- Arabic must render as a complete RTL layout, not merely right-aligned text.
- English must render as LTR.
- Direction changes must apply to navigation, icons where direction matters, forms, menus, and page layout.
- Use translation keys rather than scattering conditional language strings throughout components.
- Ensure mixed Arabic/English filenames and technical terms remain readable.

## Responsive behavior

### Mobile
- Prioritize the search field and subject grid.
- Use compact navigation or a mobile menu.
- Keep touch targets comfortably sized.
- Avoid horizontal scrolling.
- Resource actions must remain easy to reach.

### Tablet
- Use a balanced two- or three-column subject grid depending on width.

### Desktop
- Use a spacious content container and a balanced subject grid.
- Do not stretch text lines excessively.
- Admin dashboard may use a sidebar on wide screens and a compact navigation pattern on smaller screens.

## Quality bar

Every screen must have deliberate hierarchy, alignment, spacing, and responsive behavior. Do not use placeholder gradients or random icon decoration as a substitute for design. Keep visual patterns consistent across student and admin areas.
