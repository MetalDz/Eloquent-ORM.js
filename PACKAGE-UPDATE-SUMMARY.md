# Package Update Summary

Version: `1.4.0`

The latest-release headline and exact changes in this file are synchronized from the newest `CHANGELOG.md` release entry. The release workflow and `npm run docs:sync-package-metadata` propagate them to the README and latest-release docs page.

Do not manually edit the marked headline or update blocks. Add release details through Conventional Commits and let Semantic Release generate the changelog entry. The package dependency security audit section below is separately maintained and reviewed.

To run the synchronization locally, use:

```bash
npm run docs:sync-package-metadata
```

## Release Lineup

<!-- release-lineup:start -->
Latest Release:
- `v1.4.0 latest`

Old Release:
- `v1.3.0`
<!-- release-lineup:end -->

## Latest Release Headline

<!-- latest-package-headline:start -->
- Implemented the CI and packaging fixes. The application’s runtime defaults were not changed, and better-sqlite3 remains ^13.2.0. (plus 2 more documented changes).
<!-- latest-package-headline:end -->

## Latest Release Summary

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
- See [SECURITY.md](./SECURITY.md) for the package-only audit status and remediation.

## Synced Quick Info

<!-- package-quick-info:start -->
Quick info:
- Package: `@alpha.consultings/eloquent-orm.js`
- Version: `v1.4.0`
- Latest release: `v1.4.0 latest`
- What's new: [Implemented the CI and packaging fixes. The application’s runtime defaults were not changed, and better-sqlite3 remains ^13.2.0. (plus 2 more documented changes).](https://alphaconsultings.mintlify.app/release/latest-release-summary)
- Old release: `v1.3.0`
- Latest update: Implemented the CI and packaging fixes. The application’s runtime defaults were not changed, and better-sqlite3 remains ^13.2.0.; The CLI has a shebang, but the build emitted dist/cli/eloquent.js without execute permission (644). npm’s eloquent symlink therefore failed with Permission denied.; Add AI-assisted init and database selection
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
