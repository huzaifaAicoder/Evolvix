# Evolvix — Architecture & Engineering Notes

## Product boundaries

Evolvix is a multi-tenant personal productivity and challenge application. A signed-in account owns its challenges, daily progress, private notes and checklist tasks. Public visibility applies only to explicitly public challenge records and their allowed leaderboard fields; notes are never public.

## Runtime and frontend modules

- `public/index.html`: semantic application shell, accessible controls and workspace containers.
- `public/styles.css`: shared design tokens, tracker components and restrained Liquid Glass treatment.
- `public/notes.css`: isolated styling for the dedicated Notes workspace.
- `public/app.js`: existing challenge workflow and compatibility layer for legacy DSA users.
- `public/topic-catalog.js`: category-aware topic suggestions. Suggestions are optional; users can enter their own focus area.
- `public/notes.js`: self-contained Notes workspace controller. It does not mutate challenge state; the challenge shell remains mounted beneath the Notes view so Back restores the prior screen.
- `public/manifest.webmanifest`, `public/sw.js`, `public/pwa.js`, `public/icon.svg`: installable web-app foundation and a minimal offline shell. The service worker deliberately bypasses every API path so private notes, sessions and challenge data are never cached.

Scripts are loaded from the same origin. No runtime third-party JavaScript module CDN or client-side build step is required. The visual layer uses progressive enhancement: blur and animation are decorative, while text, controls and status remain usable without them. Reduced-motion preferences disable nonessential animation.

## Backend boundaries

- `api/challenges.js`: authenticated challenge listing and creation.
- `api/onboarding.js`: first-challenge onboarding.
- `api/challenge-days.js`: challenge-scoped progress.
- `api/leaderboard.js` and `api/explore.js`: public discovery and competitive views.
- `api/notes.js`: private note and checklist operations.
- `lib/auth.js`: existing application session verification.
- `lib/categories.js`: category and duration catalogue.
- `lib/stats.js`: challenge progress calculations.

Hatchable handlers use parameterized SQL and the platform's raw database SDK. There is no ORM or build pipeline.

## Notes data model

### personal_notes
One long-form note per record, scoped to a user and calendar date. Multiple notes may exist on one date. The content is plain text and supports long-form writing. An index supports user/date calendar queries.

### personal_note_tasks
Checklist rows belong to a note and the same user. Each task stores its text, completion state, order, and priority:
- `must_do`
- `moderate`
- `can_do`
- `custom` with a required custom label

A composite foreign key ties task ownership to the owning note. Deleting a note cascades its checklist tasks. Notes and tasks are never included in Explore or leaderboard queries.

## Date and leaderboard policy

- Public challenges begin on the user's current calendar date in the selected timezone. This prevents a user from backdating a public challenge to manufacture an apparent head start or distort cohort comparisons.
- Private challenges may choose a custom date up to today. Future dates are rejected.
- Notes use their own independent calendar date and are not coupled to challenge day numbers.

## Security invariants

1. The session is resolved server-side for every Notes API request.
2. Every note read, update and delete is scoped by the authenticated user ID.
3. Checklist inserts are tied to the owning note and user through a composite foreign key.
4. SQL values are parameterized; note content is treated as text, not HTML.
5. The client never supplies an authoritative user ID.
6. Notes are excluded from public APIs by design.
7. Public/private challenge visibility is enforced in server queries, not only in the UI.

## Operational limits and future hardening

The Notes API currently accepts up to 100 checklist tasks per note, 100,000 characters of content per note, and up to 500 notes in a calendar-range response. These are request-safety limits, not product quotas. Larger calendars should use keyset pagination or a separate date-summary endpoint.

Before a broad public launch, run load tests against the actual hosting tier and verify:
- database connection and query concurrency limits;
- request, storage, bandwidth and execution quotas;
- backups and tested restore procedures;
- error monitoring and alerting;
- abuse controls and account deletion/export workflows;
- privacy policy, terms, data-retention and support processes;
- accessibility, keyboard navigation, contrast and reduced-motion behavior.

A user-count promise must not be inferred from the schema or from a successful deploy. Capacity depends on the hosting plan, request mix, database resources, query latency, cache hit rate and traffic burst pattern.
