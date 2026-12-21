# Decisions

Why this project is built the way it is.


## Money type

Chosen: `DOUBLE PRECISION` (`Float` in Prisma and GraphQL money fields).

Amounts stay as `number` end to end and are rounded with `Math.round(x * 100) / 100` before returning values or persisting mutations. The template schema already uses floats, and every seeded amount has at most two decimal places, so a double is enough for this task. Fixed-point `NUMERIC(18, 2)` would avoid binary drift but would add conversion in every resolver and test; with the README query we would see the same balances, just printed with fewer surprise digits in edge cases.


## Primary keys and seed data

Chosen: `SERIAL` ids plus a follow-up migration that runs `setval` on `users`, `accounts`, and `transactions`.

The data migration inserts explicit ids (up to transaction `70`). Without resetting sequences, the first live insert would collide with the seed. Migration `20261201132418_reset_sequences` sets each sequence to `MAX(id)` so the next auto id is `71` on a fresh database.


## Balance and available

Chosen: derive both from transaction rows in TypeScript (`src/wallet/ledger.logic.ts`).

- **Balance** includes only `COMPLETED` rows: money in when `account_to` matches, money out when `account_from` matches. `FAILED` rows are ignored. `HELD` rows are ignored for balance because captures and releases are represented by child rows with `parent_id`.
- **Available** is balance minus active outgoing holds: `HELD` debits whose id is not referenced as `parent_id` yet. Incoming `HELD` deposits do not increase balance or available until a `COMPLETED` row exists.

Example: Alice account `101` has `HELD` `300` to the store (tx `22`) with no child, so available is `300` lower than balance while balance still reflects only `COMPLETED` history.


## Monthly stats

Chosen: per account, calendar months in **UTC**, counting only `COMPLETED` movements, excluding transfers between accounts owned by the same user.

Income is credit to the account when the sender is outside the user's own account set (or an external deposit with no sender). Expense is debit when the recipient is outside that set. Refunds and chargebacks stay in the month of their `COMPLETED` row; `parent_id` is not special-cased beyond using completed amounts only. Multi-currency wallets keep stats in each account's currency; there is no FX conversion.


## Mutations and concurrency

Chosen: one database transaction per mutation with `SELECT ... FOR UPDATE` on affected accounts, locking in ascending account id order (`src/wallet/ledger.service.ts`).

Before inserting a withdrawal or transfer, the service reloads that account's transactions inside the same SQL transaction and checks **available** balance. Deposits lock the target account only. Ordering locks by id avoids deadlocks on bidirectional transfers between two replicas. This works across both app containers; it does not rely on per-process queues or nginx session affinity.


## Nested data in GraphQL

Chosen: a single `UserService.getUser` Prisma load with nested `accounts`, `incoming`, and `outgoing` transactions; no field resolvers.

The README verification query loads the user without `transactions` on each account. That results in one `users` query with nested account and transaction includes (two relations per account), then pure TypeScript for `balance`, `available`, and `monthlyStats`. Field resolvers would add round trips for the same payload every client needs.


## Database initialization

Chosen: each app container runs `npx prisma migrate deploy` before `node dist/main.js` (see `Dockerfile` and `Makefile` `docker compose up --scale app=2`).

Prisma takes an advisory lock during `migrate deploy`, so two replicas starting together do not apply migrations twice or crash on duplicate DDL. There is no separate migration job in compose. Seeds ship as SQL migrations under `prisma/migrations/`.


## Dockerfile

Chosen: single-stage Node Alpine image with `npm ci`, `npm run build`, committed Prisma client, `curl` for health checks, and `make` for operational parity.

The image keeps dev tooling used at build time and runtime migration CLI. On a typical build it is on the order of hundreds of MB; cold start is dominated by Postgres becoming healthy, then `migrate deploy`, then Nest bootstrap (a few seconds after the database is ready).


## Template conventions

Chosen: monolithic Nest app with code-first GraphQL instead of the microservice sketch in `architecture/SKILL.md`; wallet locking via Postgres instead of in-memory `AccountLockService` from `wallet/SKILL.md`; tests under `tests/` per `testing/SKILL.md`; no in-memory balance cache so both replicas always read committed data.

The template skills describe patterns from a larger platform; this submission keeps the parts that fit a single deployable service and changes concurrency to stay correct with two replicas behind nginx.


## What I delegated

Chosen: implementation and tests in this repo; design notes in this file.

The GraphQL shape and ledger rules were implemented against the seeded dataset and employer requirements. Results were checked with `npm test`, `make up`, GraphQL queries for Alice, Bob, and Charlie, and `scripts/concurrency-check.mjs` against the running stack.