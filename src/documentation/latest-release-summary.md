# Latest Release Summary / v1.4.0

Last updated: 2026-12-06

## Goal
- Give consumers one stable official-docs URL for the latest release headline and the exact current package changes.

## Current release version
- Current package version: `1.4.0`

## What's New
<!-- latest-package-headline:start -->
- Implemented the CI and packaging fixes. The application’s runtime defaults were not changed, and better-sqlite3 remains ^13.2.0. (plus 2 more documented changes).
<!-- latest-package-headline:end -->

## Exact Changes
<!-- latest-package-update:start -->
### Bug Fixes

* Implemented the CI and packaging fixes. The application’s runtime defaults were not changed, and better-sqlite3 remains ^13.2.0. ([c5a3380](https://github.com/MetalDz/Eloquent-ORM.js/commit/c5a33808c1bb38d8532ae737c8889c4b511e1a2c))
* The CLI has a shebang, but the build emitted dist/cli/eloquent.js without execute permission (644). npm’s eloquent symlink therefore failed with Permission denied. ([2e445e9](https://github.com/MetalDz/Eloquent-ORM.js/commit/2e445e98ba6d4bff39941bb7b0489e0453c42a00))


### Features

* add AI-assisted init and database selection ([a2f75d7](https://github.com/MetalDz/Eloquent-ORM.js/commit/a2f75d7485a85213020cc3ed11fe6d426dde81e1))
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
