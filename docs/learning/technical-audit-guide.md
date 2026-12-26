# Evolvix — Beginner-Friendly Technical Audit

> **Purpose:** This document explains what Evolvix is made of, how its parts work together, what has already been implemented, and what still needs engineering work. It is written for a learner who is new to software development.
>
> **Source reviewed:** GitHub `main` branch, imported from Hatchable V24 on 26 December 2026.
> **Review type:** Static source-code and migration review. This is not a live penetration test, formal security certification, or proof that every feature works in production.

---

## 1. Evolvix in one simple explanation

Evolvix is a web-based challenge and personal-progress tracker.

A user can create a goal such as learning C, practising a language, reading, or building a habit; choose a duration; record daily progress; see streaks and achievements; and keep private notes and task lists.

Think of it as three connected parts:

1. **The screen:** what the user sees and clicks.
2. **The application server:** checks requests, applies rules, and decides what data the user is allowed to access.
3. **The database:** stores accounts, challenges, progress, notes, and related records.

The GitHub repository stores the source code. Hatchable hosts the running application. PostgreSQL stores the application's persistent data. These are different responsibilities.

## 2. Technology stack — what is actually used

| Layer | Technology in this project | In beginner language |
|---|---|---|
| Frontend structure | HTML5 | Defines the page: forms, buttons, headings, panels and content. |
| Frontend styling | CSS3 | Controls layout, colours, spacing, typography and responsive presentation. |
| Frontend behaviour | Vanilla JavaScript (browser JavaScript) | Makes buttons, forms, tabs, calendars and progress screens work. |
| Backend | JavaScript API route handlers hosted by Hatchable | Receives browser requests, checks them and talks to the database. |
| Hosting/runtime | Hatchable | Runs the API and serves the website. |
| Database | PostgreSQL 16 | Stores user accounts and application records in related tables. |
| Database access | Hatchable server-side `db.query()` with SQL | Sends SQL commands to PostgreSQL. |
| Authentication integration | Hatchable email authentication | Helps verify that a user controls an email address. |
| Application sessions | Custom session logic in `lib/auth.js` | Keeps a user signed in between requests. |
| Offline/PWA layer | Web App Manifest + Service Worker | Lets the site be installable and provides a limited offline shell. |
| Source control | Git + GitHub | Records code changes and supports branches, reviews and collaboration. |

### Important: what is *not* in this stack

The inspected source does not show React, Next.js, Vue, Angular, TypeScript, Tailwind, Prisma, Sequelize, or another ORM. The frontend is plain HTML/CSS/JavaScript. The backend uses JavaScript route files and direct SQL through Hatchable's database SDK.

There is no conventional `package.json`, local dependency installation workflow, build pipeline, or automated test suite in this imported source baseline. Do not assume those exist just because many modern web projects use them.

## 3. How a request travels through Evolvix

Example: a signed-in user marks Day 4 as completed.

1. The user clicks **Complete** in the browser.
2. Frontend JavaScript sends a request to an API route such as a challenge-day endpoint.
3. The API checks the session cookie and identifies the signed-in account.
4. The server validates the submitted values.
5. It runs a parameterized SQL query against PostgreSQL, scoped to the authenticated user's account.
6. PostgreSQL saves the change.
7. The API returns a response.
8. The browser updates the visible progress.

In shorthand:

`Browser UI → API route → Session/validation → PostgreSQL → API response → Browser UI`

**Why not let the browser write directly to the database?** Because the server must enforce permissions. A browser can be modified by its user; server-side checks are a more trustworthy place to enforce ownership and access rules.

## 4. Frontend — the part users interact with

Main files under `public/`:

