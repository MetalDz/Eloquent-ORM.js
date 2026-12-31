# Eloquent ORM JS

[![npm version](https://img.shields.io/npm/v/@alpha.consultings/eloquent-orm.js?logo=npm&label=npm)](https://www.npmjs.com/package/@alpha.consultings/eloquent-orm.js)
[![downloads](https://img.shields.io/npm/dm/@alpha.consultings/eloquent-orm.js?label=downloads)](https://www.npmjs.com/package/@alpha.consultings/eloquent-orm.js)
[![total downloads](https://img.shields.io/npm/dt/@alpha.consultings/eloquent-orm.js?label=total%20downloads)](https://www.npmjs.com/package/@alpha.consultings/eloquent-orm.js)
[![node](https://img.shields.io/node/v/@alpha.consultings/eloquent-orm.js?label=node)](https://www.npmjs.com/package/@alpha.consultings/eloquent-orm.js)
[![ci](https://img.shields.io/github/actions/workflow/status/MetalDz/Eloquent-ORM.js/ci.yml?branch=ai_master&label=ci)](https://github.com/MetalDz/Eloquent-ORM.js/actions/workflows/ci.yml)
[![license](https://img.shields.io/npm/l/@alpha.consultings/eloquent-orm.js?label=license)](https://github.com/MetalDz/Eloquent-ORM.js/blob/ai_master/LICENSE)
[![docs](https://img.shields.io/badge/docs-official-blue)](https://alphaconsultings.mintlify.app/)
[![Socket Badge](https://badge.socket.dev/npm/package/@alpha.consultings/eloquent-orm.js)](https://socket.dev/npm/package/@alpha.consultings/eloquent-orm.js)
[![codecov](https://codecov.io/gh/MetalDz/Eloquent-ORM.js/branch/ai_master/graph/badge.svg?token=VYEZZUS44X)](https://codecov.io/gh/MetalDz/Eloquent-ORM.js)


**Package landing page:** [Interactive ORM examples](https://metaldz.github.io/Eloquent-ORM.js/)

Run it locally with `npm run site:dev` (default: `http://127.0.0.1:4173`; stop with `Ctrl+C`).
Laravel-inspired ORM and CLI for Node.js and TypeScript, with SQL and MongoDB runtime support.


## Latest release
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


## What this package gives you

- Ai Friendly : Use `npx eloquent init --ai` to create AI project guidance for your Ai Agents.
- SQL and MongoDB model persistence with a Laravel-like runtime API.
- CLI generators for models, services, controllers, migrations, seeds, factories and built-in Test scenarios.
- Migration and seed pipelines across App & test/CLI environments.
- Built-in cache manager and cache-clearing utilities.
- Relationship support (`belongsTo`,`HasOne`, `hasMany`, `belongsToMany`, `morphTo`, `morphOne`, `morphMany`).
- Mixin support (`CastsMixin`, `EagerLoadingMixin`, `HooksMixin`, `MorphableMixin`, `PivotHelperMixin`, `QueryCacheMixin`, `ScopeMixin`, `SerializeMixin`, `SoftDeletesMixin`)
- Native runtime transactions and locking (useTransaction(tx))
- Built-in Safe finder and query chain


## Install

```bash
npm install @alpha.consultings/eloquent-orm.js
```

## Package architecture highlights

- **Clean runtime footprint (6 dependencies):** Only lightweight, purposeful runtime packages (`@faker-js/faker`, `chalk`, `commander`, `dotenv`, `figlet`, `ts-node`) are installed when running `npm install @alpha.consultings/eloquent-orm.js`.
- **Optional drivers properly isolated:** All database and cache adapters (`mysql2`, `pg`, `mongodb`, `better-sqlite3`, `memcached`) are optional peer dependencies—install only the driver your application uses.
- **Built-in TypeScript support:** Ships with bundled `.d.ts` type definitions (`dist/index.d.ts`) and dual CJS/ESM exports out of the box.


Database and cache drivers are optional peer dependencies. Install only the adapters used by your application:

| Backend | Optional driver package | Install |
| --- | --- | --- |
| MySQL | `mysql2` | `npm install mysql2` |
| PostgreSQL | `pg` | `npm install pg` |
| MongoDB | `mongodb` | `npm install mongodb` |
| SQLite | `better-sqlite3` | `npm install better-sqlite3` |
| Memcached cache | `memcached` | `npm install memcached` |

You can install more than one driver when using multiple named connections in the same app. The ORM loads a driver when that connection is selected; see the [multi-connection strategy](https://alphaconsultings.mintlify.app/orm/multi-connection-strategy).

Before using database and model CLI commands, set `DB_CONNECTION` to one default driver (`mysql`, `pg`, `sqlite`, or `mongo`). If it is missing, the CLI asks once and saves only `DB_CONNECTION=<choice>` to `.env`; database names, hosts, and credentials remain separate settings. `make:model` uses this default to choose `SqlModel` or `MongoModel`. When the default is SQL and a model should use MongoDB, pass `--mongo`.

SQL identifiers support Unicode letters, digits, and underscores (including names such as `géos`); the ORM still rejects SQL syntax and punctuation in identifiers.

## AI coding-agent guidance

If an AI coding agent is helping build your application, start with the packaged [AI_GUIDE.md](./AI_GUIDE.md). It summarizes driver selection, model/query conventions, transaction rules, and validation practices for this ORM.

To gather project-specific context and generate agent instructions, a project plan, and task folders, run:

```bash
npx eloquent init --ai
```

The wizard detects editable defaults from an existing `package.json` (including framework, test, and driver metadata; a TypeScript-only project is identified as Node.js and TypeScript), then shows a review before writing `AGENTS.md`, `plan/PROJECT_PLAN.md`, and `spec/`. It preserves content outside its managed `AGENTS.md` section. Selected drivers are recorded only; the command does not install dependencies or scaffold application source.

## Prerequisites

<!-- supported-prerequisites:start -->
The following versions are the current supported and CI-tested prerequisites.

| Component | Supported / tested version |
| --- | --- |
| Node.js | `^20 || ^22 || ^24 || >=26` |
| TypeScript | `>=5.9.3 <6` |
| MySQL | `8.0` |
| PostgreSQL | `16` |
| MongoDB | `7` |
| SQLite | `SQLite 3.x via better-sqlite3 >=12.2.0` |
| Memcached | `1.6+ server, client package >=2.2.2` |
<!-- supported-prerequisites:end -->

Run commands with:

```bash
npx eloquent list
```

## Quick start (CLI + runtime)

### 1) Generate a model and migration

```bash
npx eloquent make:model User --with-migration
```

Note: command syntax is `eloquent make:model User`, not `eloquent: make: model`.

### 2) Register models in your app bootstrap

Express.js is the required runtime for HTTP-facing usage in this project and integrates without issues.

```ts
import { registerModels } from "@alpha.consultings/eloquent-orm.js";
import { User } from "./app/models/User";
import { Post } from "./app/models/Post";

registerModels([User, Post]);
```

### 3) Run migrations

```bash
npx eloquent make:migration --all
npx eloquent migrate:run --test --all-migrations
```

### 4) Optional cache bootstrap

```ts
import { setupCache } from "@alpha.consultings/eloquent-orm.js";
setupCache(); // Memory/Staging/Production cache selector from env
```

## Common generator commands (runtime-focused)

- `npx eloquent make:model User --with-migration`
- `npx eloquent make:service User`
- `npx eloquent make:controller User`
- `npx eloquent make:seed User --count 10`
- `npx eloquent make:migration --all`
- `npx eloquent migrate:run`
- `npx eloquent migrate:fresh --force --yes`
- `npx eloquent db:seed --class BlogScenarioSeeder --test`

## Runtime CRUD with generated models

Use static safe-finders for targeted reads and creation, and use loaded instances for persistence updates.

```ts
import { User } from "./app/models/User";

// List all
const users = await new User().all();

// Safe finder + query chain
const recentActiveUsers = await User.where("is_active", true)
  .orderBy("created_at", "desc")
  .limit(20)
  .get();

const oneByEmail = await User.findOneBy("email", "alice@example.com");
const byId = await User.find(10);

// Create
const created = await User.create({
  name: "Alice",
  email: "alice@example.com",
});

// Update via instance persistence
if (created) {
  created.update({ name: "Alice Johnson" });
  await created.save();
}

// Patch directly if already persisted
const persisted = await User.findOneBy("email", "alice@example.com");
await persisted?.patch?.({ name: "Alice K." });

// Delete
await User.deleteById(1);

// Bulk helpers
await User.createMany([
  { name: "Bob", email: "bob@example.com" },
  { name: "Carol", email: "carol@example.com" },
]);
await User.updateMany([1, 2], { is_active: false });
await User.deleteMany([1, 2]);
```

`Model.find(id)` retains the concrete model type in TypeScript, so loaded-instance `update(data)` remains available. It changes the instance in memory; `save()` persists it.

### Soft delete + restore

Soft delete is supported by model mixins, and delete behavior is routed to `deleted_at` when that field is present in your schema/model state.

```ts
await User.deleteById(1);     // marks deleted_at
await User.restoreById(1);    // clears deleted_at
```

If your model does not currently use soft-delete columns, keep delete/restore aligned with your schema.

## Generating and using services

```bash
npx eloquent make:service User
```

Generated service (`app/services/UserService.ts`):

```ts
const service = new UserService();

await service.all();
await service.find(1);
await service.create({ name: "Alice", email: "alice@example.com" });
await service.update(1, { email: "new@example.com" });
await service.delete(1);
await service.restore(1);
```

This keeps controller code simple and centralizes persistence logic per domain entity.

## Caching inside read/get flows

`setupCache()` configures the active cache driver based on environment.
For read-heavy endpoints, cache at service/query boundary using `CacheManager` (public API).

```ts
import { CacheManager, setupCache } from "@alpha.consultings/eloquent-orm.js";

setupCache();

export async function getActiveUsersFromCache() {
  const key = "users:active:v1";
  const cached = await CacheManager.get(key);
  if (cached) return cached;

  const users = await User.where("is_active", true).orderBy("created_at", "desc").get();
  await CacheManager.set(key, users, 60);
  return users;
}

export async function createUser(payload: Record<string, unknown>) {
  const user = await User.create(payload);
  await CacheManager.delete("users:active:v1"); // invalidate read cache after write
  return user;
}
```

CLI cache helpers:

- `npx eloquent cache:stats` (inspect runtime cache stats)
- `npx eloquent cache:clear` (clear all cache entries)

## Native runtime transactions and locking

The public runtime includes native transaction helpers for SQL and MongoDB. For ORM-managed work, bind every participating model to the callback context with `.useTransaction(tx)`; do not use raw SQL or unbound model calls in these flows. Each model must use the transaction's configured connection.

```ts
import {
  transaction,
  lockedTransaction,
} from "@alpha.consultings/eloquent-orm.js";
import { Appointment } from "./models/Appointment";

const appointmentId = await transaction("pg", async (tx) => {
  const appointment = await Appointment.useTransaction(tx)
    .where("practitioner_id", 18)
    .where("appointment_date", "2026-04-11")
    .forUpdate()
    .skipLocked()
    .first();

  if (!appointment) {
    return null;
  }

  appointment.update({ status: "confirmed" });
  await appointment.save();
  return appointment.id;
});

await lockedTransaction("pg", "appointments:slot:2026-04-11:09:00", async (tx) => {
  const existing = await Appointment.useTransaction(tx)
    .where("practitioner_id", 18)
    .where("appointment_date", "2026-04-11")
    .where("appointment_time", "09:00")
    .first();

  if (existing) {
    throw new Error("slot already booked");
  }

  const created = await Appointment.useTransaction(tx).create({
    practitioner_id: 18,
    appointment_date: "2026-04-11",
    appointment_time: "09:00",
    status: "booked",
  });

  if (!created) {
    throw new Error("Could not create the appointment.");
  }
});
```

MongoDB transactions use the same model-bound pattern:

```ts
import { Wallet } from "./models/Wallet";
import { LedgerEntry } from "./models/LedgerEntry";

await transaction("mongo", async (tx) => {
  const wallet = await Wallet.useTransaction(tx)
    .where("user_id", "u1")
    .first();

  if (!wallet || wallet.balance_minor < 500) {
    throw new Error("Wallet is missing or has insufficient funds.");
  }

  wallet.balance_minor -= 500;
  await wallet.save();

  await LedgerEntry.useTransaction(tx).create({
    user_id: "u1",
    amount_minor: 500,
    direction: "debit",
  });
});
```

Model instances also expose `withTransaction(...)` as a convenience wrapper over the model connection.

The callback commits when it resolves and rolls back if it throws or rejects. See the [runtime transaction guide](https://alphaconsultings.mintlify.app/runtime/transactions) for transaction scope, locking rules, and more model-bound examples.

## Documentation

The full consumer documentation is organized around the main usage paths:

- `Get Started`: installation, quick start, common scenarios, and cookbook guides
- `Runtime`: CRUD, querying, models, controllers, services, and cache
- `Test`: Jest/runtime testing, factories, seeds, scenarios, and pack smoke
- `ORM`: relations, mixins, soft deletes, migrations, multi-connection strategy, and Mongo guidance
- `CLI`: commands, generators, production-safety rules, and test matrix guidance

Official documentation:

- https://alphaconsultings.mintlify.app/

Start with:

- [Package docs index](https://alphaconsultings.mintlify.app/getting-started/package-docs)
- [Quick start](https://alphaconsultings.mintlify.app/getting-started/quick-start)
- [Runtime CRUD](https://alphaconsultings.mintlify.app/runtime/crud)
- [Runtime querying](https://alphaconsultings.mintlify.app/runtime/querying)

## Published npm Package Notes

- The published npm package intentionally excludes `.map` files to keep the install surface smaller.
- Runtime behavior is unchanged. This affects debug metadata only, not ORM logic, CLI behavior, or public API contracts.
- Reverse navigation from published JavaScript back to the original TypeScript source is therefore not included in the npm tarball.
- Full TypeScript source remains available in the GitHub repository for collaboration, source review, and deeper debugging.
- Official docs: https://alphaconsultings.mintlify.app/
- GitHub source: https://github.com/MetalDz/Eloquent-ORM.js


## Test Coverage

[![Codecov Sunburst](https://codecov.io/gh/MetalDz/Eloquent-ORM.js/graphs/sunburst.svg?token=VYEZZUS44X)](https://codecov.io)

## Security / Runtime Behavior

## Built-in CVE Security Auditing (`eloquent cve:check`)

Unlike Laravel Artisan or standard Node.js ORMs that rely solely on external security tools, **`@alpha.consultings/eloquent-orm.js` includes a native CVE scanner** directly inside its CLI—powered by the NIST National Vulnerability Database (NVD):

- **Zero-Config Public Fallback:** Works out of the box against the public NVD API, with optional `NVD_API_KEY` support for higher CI/CD rate limits.
- **Safe Masked Output by Default:** Prevents leaking sensitive dependency versions or vulnerability details in shared CI logs unless `--details` is explicitly enabled in development.
- **CI/CD & Production Ready:** Supports scanning production dependencies only (`--prod`), targeting specific packages/CVEs (`--name`, `--cve`), and emitting machine-readable `--json` output.

```bash
# Scan project dependencies (masked output by default)
npx eloquent cve:check

# Scan production dependencies only
npx eloquent cve:check --prod

# Check specific packages or CVE IDs
npx eloquent cve:check --name lodash express --cve CVE-2021-44228

# Show full details (dev-only, opt-in) or JSON for CI pipelines
npx eloquent cve:check --details
npx eloquent cve:check --json
```

### Package dependency security audit - 2026-12-06

- The package's production dependency audit, `npm audit --omit=dev`, reports `0` vulnerabilities across all severities.
- The previous production audit blocker came from the `sqlite3@5.1.7` dependency tree, including vulnerable transitive dependencies.
- The SQLite runtime integration was replaced with `better-sqlite3`; `sqlite3` and `sqlite` were removed from the package dependency contract, and a compatibility adapter preserves the ORM connection behavior.
- The production audit was rerun after remediation and reports `0` vulnerabilities.
- For the package's audit scope and remediation details, see [SECURITY.md](./SECURITY.md).

Some package scanners flag this package for network access and eval-like behavior. Those signals are expected for this runtime shape and should be read in context:

- Outbound DB/cache connections are by design. This package opens runtime connections to MySQL, PostgreSQL, MongoDB, SQLite, and Memcached when those drivers are configured.
- Network destinations and ports are configuration-driven. Database/cache hosts, ports, URIs, and credentials come from your environment variables and connection config, for example `DB_HOST`, `DB_PORT`, `PG_HOST`, `PG_PORT`, `MONGO_URI`, `MONGO_TEST_URI`, `MEMCACHED_HOST`, and `MEMCACHED_PORT`.
- PostgreSQL test traffic uses `PG_TEST_NAME`/`PG_TEST_DB_NAME` when configured; otherwise it defaults to `db_test_pg` instead of reusing `PG_NAME`. Keep test resets scoped to a dedicated test database.
- This package does not expose a public network service by itself. If you generate controllers and bind them into an Express or other REST API server, the HTTP port and external exposure are chosen by the consuming application, not by this package.
- REST API protection is also application-owned. Authentication, authorization, middleware, JWT/session handling, reverse-proxy policy, server hardening, firewall rules, and least-privilege access control must be configured by the developer integrating the generated controllers or services.
- Mongo SRV mode may use custom DNS resolvers when configured. If you use a `mongodb+srv://` URI and set `MONGO_DNS_SERVERS`, the runtime may call Node's in-process DNS resolver override for Mongo SRV lookups.
- Eval-like behavior is not part of this package's own runtime source. Scanner warnings usually come from the `mysql2` dependency, which generates row parsers dynamically for performance.
- The well-known `readCodeFor` arbitrary code injection issue affected `mysql2` versions earlier than `3.9.7`. This package currently depends on `mysql2` `^3.15.2`, which is above that fixed line and is not in the vulnerable range.
- I also verified that the `mysql2` project continued shipping security hardening after that fix. The official `3.19.1` release notes mention bounds checks, malformed payload handling, and config-injection hardening, and npm currently lists `3.20.0` as the latest stable release as of March 25, 2026.
- I am intentionally not claiming every third-party summary verbatim. The specific claim I verified directly is: `mysql2 < 3.9.7` was vulnerable, while this package's supported range is above that threshold.

For the current hosted docs and security guidance:

- Official Documentation website: https://alphaconsultings.mintlify.app/
- Security policy: https://github.com/MetalDz/Eloquent-ORM.js/blob/ai_master/SECURITY.md
