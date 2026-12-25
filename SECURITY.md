# Security Policy

## Supported deployment

Evolvix is currently hosted on Hatchable. This repository is a source mirror and does not automatically deploy changes.

## Reporting a vulnerability

Do not open a public issue for an exploitable vulnerability, credential, private user data, or account takeover report. Contact the project owner privately through GitHub's private vulnerability reporting feature if it is enabled for this repository. Include:
- affected route, component, or migration;
- impact and prerequisites;
- a minimal reproduction that does not expose real user data;
- suggested mitigation, if known.

Do not test against other users' accounts or production data.

## Secret handling

- Never commit passwords, API keys, session tokens, private keys, production database URLs, or real user records.
- Use platform-managed environment secrets for deployment configuration.
- If a credential is committed, revoke/rotate it immediately. Removing it in a later commit does not remove it from Git history.
- Keep local environment files untracked.

## Security posture and limitations

The V24 baseline includes application-level session checks, rate limiting, private-response cache controls, and database integrity constraints. These are implemented controls, not proof that the application is secure.

No independent third-party penetration test, comprehensive authenticated multi-account IDOR test, full end-to-end password-reset test, or production load test is represented by this repository. Security review should continue before wider release.
