# Builder & Scenario

**Package** `@alpha.consultings/eloquent-orm.js`  
**Status** Proposal for a future release  
**Baseline** Saha uses version 1.4.1. The interfaces and CLI commands below are proposals. They do not describe an API available in that release.

## Goal

Let applications create repeatable sets of related development and test records with their existing factories and seeders. A developer should be able to run a scenario twice, inspect which records it owns, and remove only those records without disturbing other data.

## Responsibilities

| Component | Responsibility |
| --- | --- |
| Factory | Generate one model's attributes and create instances using the existing ORM lifecycle. |
| Builder | Create or reconcile one related group of records. Declare the dependencies it needs and return typed references for later builders. |
| Scenario | Select builders, resolve dependencies, supply a clock and random seed, coordinate execution and produce a report. |
| Seeder | Remain the application's existing entry point. A seeder may call a scenario or continue using factories directly. |

Keep the extension optional. Existing applications should require no configuration, data migration or code changes unless they opt in.

## Lessons from Saha

The application already demonstrates this pattern with plain TypeScript functions.

- `src/app/database/seeds/PatientWorkspaceDemoSeeder.ts` invokes the scenario.
- `src/demo/patient/patientDemoScenario.ts` runs identity, care directory, appointments, clinical records, finance and engagement in order. Reset traverses the dependencies in reverse.
- `src/demo/patient/patientDemoScenarioIds.ts` defines a stable namespace, record IDs, Faker seed and reference time.
- `src/demo/patient/patientDemoRecordStore.ts` coordinates record creation, repair and scoped deletion through ORM models and `PatientDemoFactoryAdapter`.
- `src/demo/patient/patientDemoScenarioGuard.ts` restricts demo execution to permitted environment profiles.

Extract orchestration, typed context, reporting and ownership checks into the package. Leave healthcare models, role permissions, application catalogs, credentials and business rules in Saha.

## Proposed TypeScript contract

This sketch illustrates the data flow. The application supplies the factory-backed functions and domain types.

```ts
type Outputs = {
  accounts: { customerId: string };
  orders: { orderId: string };
};

const scenario = defineScenario<Outputs>({
  name: "CustomerOrders",
  namespace: "shop.customer-orders.v1",
  builders: [
    {
      name: "accounts",
      dependsOn: [],
      async build(ctx) {
        const customer = await ensureCustomer(ctx, "primary-customer");
        return { customerId: customer.id };
      },
    },
    {
      name: "orders",
      dependsOn: ["accounts"],
      async build(ctx) {
        const { customerId } = ctx.get("accounts");
        const order = await ensureOrder(ctx, "first-order", customerId);
        return { orderId: order.id };
      },
    },
  ],
});
```

The proposed context exposes an ORM connection or transaction, a scoped random generator, a reference time, a stable identity resolver and the outputs of declared dependencies. The runner should reject undeclared reads and invalid builder output before a dependent builder starts.

## Execution rules

1. **Preflight.** Resolve the target environment and connection. Require explicit opt-in for writes. Reject unknown targets, duplicate builder names, missing dependencies and cycles before touching records.
2. **Plan.** Order builders by dependencies. Use declaration order to break ties. A dry run lists the target, selected builders and execution order without running write hooks.
3. **Run.** Use a stable identity derived from scenario namespace and logical record key, or an equivalent mapping for database-generated IDs. Keep mutable values such as dates out of that identity. Reuse the installed ORM's factory and model lifecycle.
4. **Reconcile.** On a repeated run, distinguish created, updated, unchanged and restored records. Fail on an ownership conflict. Never take ownership of an unrelated row merely because an email or other business field matches.
5. **Report.** Return scenario, namespace, profile, clock, seed, ordered builders, counts and failures. Redact secrets and personal fields. Report committed changes separately from rolled-back work.
6. **Reset.** Preview exact owned records, require explicit confirmation and remove dependent records first. Preserve shared catalogs and external references. Stop if safe ownership cannot be proven. Never truncate a table as a scenario reset.

## Time, failures and database support

Use a fixed reference time in regression tests. Allow an explicit development date for time-sensitive examples. Derive linked dates and notification text from the same values. Repeating an anchor must produce equivalent business data.

Start with one connection and one transaction where the driver supports it. All writes must use that transaction. On failure, roll back and identify the failing builder. Reject an unsupported atomic mode before writes. For future multi-connection support, define recovery and partial-failure reporting before promising atomicity.

## Proposed CLI

```sh
npx eloquent make:builder Orders
npx eloquent make:scenario CustomerOrders
npx eloquent scenario:list
npx eloquent scenario:run CustomerOrders --profile test --dry-run
npx eloquent scenario:run CustomerOrders --profile test --seed 42 --at 2026-12-22
npx eloquent scenario:reset CustomerOrders --profile test --dry-run
```

The CLI and programmatic API should use the same guard, dependency planner and runner. Check existing package commands and built-in test scenarios for naming conflicts before finalizing these names.

## Delivery and acceptance

- [ ] Validate the existing Saha implementation first. Capture repeat-run counts, API readback, timing and scoped cleanup using synthetic data in an isolated database.
- [ ] Build a package-level example using customers and orders. Verify builders receive typed references and invalid dependency graphs fail before writes.
- [ ] Run twice with the same seed and clock. Verify stable relationships, no duplicate rows and no changes to unrelated records.
- [ ] Change the date anchor. Verify dependent dates update while logical IDs remain stable.
- [ ] Inject a failure midway. Verify rollback, redacted reporting and a successful retry.
- [ ] Reset twice. Verify unrelated records, shared catalogs and other namespaces survive.
- [ ] Test blocked environments, wrong connections, ownership collisions and dry runs.
- [ ] Verify existing factory and seeder tests still pass before adding optional CLI generators.
- [ ] Pilot the released package in Saha through its current seeder. Retire application orchestration only after behavior matches.

## Decisions before release

Choose the public API style, the ownership mechanism for generated IDs, and the first supported driver. Keep versioning and release timing open until the pilot passes.
