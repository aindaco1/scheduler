# Owner dashboard verification — December 26, 2026

[PR 63](https://github.com/aindaco1/scheduler/pull/63) added the [Bookings view preferences](../OPERATIONS.md#cancelled-booking-visibility-and-responsive-administration) and compact editors. Existing installations default to seven days without a settings write or record migration.

## Local

- The installed dependency tree, npm and Ruby audits, and `npm run check:offline` passed. All 307 Worker tests passed. The visibility cases cover exact cutoffs from meeting end, the 30-day option, old clients, private reads, the 200-row limit and rejection of new owner changes to ended meetings.
- The browser suite passed 40 admin and 84 public layout checks across both languages. It exercised saved history changes, independent cancellation timing, keyboard field help, split shifts, midnight end times, disclosures, sharing, accessibility and calendar failure handling.
- Quality checks covered eight localized pages and 383 paired messages. The independent fork setup passed. Wrangler reported 328.43 KiB compressed in the dry run.

## CI

[PR checks](https://github.com/aindaco1/scheduler/actions/runs/51973387622) and the [trusted branch run](https://github.com/aindaco1/scheduler/actions/runs/51973389571) passed on `7935805`. The [main run](https://github.com/aindaco1/scheduler/actions/runs/51973802137) passed on the identical merged tree. Both trusted runs completed 100 Jev questions without blocking findings. The branch used the existing approval for `browser-pending-en`. Main required no reviews.

## Production

Cloudflare created version `7343848c-7bd7-4547-aa05-dee272f382ee` at 16:18 UTC from [ef2ecf0](https://github.com/aindaco1/scheduler/commit/ef2ecf0176cbf691d326cbabe70807ea1974c033). It served all traffic with the existing Durable Object namespace and record-bound `v1` writes. The [rollback reader requirement](../OPERATIONS.md#encrypted-record-upgrades) still applies.

At 16:19 UTC all 17 route checks passed. Four unauthenticated owner reads returned HTTP 401 with `no-store`. All 16 served assets matched the local checked build. The deployed English desktop and Spanish phone shells loaded all four tabs, showed seven days by default and exposed a 26-day-old example only after a simulated 30-day save.

## Providers and recipients

Two sequential public availability reads returned HTTP 200 in 1,252 ms and 425 ms. Dashboard interactions used intercepted private API requests with synthetic records. No production owner data was read or changed in that exercise. Calendar writes, invitations and recipient delivery were outside this check. [Release status](../STATUS.md) tracks outstanding acceptance work.
