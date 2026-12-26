# December 26, 2026 · Local scheduling experiments

These are synthetic observations from the [Punctual comparison](../research/punctual.md). Scheduler source [f106cc4](https://github.com/aindaco1/scheduler/commit/f106cc4eef6fad99c34e964ec047485b3e851955) was exported into a temporary directory with the installed dependencies. The repository's application and tests stayed unchanged.

## Daily limit

**The width of the search changed the answer.** On November 1, 2026 in Denver, a pending 00:00–00:15 reservation used the only meeting allowed that day. A full-day search correctly returned no slots. A 23:45–00:00 search offered 23:45, and a second reservation reached `pending`. In a separate fixture with confirmed bookings, a move from another date reached `rescheduling` for the same target. These results concern local acceptance, before provider writes.

[`canBook`](../../worker/src/availability.ts) counts distinct booking IDs on the owner's date. Its input from [`localBusy`](../../worker/src/scheduler.ts) is padded by 24 elapsed hours on either side. At 23:45 MST, subtracting 24 hours lands at 00:45 MDT on the same date. The earlier meeting has already ended by then and never reaches the count. The reverse can miss a late meeting. This requires a cap and widely separated hours. The default cap is off.

### Reproduction and controls

Using `setup`, `mockReads` and `input` in [the coordinator tests](../../worker/test/scheduler.test.ts), freeze the clock seven days before each start. Give every day 00:00–24:00 hours, 15-minute meetings and a daily limit of one. Mock the selected Google calendar as readable and empty.

| Owner date | Start in UTC | Elapsed hours | Original source | Isolated prototype |
| --- | --- | ---: | --- | --- |
| Denver, Nov 1 | 2026-11-01T06:00Z | 25 | Failed both directions | Passed both |
| Denver, Nov 8 | 2026-11-08T07:00Z | 24 | Passed both | Passed both |
| Denver, Mar 8 | 2026-03-08T07:00Z | 23 | Passed both | Passed both |
| Lord Howe, Apr 5 | 2026-04-04T13:00Z | 24.5 | Passed both | Passed both |

For each direction, prove the first or last quarter-hour is open, reserve the opposite end and seed a movable booking two days earlier. Mark both confirmed locally and disarm jobs. Compare the whole day, the target quarter-hour and the authorized move picker. Expect all three empty, both operations rejected as `slot_unavailable`, two rows and the original still confirmed.

The temporary prototype centralized all five local lookups. It preserved the existing padding and, when capped, extended it as needed to the start of the first owner date and start of the date after the last included instant. It left provider reads and the scheduling predicate unchanged.

## Repeated times

Headless Chromium loaded the bundled [slot picker](../../web/slots.ts) with intercepted requests and two synthetic starts on November 1 at 07:00Z and 08:00Z. The two buttons had distinct ISO values but identical visible text (`1:00 AM` in English, `1:00` in Spanish) and identical accessible names within each language. The pinned Platform `classifyLocalTime` returned both instants for Denver 01:00. This check covered the component, outside the full Jekyll flow.

## Scope

- **Local** · `npm test` passed 268/268 on the original source. Of eight additional cases, six passed and two failed there. With the temporary prototype, 276/276 passed and `npm run typecheck` passed. The initial pending-booking experiment was separate from those eight cases.
- **CI and deployment** · Neither ran for these experiments. No fix has shipped. The full `npm run check` and live Jev were outside this documentation review.
- **Providers and recipients** · Mocked responses only. No live bookings, calendar writes, invitations or messages. No production incidence was inferred.
