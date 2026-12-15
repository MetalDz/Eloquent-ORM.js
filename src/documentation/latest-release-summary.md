# Latest Release Summary / v1.4.1

Last updated: 2026-12-06

## Goal
- Give consumers one stable official-docs URL for the latest release headline and the exact current package changes.

## Current release version
- Current package version: `1.4.1`

## What's New
<!-- latest-package-headline:start -->
- Release:** pin conventional-changelog-writer to v9 for conventionalcommits preset (plus 8 more documented changes).
<!-- latest-package-headline:end -->

## Exact Changes
<!-- latest-package-update:start -->
### Bug Fixes

* **release:** pin conventional-changelog-writer to v9 for conventionalcommits preset ([daeed39](https://github.com/MetalDz/Eloquent-ORM.js/commit/daeed3960a07282e93007e82c078c46dc3a713bc))

### Documentation

* add Codecov upload step and README badges ([9c6f5c8](https://github.com/MetalDz/Eloquent-ORM.js/commit/9c6f5c8e214d7390be566c0a572a39b0e1871b8e))
* adding realtime Test with codecove ([ec1cd9f](https://github.com/MetalDz/Eloquent-ORM.js/commit/ec1cd9f726aa25bf1652334e63429979688af203))
* fix docker-compose.coverage-debag.yml mkdir .../reports/reports: permission denied ([39d051a](https://github.com/MetalDz/Eloquent-ORM.js/commit/39d051ae282222919481ac31168e6a60646c82a7))
* fixing readme, adding badge test graph ([9278c76](https://github.com/MetalDz/Eloquent-ORM.js/commit/9278c7688746af7dd428f7d85776e6b6ecea5b1a))
* fixing readme, adding codecov badge ([4bc3afa](https://github.com/MetalDz/Eloquent-ORM.js/commit/4bc3afaebd4fe0f3731b8161d347003ba1110583))
* fixing readme, adding codecov badge & test graph ([ec8da36](https://github.com/MetalDz/Eloquent-ORM.js/commit/ec8da368ae0b30ef4217cbe6ec6e6d8e30cd3057))

### Tests

* cover mongo find/delete transaction options branches in CoreModel ([ba324d5](https://github.com/MetalDz/Eloquent-ORM.js/commit/ba324d5fd3c669551bc49c81edb6d86d07ad780b))

### Continuous Integration

* **release:** include doc and test commits in changelog and track .md assets ([2428213](https://github.com/MetalDz/Eloquent-ORM.js/commit/2428213e14584f8e61e381bb1687b0a565cb0d64))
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