| File | Responsibility |
|---|---|
| `index.html` | Main page structure, sign-in/sign-up forms and application screens. |
| `styles.css` | Main visual design and responsive styling. |
| `app.js` | Main application controller: account flow, challenges, day records, filters, progress, leaderboard and faculty-facing UI. |
| `topic-catalog.js` | Suggested topics grouped by learning category. |
| `notes.js` | Separate controller for the notes workspace, calendar and checklist interactions. |
| `notes.css` | Styling specific to the notes workspace. |
| `manifest.webmanifest` | Name, icons, theme and install behaviour for the PWA. |
| `sw.js` | Service worker that caches selected static files and avoids caching API responses. |
| `pwa.js` | Registers/coordinates the PWA behaviour. |
| `offline.html` | Simple fallback page when navigation cannot reach the network. |
| `icon.svg` | App icon. |

### What is a PWA?

A **Progressive Web App (PWA)** is still a website, but the browser can offer installation and a more app-like window. It is not the same thing as a native Android or iOS app.

Evolvix's service worker caches selected static shell files. It deliberately bypasses `/api/` requests, so authenticated API data is not put into that service-worker cache. Offline support is therefore limited: the shell/fallback can be available, but this does not mean that all challenge actions work offline and sync later.

## 5. Backend — the part that applies the rules

The `api/` directory contains server-side route handlers. A route is a server endpoint that handles a request.

| Route group/file | Main responsibility |
|---|---|
| `api/session/*` | Registration, login, current-session lookup, logout and password recovery. |
| `api/challenges.js` | Lists and creates user challenges. |
| `api/challenge-days.js`, `api/days.js`, `api/days/[day].js` | Daily challenge records and day-level operations. |
| `api/challenge-actions.js`, `api/challenge-history.js` | Challenge actions and attempt/history-related operations. |
| `api/leaderboard.js`, `api/explore.js` | Public discovery and leaderboard data. |
| `api/notes.js` | Private notes and their checklist tasks. |
| `api/onboarding.js`, `api/settings.js`, `api/user-preferences.js` | First-use setup and account/challenge preferences. |
| `api/faculty/*` | Faculty/admin-related operations. |
| `api/profiles.js`, `api/profiles/login.js` | Legacy profile endpoints; the inspected code returns HTTP 410 (disabled). |

A route does not automatically become safe just because the UI hides a button. The server must independently verify the session, role, input and record ownership.

## 6. Database — where the information lives

PostgreSQL organises information into **tables**. A table is similar to a spreadsheet: each row is one record and each column is one property. Unlike an ordinary spreadsheet, a relational database can enforce links and rules between tables.

Important tables identified in the migrations:

| Table | What it stores |
|---|---|
| `tracker_users` | Evolvix application accounts and profile fields. |
| `tracker_sessions` | Hashed session-token records and expiry times. |
| `user_challenges` | A user's challenge: category, name, duration, dates, visibility and status. |
| `challenge_days` | Day-by-day records belonging to a challenge. |
| `challenge_attempts` | Restart/attempt history for a challenge. |
| `challenge_badges` | Achievement/badge records. |
| `personal_notes` | User-owned notes attached to calendar dates. |
| `personal_note_tasks` | Checklist items belonging to a note and its owner. |
| `admin_emails` | Email allowlist and access-level information for admin permissions. |
| `password_resets` | Password-reset token hashes and expiry/use state. |
| `rate_limits` | Request-count windows used by rate limiting. |
| `user_challenge_prefs` | Challenge-related user preferences. |
| `dsa_days` | Earlier/legacy DSA tracker data. |
| `challenge_settings` | Earlier/global challenge configuration. |

### What is a relationship?

For example, one user can own multiple challenges. One challenge can contain many day records. One note can contain multiple checklist tasks.

This is why IDs and foreign keys matter: they connect related records and help prevent unrelated data from being joined or changed accidentally.

### Why SQL migrations matter

The `migrations/` directory contains 19 numbered SQL files. A migration is a controlled database change, such as creating a table, adding a column, or enforcing a foreign key.

The sequence shows the product's evolution:

- Early migrations created the original DSA tracker and user accounts.
- Later migrations added sessions, password recovery, rate limits and user preferences.
- The universal-challenge work added user-created challenges and day records.
- Later changes added attempts, streaks, badges, time zones and private notes.
- The final ownership migration adds a database-level rule linking each challenge day to the same user who owns its parent challenge.

