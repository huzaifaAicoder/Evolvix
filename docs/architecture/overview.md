# Evolvix Architecture Overview

## Runtime shape

Evolvix is a browser-first challenge and progress-tracking application hosted on Hatchable.

- **Frontend:** static HTML, CSS, and vanilla JavaScript under `public/`.
- **Backend:** JavaScript HTTP route handlers under `api/`.
- **Shared server modules:** authentication, cache helpers, categories, rate limiting, and statistics under `lib/`.
- **Database:** PostgreSQL 16, changed through ordered SQL files in `migrations/`.
- **Progressive web app:** web manifest, service worker, offline page, and registration helpers under `public/`.

## Request flow

1. The browser loads the static application from `public/`.
2. Browser code calls the corresponding `/api/*` route.
3. Route handlers validate the request and, where required, resolve the custom application session through `lib/auth.js`.
4. Handlers execute parameterized SQL using Hatchable's server-side database SDK.
5. Responses are returned to the browser; private endpoints apply cache protections.

## Authentication and identity

The application has its own `tracker_users` numeric BIGINT identity and `tracker_sessions` table. Hatchable's hosted-auth `users.id` is a separate opaque TEXT identity. Do not assume those identifiers are interchangeable. The application session token is stored as a hash in the database and presented through a secure cookie; inspect the current implementation before changing cookie or session behavior.

## Data ownership

User-owned challenge and progress records must be scoped to the authenticated `tracker_users.id`. Challenge/day ownership is also reinforced with database constraints. Preserve both application-level ownership checks and database integrity rules.

## Caching

Public discovery/leaderboard data may use application cache helpers. Private API responses must not be cached by shared browsers or service workers. The service worker intentionally avoids caching API routes.

## Deployment boundary

GitHub is the source-control location; Hatchable is the runtime/deployment platform. A GitHub commit does not publish a new Hatchable version. Deploy only through a separately reviewed and intentional deployment workflow.
