# Database Migration Guide

## Rules

1. Migration files are ordered and numbered.
2. Treat any migration applied to a shared database as immutable history.
3. Add a new numbered migration for every later schema change.
4. Review foreign keys, indexes, nullability, data backfills, and rollback impact.
5. Test on a disposable or staging database before production.
6. Never put credentials, personal email addresses, or user data into migrations.

## Migration 0017 owner bootstrap note

The live V24 deployment's original `0017_security_hardening.sql` used a literal owner email to grant the `super_admin` access level. This repository intentionally redacts that personal identifier. The archived copy uses:

```sql
current_setting('evolvix.owner_email', true)
```

For a fresh database bootstrap, the deployment operator must provide the owner email through the PostgreSQL session setting `evolvix.owner_email` before applying this migration. If it is not set, the statement matches no owner row (fail-closed). Do not add the real email back to source control.

**Important:** the sanitized repository copy has a different content hash from the migration already applied to the live V24 database. Do not re-run this migration on the live database or use this repository as a blind replay bundle. The live database has already received the original migration.
