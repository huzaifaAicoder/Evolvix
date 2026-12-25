# Contributing to Evolvix

## Before making changes

1. Read `README.md` and `lib/ARCHITECTURE.md`.
2. Identify the API route, shared library, frontend module, and database tables affected.
3. Check existing migrations before proposing schema changes.
4. Do not edit the live Hatchable project as a side effect of a GitHub change.

## Branch and commit workflow

- Create a focused branch from `main`, for example `feat/challenge-export` or `fix/session-expiry`.
- Keep each pull request scoped to one logical change.
- Use descriptive commit messages such as `fix(auth): reject expired sessions`.
- Explain the problem, approach, test evidence, risks, and deployment notes in each pull request.
- Request review before merging changes that affect authentication, authorization, data visibility, or migrations.

## Database migrations

- Never rewrite a migration already applied to a shared or production database.
- Add the next numbered SQL migration for schema changes.
- Include rollback considerations and data-integrity checks in the pull request description.
- Do not run migrations against production from a local or unreviewed branch.
- Read `docs/development/database-migrations.md` before creating a migration.

## Validation

This repository currently mirrors a Hatchable runtime and does not yet define a local package manager, test runner, or build pipeline. Do not invent a successful test result. For each change, document the checks actually performed, including manual browser/API checks where applicable.

## Pull request checklist

- [ ] Scope is small and the reason for the change is clear.
- [ ] No secrets, personal identifiers, or production user data are included.
- [ ] Authorization and ownership checks are preserved.
- [ ] Database changes use a new migration.
- [ ] Relevant manual or automated checks are documented.
- [ ] Deployment and rollback implications are stated.