**Migration safety rule:** once a migration has run on a shared/live database, do not casually edit or replay it. Add a new migration for future changes.

**Special note about migration 0017:** the repository copy removes a personal owner email that existed in the original live migration and uses the PostgreSQL session setting `evolvix.owner_email` instead. This repository copy therefore has a different content hash from the migration that was applied to the live V24 database. It is not a blind, drop-in replay bundle. The migration guide explains this distinction.

## 7. Authentication — how Evolvix recognises a signed-in user

Authentication means checking **who the user is**. Authorization means checking **what that user is allowed to do**. They are related, but not the same.

The inspected implementation uses two connected layers:

1. Hatchable email authentication is used in the email-verification flow.
2. Evolvix maintains its own application account IDs and session records.

The application uses its own numeric `tracker_users.id`. Hatchable's auth user ID is a different opaque text identifier. The project comments explicitly warn that these IDs must not be treated as interchangeable.

In `lib/auth.js`, the application:
- hashes passwords using PBKDF2 with SHA-256;
- generates random session tokens;
- stores a SHA-256 hash of the session token in `tracker_sessions`, rather than storing the raw token;
- sends the raw token to the browser in a Secure, HttpOnly cookie;
- checks that the stored session has not expired;
- uses a 14-day session lifetime in the current implementation.

**Simple analogy:** the browser holds a temporary entry pass; the database stores a fingerprint of that pass. On later requests, the server checks the fingerprint and expiry.

## 8. Security controls visible in the source

These are implemented controls observed in the source. They are not a guarantee that the system is vulnerability-free.

| Control | What it is intended to do |
|---|---|
| Session checks | Require a valid signed-in session for private operations. |
| Ownership-scoped SQL | Restrict user records using the authenticated internal user ID. |
| Parameterized SQL | Keep user-supplied values separate from SQL command text. |
| Password hashing | Avoid storing a plain-text password. |
| Hashed session/reset tokens | Avoid storing usable raw tokens in the database. |
| Rate limiting | Restrict repeated requests to sensitive endpoints. |
| Private-response cache headers | Reduce the risk of private responses being stored by shared caches. |
| Service-worker API bypass | Prevent the PWA cache from storing API responses. |
| Database foreign keys | Enforce relationships such as challenge/day ownership. |
| Content Security Policy | Restrict where scripts, images and connections can load from. |

### Security limitations and open work

- This review is a static source inspection, not a third-party penetration test.
- Exhaustive authenticated two-account IDOR testing has not been established.
- Full end-to-end email verification and password-reset testing has not been established by this repository import.
- Load testing, backup-restore drills, monitoring/alerting and a formal threat model still need evidence.
- Faculty access is deliberately restricted in the current helper: the code delegates faculty-session checks to super-admin checks until organisation/tenant membership rules exist. Do not assume a complete college-level multi-tenant faculty system is finished.
- The project uses a custom account/session model alongside Hatchable authentication. This identity boundary deserves careful future review; do not add database row-level policies without designing and testing the mapping.
- Some legacy endpoints are intentionally disabled with HTTP 410.
- The source contains a few old internal `ChallengeHub` labels (for example, a JavaScript global/cache name) even though the product is branded Evolvix. These are cleanup candidates, not proof of a user-visible failure.

## 9. What is implemented vs what is not yet proven

| Area | What source review supports | What still needs proof |
|---|---|---|
| Challenge tracking | Challenge and day APIs, progress calculations and related database tables exist. | Full browser regression testing across all challenge durations and edge cases. |
| Streaks and badges | Stats helpers and migrations for streak/attempt/badge data exist. | Every milestone and timezone boundary behaves correctly in live use. |
| Notes | Notes API and UI support notes and task lists; API scopes records to the signed-in user. | Full two-account privacy testing and end-to-end UI regression. |
| Login and account recovery | Registration/login/session/reset handlers exist. | Complete email delivery and recovery E2E tests. |
| Leaderboard/explore | Routes and category/duration filtering exist. | Privacy review for every public field and abuse/load testing. |
| Faculty tools | Faculty-related routes and UI exist. | Full tenant membership and college-level isolation model. |
| PWA | Manifest, service worker, offline page and static asset caching exist. | Real-device install/offline/upgrade testing on supported browsers. |
| Deployment | Hatchable configuration and live V24 deployment are known. | Reproducible deployment from GitHub and documented rollback procedure. |
| Engineering workflow | GitHub repository, docs, issue templates and PR template exist. | CI, automated tests, code review rules and release automation. |

