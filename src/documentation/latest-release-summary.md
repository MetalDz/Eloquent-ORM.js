# Latest Release Summary / v1.3.0

Last updated: 2026-12-06

## Goal
- Give consumers one stable official-docs URL for the latest release headline and the exact current package changes.

## Current release version
- Current package version: `1.3.0`

## What's New
<!-- latest-package-headline:start -->
- Add transaction-scoped ORM helpers and SQL lock support.
<!-- latest-package-headline:end -->

## Exact Changes
<!-- latest-package-update:start -->
### Features

* add transaction-scoped ORM helpers and SQL lock support ([f743ef6](https://github.com/MetalDz/Eloquent-ORM.js/commit/f743ef6d4b76e24dd3ec4fe56525e7b6593f5a58))
<!-- latest-package-update:end -->

## Package Dependency Security Audit - 2026-12-06

- `npm audit --omit=dev` reports `0` vulnerabilities in the package's production dependency tree across all severities.
- Remediated the previous production audit blocker by replacing the `sqlite3@5.1.7` runtime integration with `better-sqlite3`.
- Removed `sqlite3` and `sqlite` from the package dependency contract and added a compatibility adapter for SQLite connections.
- Re-ran the production audit after the change; the result is `0` vulnerabilities.
- See the [security policy](https://github.com/MetalDz/Eloquent-ORM.js/blob/ai_master/SECURITY.md) for the package-only audit status and remediation.

## References
- [Release history](./release-history.md)
- [Release cadence](./release-cadence.md)
- [Repository summary source](https://github.com/MetalDz/Eloquent-ORM.js/blob/ai_master/PACKAGE-UPDATE-SUMMARY.md)
