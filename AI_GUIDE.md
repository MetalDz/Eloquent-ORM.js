# AI Guide for Eloquent ORM JS

This guide is for AI coding agents building or maintaining an application that uses `@alpha.consultings/eloquent-orm.js`. Follow the installed package version and the consuming application's existing conventions; do not assume the newest release is installed.

## Before changing an application

1. Check the application's `package.json`, TypeScript configuration, existing models, database configuration, and available scripts.
2. Read the installed ORM version from the application's dependency and use APIs supported by that version. If an API is unclear, check its installed TypeScript declarations and the official documentation linked below.
3. Use the application's configured driver and connection names. Do not switch databases or add drivers without a requirement.
4. Inspect `.env.example` or documented variable names for configuration. Do not print, copy, or commit secrets from `.env`.
5. Follow existing project structure and run its relevant type-checks and tests after changes.

## Install only the required drivers

The ORM's database and cache drivers are optional peer dependencies. Install the driver or drivers actually used by the application:

| Backend | Driver package | Install |
| --- | --- | --- |
| MySQL | `mysql2` | `npm install mysql2` |
| PostgreSQL | `pg` | `npm install pg` |
| MongoDB | `mongodb` | `npm install mongodb` |
| SQLite | `better-sqlite3` | `npm install better-sqlite3` |
| Memcached cache | `memcached` | `npm install memcached` |

Use `SqlModel` for SQL databases and `MongoModel` for MongoDB. Do not add a driver for an unused backend.

## Model and query conventions

Import public APIs from the package root. Use the model generators and the application's established model patterns rather than inventing ORM methods.

```ts
import {
  SqlModel,
  column,
  registerModels,
  type ModelInstance,
} from "@alpha.consultings/eloquent-orm.js";

type UserAttrs = { id?: number; name?: string };

export class User extends SqlModel<UserAttrs> {
  static tableName = "users";
  static connectionName = process.env.DB_CONNECTION ?? "sqlite";
  static schema = {
    id: column("increments", undefined, { primary: true }),
    name: column("string", 255),
  };

  constructor() {
    super("users", process.env.DB_CONNECTION ?? "sqlite");
  }
}

export interface User extends ModelInstance<UserAttrs> {}
```

Register models once during application bootstrap, not inside request handlers:

```ts
registerModels([User]);
```

Use the ORM's model APIs for CRUD and querying:

```ts
const user = await User.create({ name: "Ada" });
const found = await User.find(user.id as number);

if (found) {
  found.update({ name: "Ada Lovelace" });
  await found.save();
}

const namedUsers = await User.where("name", "Ada")
  .limit(20)
  .get();
```

Use fields declared in the model schema for finder filters and ordering. `find(...)` and `.first()` may return no record; handle that case.

## Connections

- `DB_CONNECTION` selects the default application connection; `DB_TEST_CONNECTION` selects the test connection.
- Each selector takes one connection name. Do not put comma-separated driver names in it.
- An application can use multiple named connections. Pin a model with `static connectionName` when it must always use a particular connection, and ensure the constructor uses the same name.
- Keep each transaction-bound model on the transaction's connection.

## Transactions: ORM-bound models are the rule

For ORM-managed transaction work, bind every participating model with `.useTransaction(tx)`. Do not write raw SQL or make unbound model calls for these application flows. The transaction context is not applied globally.

```ts
import { transaction } from "@alpha.consultings/eloquent-orm.js";
import { Appointment } from "./models/Appointment";
import { AppointmentEvent } from "./models/AppointmentEvent";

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

  await AppointmentEvent.useTransaction(tx).create({
    appointment_id: appointment.id,
    event: "confirmed",
  });

  return appointment.id;
});
```

Transaction rules:

- Bind every participating model, including related and audit models, to the same `tx`.
- The callback commits when it resolves. Throw or reject to roll back; catching an error and returning normally lets it commit.
- `forUpdate()` and `forShare()` require a transaction-bound SQL finder. Row-lock helpers are supported for PostgreSQL and MySQL, not SQLite or MongoDB.
- Call `skipLocked()` only after `forUpdate()` or `forShare()`.
- MongoDB model reads and writes should also use `.useTransaction(tx)` so they use the active session. Multi-document transactions require a transaction-capable MongoDB deployment.
- Use `lockedTransaction(...)` only when competing writers coordinate on the same lock key.

## Required task tracking

For every task, including documentation and configuration tasks:

1. Before editing, create or update `plan/<task-slug>.md` with the goal, scope, acceptance criteria, and validation plan.
2. Create or update a matching test file under `spec/`, using the project's language and test runner (for example, `<task-slug>.test.ts` or `<task-slug>.test.js`). The test must verify the task's behavior or, for docs/config-only changes, the relevant documentation/configuration contract. Do not create empty placeholder tests.
3. Update the plan with changed files and test results, and mark the task complete only after validation passes.

Keep the initial project brief in `plan/PROJECT_PLAN.md`; use a separate plan and test file under `spec/` for each subsequent task.

## CLI and validation

Use the installed CLI and check its help when unsure about a command:

```bash
npx eloquent
npx eloquent init --ai
npx eloquent make:model User --with-migration
```

Use the consuming application's existing test, lint, and type-check commands. Do not run destructive migration, reset, or fresh commands against production; confirm the target environment before database-changing operations.

## Official documentation

- [Installation and optional drivers](https://alphaconsultings.mintlify.app/getting-started/installation)
- [Quick start](https://alphaconsultings.mintlify.app/getting-started/quick-start)
- [Runtime models](https://alphaconsultings.mintlify.app/runtime/models)
- [Runtime querying](https://alphaconsultings.mintlify.app/runtime/querying)
- [Runtime transactions](https://alphaconsultings.mintlify.app/runtime/transactions)
- [Multi-connection strategy](https://alphaconsultings.mintlify.app/orm/multi-connection-strategy)
- [Mongo usage](https://alphaconsultings.mintlify.app/orm/nosql)