## 10. Repository and hosting — do not confuse them

- **GitHub:** stores source code and its history. Current repository: [huzaifaAicoder/Evolvix](https://github.com/huzaifaAicoder/Evolvix).
- **Hatchable:** runs the hosted web app and API.
- **PostgreSQL:** stores persistent application data.
- **Git commit:** a recorded source-code change. It does not automatically deploy to Hatchable.

The current repository is private. Keep it private while the source, access model and deployment workflow are being reviewed. Never commit production credentials or user records.

## 11. Beginner glossary

- **Frontend:** the part of the product the user sees and interacts with.
- **Backend:** server-side code that applies rules and handles requests.
- **API:** a defined way for the frontend and backend to communicate.
- **Database:** organised, persistent storage for application information.
- **SQL:** the language used to read and change relational database records.
- **Authentication:** proving which account is signed in.
- **Authorization:** deciding what that account may access or change.
- **Session:** the temporary signed-in state maintained across requests.
- **Cookie:** a small value the browser sends with matching requests; here it carries the session token.
- **Hashing:** transforming a value into a one-way digest; used for password verification and token storage.
- **Rate limit:** a rule that restricts how often an endpoint can be called.
- **Foreign key:** a database rule that links a record to a valid parent record.
- **Migration:** a versioned database structure change.
- **PWA:** a website with browser-supported install/offline-shell capabilities.
- **Git:** version-control software that records changes.
- **GitHub:** a service for hosting Git repositories and collaborating through branches and pull requests.
- **CI:** Continuous Integration; automated checks that run when code changes.
- **IDOR:** an access-control flaw where changing a record ID can expose or modify another user's data.

## 12. Recommended learning order for the project owner

Learn the project in this order. Do not start by trying to understand every line of the 120 KB frontend controller.

1. **HTML basics:** read the sign-in form and one challenge screen in `public/index.html`.
2. **CSS basics:** understand selectors, classes, flexbox/grid and responsive rules in `public/styles.css`.
3. **JavaScript basics:** learn variables, functions, arrays, objects, events, `fetch()`, promises and `async/await`; then follow one button handler in `public/app.js`.
4. **HTTP and APIs:** understand GET, POST, PUT, DELETE and status codes; trace one browser request to its API file.
5. **SQL/PostgreSQL:** learn SELECT, INSERT, UPDATE, DELETE, WHERE, JOIN, primary keys and foreign keys.
6. **Authentication/security:** understand cookies, sessions, password hashing, authorization and rate limiting before changing login code.
7. **Git/GitHub:** learn commits, branches, diffs, pull requests and code review.
8. **Testing/deployment:** add repeatable tests and a staging workflow before changing the live application.

### A practical first exercise

Trace one feature end-to-end: **creating a challenge**.

- Find the form in `public/index.html`.
- Find its event handler in `public/app.js`.
- Find the request to `/api/challenges`.
- Read `api/challenges.js`.
- Find the `user_challenges` table in migration `0011_universal_challenges.sql`.
- Explain in your own words how the user ID is obtained and how the server prevents one user from creating a challenge under another user's account.

If you can explain that flow without copying the code, you are beginning to understand the architecture.

---

## Final assessment

Evolvix is currently a **vanilla JavaScript + Hatchable API + PostgreSQL web application with PWA support**. It has real application features, database migrations, custom sessions, rate limiting and ownership constraints. It is not a React/Next.js application, not a native mobile app, and not yet a fully evidenced enterprise-grade or independently security-tested platform.

The right next step is to understand one feature end-to-end, then build automated tests and a reproducible staging/deployment process. That is more valuable than adding technologies just to make the stack look bigger.
