## [1.4.1](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.4.0...v1.4.1) (2026-12-15)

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

# [1.4.0](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.3.0...v1.4.0) (2026-12-12)


### Bug Fixes

* Implemented the CI and packaging fixes. The application’s runtime defaults were not changed, and better-sqlite3 remains ^13.2.0. ([c5a3380](https://github.com/MetalDz/Eloquent-ORM.js/commit/c5a33808c1bb38d8532ae737c8889c4b511e1a2c))
* The CLI has a shebang, but the build emitted dist/cli/eloquent.js without execute permission (644). npm’s eloquent symlink therefore failed with Permission denied. ([2e445e9](https://github.com/MetalDz/Eloquent-ORM.js/commit/2e445e98ba6d4bff39941bb7b0489e0453c42a00))


### Features

* add AI-assisted init and database selection ([a2f75d7](https://github.com/MetalDz/Eloquent-ORM.js/commit/a2f75d7485a85213020cc3ed11fe6d426dde81e1))

# [1.3.0](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.2.0...v1.3.0) (2026-04-12)


### Features

* add transaction-scoped ORM helpers and SQL lock support ([f743ef6](https://github.com/MetalDz/Eloquent-ORM.js/commit/f743ef6d4b76e24dd3ec4fe56525e7b6593f5a58))

# [1.2.0](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.1.4...v1.2.0) (2026-04-11)


### Features

* add native transaction and locking support ([3e7010e](https://github.com/MetalDz/Eloquent-ORM.js/commit/3e7010efe552731d6c6dc8a5c7dc7367506dcf82))

## [1.1.4](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.1.3...v1.1.4) (2026-04-08)


### Bug Fixes

* ci publish releases to github packages with regression guards ([5e9d51b](https://github.com/MetalDz/Eloquent-ORM.js/commit/5e9d51b19991b4009dff4e32171892a8ba7421b6))
* ci publish releases to github packages with regression guards ([b984fc6](https://github.com/MetalDz/Eloquent-ORM.js/commit/b984fc6c771fd2ab73daaeaf757202557f242371))

## [1.1.3](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.1.2...v1.1.3) (2026-04-08)


### Bug Fixes

* add explicit timestamp controls for pg schema generation ([7921b93](https://github.com/MetalDz/Eloquent-ORM.js/commit/7921b933f01c3d2a02b20071cc06515febc7c0fa))
* restore coverage/coverage-summary.json ([7f185d0](https://github.com/MetalDz/Eloquent-ORM.js/commit/7f185d0608fcd190bb8a47a9e12ca2cd5d7c5f78))

## [1.1.2](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.1.1...v1.1.2) (2026-04-05)


### Bug Fixes

* align model migration sync guard with source test runtime ([b68c1ee](https://github.com/MetalDz/Eloquent-ORM.js/commit/b68c1eed21e2b98a3bfec77db7b160b9f6aea3b5))
* align pg defaults migration ordering and cli version reporting ([92f7033](https://github.com/MetalDz/Eloquent-ORM.js/commit/92f703308f00e1b15297e0730791a704971ce083))
* restore full coverage for migration helper utilities ([c2732cf](https://github.com/MetalDz/Eloquent-ORM.js/commit/c2732cf9b6496ffaedf52f9c01bb323184efc6d9))

## [1.1.1](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.1.0...v1.1.1) (2026-04-05)


### Bug Fixes

* use descriptive helper migration names for pivots and indexes ([13baedc](https://github.com/MetalDz/Eloquent-ORM.js/commit/13baedc78296de7c22e8f2ab1834411a738957d7))
* use descriptive helper migration names for pivots and indexes ([7faeb4c](https://github.com/MetalDz/Eloquent-ORM.js/commit/7faeb4cf736c5c4f50429204c70713bb167cd5a9))

# [1.1.0](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.11...v1.1.0) (2026-04-04)


### Features

* add relational ddl metadata and safe schema diff ownership ([aa7c23f](https://github.com/MetalDz/Eloquent-ORM.js/commit/aa7c23f540abaf0c064cbe6540bd9a5e9b9965cd))

## [1.0.11](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.10...v1.0.11) (2026-04-02)


### Bug Fixes

* align cjs factory patch with nodenext dist emit ([8f49d00](https://github.com/MetalDz/Eloquent-ORM.js/commit/8f49d005f3fc837124650395514f9958f214b99f))
* emit nodenext-safe imports from generators ([2d93aef](https://github.com/MetalDz/Eloquent-ORM.js/commit/2d93aefe81d8695a5d9a6d126d78cdbcea58d032))
* make nodenext blocker inventory deterministic across ci and local ([ce55188](https://github.com/MetalDz/Eloquent-ORM.js/commit/ce55188f96272a28ccb3f6849df74a82ea43a143))

## [1.0.10](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.9...v1.0.10) (2026-03-29)


### Bug Fixes

* make latest release summary mdx-safe for docs lint ([a4149bd](https://github.com/MetalDz/Eloquent-ORM.js/commit/a4149bd672972ed952c2e1d7d4092214d64ca058))
* support nodenext local ts imports in cli ts runtime ([27d383e](https://github.com/MetalDz/Eloquent-ORM.js/commit/27d383e547034d5ab1978872af167e15abe36376))

## [1.0.9](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.8...v1.0.9) (2026-03-28)


### Bug Fixes

* add esm-safe package entry and document nodenext imports ([ccf1105](https://github.com/MetalDz/Eloquent-ORM.js/commit/ccf11057385d0ad00530ad41ba34b41f575fae02))
* patch dist cjs factory export after build ([2499e1a](https://github.com/MetalDz/Eloquent-ORM.js/commit/2499e1a08bc47835d59668a02e3cf6baa6b284d2))

## [1.0.8](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.7...v1.0.8) (2026-03-28)


### Bug Fixes

* sync new release block format with v1.0.7 metadata ([0472869](https://github.com/MetalDz/Eloquent-ORM.js/commit/04728693cf84f04ce1749555a64ce9706f9499d3))

## [1.0.7](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.6...v1.0.7) (2026-03-28)


### Bug Fixes

* document release behavior for docs commits ([c48eb42](https://github.com/MetalDz/Eloquent-ORM.js/commit/c48eb42ca2eb1628eda4b1ee13122a7bdae0c4fa))

## [1.0.6](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.5...v1.0.6) (2026-03-28)

## [1.0.5](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.4...v1.0.5) (2026-03-28)


### Bug Fixes

* emit ESM-safe make:registry imports for NodeNext apps, SoftDeletesMixin schema-detection hardening, restored 100% Docker coverage, and passing Docker pack smoke ([37362ad](https://github.com/MetalDz/Eloquent-ORM.js/commit/37362ad9f61fdb9a9a20d0c992bb3aafb5a84782))

## [1.0.4](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.3...v1.0.4) (2026-03-25)


### Bug Fixes

* add real sql rest scenario matrix and correct serialization delete runtime ([194dc23](https://github.com/MetalDz/Eloquent-ORM.js/commit/194dc235d5b9ccd7f8a930ce7f9c6683d718a336))
* reduce inactive tooling deps and harden security transparency ([72d591d](https://github.com/MetalDz/Eloquent-ORM.js/commit/72d591dc8fec12648f3844595c41e8c34fa2983a))

## [1.0.3](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.2...v1.0.3) (2026-03-24)


### Bug Fixes

* & improve npm package discovery metadata ([8760ffb](https://github.com/MetalDz/Eloquent-ORM.js/commit/8760ffb297bd69cb71c560738e24549145fd79d6))

## [1.0.2](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.1...v1.0.2) (2026-03-24)


### Bug Fixes

* finalize publish metadata, docs discovery, and package trim ([2bfff0e](https://github.com/MetalDz/Eloquent-ORM.js/commit/2bfff0e9b266fc4c96b8efce7f13c217ea663db0))

## [1.0.1](https://github.com/MetalDz/Eloquent-ORM.js/compare/v1.0.0...v1.0.1) (2026-03-23)


### Bug Fixes

* align scoped package publish surface ([9b37348](https://github.com/MetalDz/Eloquent-ORM.js/commit/9b373489534325358d7c47b19cbe283687a51f48))

# 1.0.0 (2026-03-23)


### Bug Fixes

* minor ([500edb3](https://github.com/MetalDz/Eloquent-ORM.js/commit/500edb3d834cbef454423eadc01c408efbc0daa1))
* minor ([bba6fd9](https://github.com/MetalDz/Eloquent-ORM.js/commit/bba6fd93a5a2c5166aba9abac3751586a68ef63d))


### Features

* **cli,api:** add model registry generator and clean up model exports ([d51da62](https://github.com/MetalDz/Eloquent-ORM.js/commit/d51da629b1d31a2930c048a15526f7187360bc31))

# Changelog

## Unreleased

### Security

- Replaced the vulnerable SQLite runtime dependency path from `sqlite3@5.1.7` with `better-sqlite3`, removed `sqlite3` and `sqlite` from the package dependency contract, and verified `npm audit --omit=dev` reports zero production dependency vulnerabilities.

### Factory createMany concurrency hardening

- `Factory.createMany(count, callback, concurrency > 1)` now rejects on the first worker or callback failure.
- Concurrent `createMany` no longer resolves with sparse/partial success arrays when one task fails.

### Consumer migration note

- If your code relied on partial success in concurrent mode, switch to an explicit best-effort flow:
  - run per-item creation with `Promise.allSettled(...)`, or
  - run sequentially and handle per-item errors manually.

### makeModel update rollback safety

- `make:model --with-migration` now writes non-destructive `down()` SQL for generated `update_*` migrations.
- Update migrations now use `SchemaBuilder` inverse rollback SQL instead of unconditional `DROP TABLE`.
- When inverse rollback SQL is unavailable, generated `down()` emits a no-op rollback comment instead of dropping the table.

### migrateRun empty-detection robustness

- `migrate:run` no longer relies on brittle migration file source-text regex to detect empty migrations.
- Empty detection is now based on actual non-empty `db.query(...)` calls executed during `up()`.
- Valid migrations that use variable SQL or non-template query forms are no longer skipped as false-empty.

### ConnectionFactory cold-start race protection

- `getConnection()` now deduplicates concurrent cold-start initialization per connection name using in-flight promises.
- `getAdapter()` now deduplicates concurrent cold-start adapter initialization per connection name.
- Failed initialization now clears in-flight state so retries can succeed cleanly.

### SchemaBuilder default-string escaping hardening

- `SchemaBuilder.columnSQL()` now uses safe default-literal formatting for `options.default`.
- String defaults with single quotes are escaped (`'` -> `''`) in generated SQL.
- Applies consistently to create SQL and smart-update add-column SQL generation.

## Pre-release Notes

### Breaking package-surface changes in `0.9.x`

- Root exports were narrowed to the supported public API in [src/index.ts](/src/index.ts).
- Deep imports into internal paths such as `@alpha.consultings/eloquent-orm.js/dist/core/*`, `@alpha.consultings/eloquent-orm.js/dist/cli/*`, or repo source paths are private and unsupported.
- Internal connection helpers and config objects are no longer part of the root package surface.
  - Removed from public root usage: `getConnection`, `getAdapter`, `closeAllConnections`, `resolveConnectionName`, `DriverAdapter`, `dbConfig`, and cache internals.
- Generated consumer code now imports from `@alpha.consultings/eloquent-orm.js` package root instead of internal relative source paths.

### Consumer action

- Update app imports to use only documented root exports from `@alpha.consultings/eloquent-orm.js`.
- Regenerate CLI-created models/factories/scenarios if they were produced before the package-surface hardening work.
