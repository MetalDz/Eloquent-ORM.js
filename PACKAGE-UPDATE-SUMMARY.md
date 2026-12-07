# Package Update Summary

Version: `1.3.0`

The latest-release headline and exact changes in this file are synchronized from the newest `CHANGELOG.md` release entry. The release workflow and `npm run docs:sync-package-metadata` propagate them to the README and latest-release docs page.

Do not manually edit the marked headline or update blocks. Add release details through Conventional Commits and let Semantic Release generate the changelog entry. The package dependency security audit section below is separately maintained and reviewed.

To run the synchronization locally, use:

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
- Add transaction-scoped ORM helpers and SQL lock support.
<!-- latest-package-headline:end -->

## Latest Release Summary

<!-- latest-package-update:start -->
### Features

* add transaction-scoped ORM helpers and SQL lock support ([f743ef6](https://github.com/MetalDz/Eloquent-ORM.js/commit/f743ef6d4b76e24dd3ec4fe56525e7b6593f5a58))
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
- What's new: [Add transaction-scoped ORM helpers and SQL lock support.](https://alphaconsultings.mintlify.app/release/latest-release-summary)
- Old release: `v1.2.0`
- Latest update: Add transaction-scoped ORM helpers and SQL lock support
- Official docs: https://alphaconsultings.mintlify.app
- Quick start: https://alphaconsultings.mintlify.app/getting-started/quick-start
- Release history: https://alphaconsultings.mintlify.app/release/history
- Latest release notes: [PACKAGE-UPDATE-SUMMARY.md](./PACKAGE-UPDATE-SUMMARY.md)
<!-- package-quick-info:end -->

## Update Rule

- `CHANGELOG.md` is the source of truth for released changes.
- The sync script copies the current package version's release notes into the marked headline and update blocks.
- The README quick-info block and latest release docs pages are refreshed from those generated blocks.
- The package dependency security audit section remains separately maintained and reviewed.
