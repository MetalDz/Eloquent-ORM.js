# Runtime Transactions

Current package version: `1.4.0`

Last updated: 2026-12-06

Use runtime transactions when a service must keep several writes consistent.

## Transaction Scope and Outcome

A transaction belongs to one configured connection. Use the `tx` context passed to the callback for every operation that must participate:

- **ORM rule:** perform ORM transaction work through models bound with `.useTransaction(tx)`. Do not use raw SQL or unbound model calls for these application flows.
- Bind every participating model, including related or audit models. The context is not applied globally, and each model must use the transaction's connection.
- If the callback resolves, the helper commits and returns its result.
- If the callback throws or rejects, the helper rolls back and rethrows the error.
- Catching an error inside the callback and then returning normally allows the transaction to commit.

## Public helpers

- `transaction(connectionName, work, options?)`
- `lockedTransaction(connectionName, lockKey, work, options?)`
- `model.withTransaction(work, options?)`

## SQL transaction example: confirm an appointment

```ts
import { transaction } from "@alpha.consultings/eloquent-orm.js";
import { Appointment } from "./models/Appointment";
import { AppointmentEvent } from "./models/AppointmentEvent";

const appointmentId = await transaction("pg", async (tx) => {
  const appointment = await Appointment.useTransaction(tx)
    .where("practitioner_id", 18)
    .where("appointment_date", "2026-04-11")
    .where("status", "pending")
    .forUpdate()
    .skipLocked()
    .first();

  if (!appointment) {
    return null;
  }

  appointment.update({ status: "confirmed" });
  await appointment.save();

  const event = await AppointmentEvent.useTransaction(tx).create({
    appointment_id: appointment.id,
    event: "confirmed",
  });

  if (!event) {
    throw new Error("Could not record the appointment event.");
  }

  return appointment.id;
});
```

Assume both models are registered and configured for the `pg` connection. The appointment update and event creation commit together. If saving the appointment or creating the event throws, the helper rolls back the transaction.

Lock-helper rules:

- `forUpdate()` and `forShare()` are available only on transaction-bound SQL finders
- `skipLocked()` requires `forUpdate()` or `forShare()` first
- PostgreSQL: `FOR UPDATE`, `FOR SHARE`, `SKIP LOCKED`
- MySQL: `FOR UPDATE`, `FOR SHARE`, `SKIP LOCKED`
- SQLite: row-lock helpers are rejected
- MongoDB: row-lock helpers are rejected

Nested-helper rules:

- a model already bound to `tx` may call `.useTransaction(tx)` again as a no-op
- rebinding that model to a different transaction on the same connection fails fast
- hydrated finder results keep the active transaction/session for later `save()` / `delete()` calls

## Serialize competing writers

```ts
import { lockedTransaction } from "@alpha.consultings/eloquent-orm.js";
import { Appointment } from "./models/Appointment";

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

Every writer that must serialize with this operation must use the same lock key.

Current native lock support:

- PostgreSQL: advisory transaction lock
- MySQL: named lock + SQL transaction
- SQLite: no `lockedTransaction(...)` helper
- MongoDB: no `lockedTransaction(...)` helper

## Mongo transaction example

```ts
import { transaction } from "@alpha.consultings/eloquent-orm.js";
import { Wallet } from "./models/Wallet";
import { LedgerEntry } from "./models/LedgerEntry";

await transaction(
  "mongo",
  async (tx) => {
    const wallet = await Wallet.useTransaction(tx)
      .where("user_id", "u1")
      .first();

    if (!wallet || wallet.balance_minor < 500) {
      throw new Error("Wallet is missing or has insufficient funds.");
    }

    wallet.balance_minor -= 500;
    await wallet.save();

    const entry = await LedgerEntry.useTransaction(tx).create({
      user_id: "u1",
      amount_minor: 500,
      direction: "debit",
    });

    if (!entry) {
      throw new Error("Could not record the ledger entry.");
    }
  },
  {
    mongo: { maxCommitTimeMS: 5000 },
  },
);
```

Mongo note:

- bind each Mongo model with `.useTransaction(tx)` so its reads and writes use the active session
- multi-document transactions still require a transaction-capable Mongo deployment

## Model-owned convenience helper

```ts
import { User } from "./models/User";

const user = new User();

await user.withTransaction(async (tx) => {
  const currentUser = await User.useTransaction(tx)
    .where("id", 42)
    .first();

  if (!currentUser) {
    throw new Error("User does not exist.");
  }

  currentUser.update({ status: "inactive" });
  await currentUser.save();
});
```

## Practical rule

- keep transaction orchestration in services
- use `transaction(...)` for grouped writes
- use `lockedTransaction(...)` only for real race-sensitive flows
- do not put transaction control in controllers
