# Security Review Notes — V24 Baseline

This document records the scope and limitations known at the time of source import. It is not a penetration-test report.

## Controls visible in the baseline

- Custom application sessions with hashed session tokens.
- Authentication checks on user-specific API routes.
- Parameterized SQL statements in the inspected handlers.
- Rate limiting on sensitive and high-traffic routes.
- No-store cache handling for private API responses.
- Service worker exclusion of API routes from offline caching.
- Database constraints protecting challenge/day ownership.
- Generic password-reset responses and single-use reset flow controls.

## Outstanding validation

The following have not been independently established by this repository import:
- third-party penetration testing;
- exhaustive authenticated two-account IDOR testing;
- full end-to-end email verification and password-reset testing;
- production-scale load and abuse testing;
- a formal threat model and security sign-off.

Do not describe the platform as “100% secure” or “fully pentested” based on this checklist. Continue testing each trust boundary, especially authentication, account recovery, faculty/admin authorization, private challenge visibility, and multi-tenant data access.
