# Package Update Summary

Version: `1.4.1`

The latest-release headline and exact changes in this file are synchronized from the newest `CHANGELOG.md` release entry. The release workflow and `npm run docs:sync-package-metadata` propagate them to the README and latest-release docs page.

Do not manually edit the marked headline or update blocks. Add release details through Conventional Commits and let Semantic Release generate the changelog entry. The package dependency security audit section below is separately maintained and reviewed.

To run the synchronization locally, use:

```bash
npm run docs:sync-package-metadata
```

## Release Lineup

<!-- release-lineup:start -->
Latest Release:
- `v1.4.1 latest`

Old Release:
- `v1.4.0`
<!-- release-lineup:end -->

## Latest Release Headline

<!-- latest-package-headline:start -->
- Release:** pin conventional-changelog-writer to v9 for conventionalcommits preset (plus 8 more documented changes).
<!-- latest-package-headline:end -->

## Latest Release Summary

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
- See [SECURITY.md](./SECURITY.md) for the package-only audit status and remediation.

## Synced Quick Info

<!-- package-quick-info:start -->
Quick info:
- Package: `@alpha.consultings/eloquent-orm.js`
- Version: `v1.4.1`
- Latest release: `v1.4.1 latest`
- What's new: [Release:** pin conventional-changelog-writer to v9 for conventionalcommits preset (plus 8 more documented changes).](https://alphaconsultings.mintlify.app/release/latest-release-summary)
- Old release: `v1.4.0`
- Latest update: **release:** pin conventional-changelog-writer to v9 for conventionalcommits preset; Add Codecov upload step and README badges; Adding realtime Test with codecove; Fix docker-compose.coverage-debag.yml mkdir .../reports/reports: permission denied; Fixing readme, adding badge test graph; Fixing readme, adding codecov badge; Fixing readme, adding codecov badge & test graph; Cover mongo find/delete transaction options branches in CoreModel; **release:** include doc and test commits in changelog and track .md assets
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
