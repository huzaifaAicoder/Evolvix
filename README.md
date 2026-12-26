# Evolvix

A challenge and personal-progress platform for building consistent learning habits.

> **Source baseline:** Hatchable V24, captured 26 December 2026.
> **Runtime:** Hatchable-hosted JavaScript API functions, static browser frontend, PostgreSQL 16.

## Project status

This repository is the version-controlled source baseline for the live Evolvix project. The hosted application remains deployed separately; repository changes do not deploy automatically.

- Live application: https://111-day-dsa-in-c.hatchable.site/
- Hosting project: Hatchable
- Database: PostgreSQL
- Frontend: vanilla JavaScript, HTML, CSS, PWA assets
- Backend: JavaScript API route handlers
- Database changes: ordered SQL migrations in `migrations/`

## Repository layout

```
api/          HTTP API route handlers
lib/          Shared server-side utilities and architecture notes
migrations/  Ordered PostgreSQL schema/data migrations
public/      Browser application, styles, icons and PWA assets
hatchable.toml Hosting/runtime configuration
seed.sql      Minimal starter/demo data
```

## Working with this codebase

1. Read [Architecture](lib/ARCHITECTURE.md) before changing runtime behavior.
2. Review the relevant API route and shared library before editing.
3. Treat numbered migrations as immutable history once applied to a database. Add a new migration for subsequent schema changes.
4. Never commit real credentials, session tokens, private keys, production user data, or local environment files.
5. Validate changes in a non-production environment before any deployment.

## Engineering documentation

- [Beginner-friendly technical audit](docs/learning/technical-audit-guide.md)
- [Architecture overview](docs/architecture/overview.md)
- [Security review notes](docs/security/security-review.md)
- [Database migration guide](docs/development/database-migrations.md)
- [Source provenance](docs/development/source-provenance.md)
- [Contribution guide](CONTRIBUTING.md)
- [Security policy](SECURITY.md)

Security controls are not a guarantee of immunity from vulnerabilities; independent testing is still required.

## Source provenance

The application source was read from the Hatchable project at V24. The platform-generated `AGENTS.md` manifest is intentionally excluded. This repository does not contain production database contents or user account records. Migration 0017 has been redacted to remove a personal owner email; see the migration guide before replaying migrations.
