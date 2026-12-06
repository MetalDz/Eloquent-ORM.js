# Package Update Summary

Version: `1.3.0`

This file is the source of truth for the release-focused quick info block that appears in `README.md`.

Update the latest release summary on every patch, minor, or major release, then run:

```bash
npm run docs:sync-package-metadata
```

## Release Lineup

<!-- release-lineup:start -->
Latest Release:
- `v1.3.0 latest`

Old Release:
- `v1.2.0`
<!-- release-lineup:end -->

## Latest Release Headline

<!-- latest-package-headline:start -->
- Transaction-scoped ORM helpers and SQL lock support are available in the latest release.
<!-- latest-package-headline:end -->

## Latest Release Summary

<!-- latest-package-update:start -->
- Added transaction-scoped ORM helpers and SQL lock support, building on the native transaction and locking support introduced in `1.2.0`.
<!-- latest-package-update:end -->

## Package Dependency Security Audit - 2026-12-06

- `npm audit --omit=dev` reports `0` vulnerabilities in the package's production dependency tree across all severities.
- Remediated the previous production audit blocker by replacing the `sqlite3@5.1.7` runtime integration with `better-sqlite3`.
- Removed `sqlite3` and `sqlite` from the package dependency contract and added a compatibility adapter for SQLite connections.
- Re-ran the production audit after the change; the result is `0` vulnerabilities.
- See [SECURITY.md](./SECURITY.md) for the package-only audit status and remediation.

## Synced Quick Info

<!-- package-quick-info:start -->
Quick info:
- Package: `@alpha.consultings/eloquent-orm.js`
- Version: `v1.3.0`
- Latest release: `v1.3.0 latest`
- What's new: [Transaction-scoped ORM helpers and SQL lock support are available in the latest release.](https://alphaconsultings.mintlify.app/release/latest-release-summary)
- Old release: `v1.2.0`
- Latest update: Added transaction-scoped ORM helpers and SQL lock support, building on the native transaction and locking support introduced in `1.2.0`.
- Official docs: https://alphaconsultings.mintlify.app
- Quick start: https://alphaconsultings.mintlify.app/getting-started/quick-start
- Release history: https://alphaconsultings.mintlify.app/release/history
- Latest release notes: [PACKAGE-UPDATE-SUMMARY.md](./PACKAGE-UPDATE-SUMMARY.md)
<!-- package-quick-info:end -->

## Update Rule

- Refresh the `latest-package-headline` summary on every fix, minor, or major release.
- Refresh the `latest-package-update` summary on every fix, minor, or major release.
- Keep the headline short and linkable, and keep the detailed update exact and release-specific.
- Let the sync script refresh package name, version, docs URL, README output, and the latest release summary docs page.
