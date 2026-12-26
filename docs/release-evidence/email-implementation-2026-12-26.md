# Transactional email verification · December 26, 2026

The [baseline review](email-review-2026-12-26.md) describes Scheduler before this work. [PR 68](https://github.com/aindaco1/scheduler/pull/68) addressed the retry cutoff, message content, shared brand layout and meeting links in that order. [PR 69](https://github.com/aindaco1/scheduler/pull/69) added private diagnostics separately. See [email operations](../OPERATIONS.md#email-delivery-and-held-failures) for handling a held message.

## Local

Both dependency audits and `npm run check:offline` passed. The first change set passed 330 Worker tests and the combined tree passed 332. The final run covered 40 admin and 84 public responsive cases, 396 paired translations and 16 Jev unit tests. Live model evaluation ran in trusted CI.

- The [outbox fixtures](../../worker/test/recovery.test.ts) freeze the sender and message across retries. They cover the instant before the 23-hour limit, the boundary itself, an interrupted attempt, bad timestamps and crossing the cutoff during decryption. A mocked cancellation omits the old conference destination and management action.
- The [email checks](../../web/tests/email.mjs) exercise 31 synthetic messages in Chromium at 320 and 768 pixels, in light and dark themes. They check the text and HTML actions, zoomed text, keyboard access and absence of external requests.
- The [private API tests](../../worker/test/scheduler.test.ts) cover bounded counts, older rows and the public configuration boundary. Scheduled reminders awaiting their first attempt stay out of the issue list. The [dashboard tests](../../web/tests/browser.mjs) cover legacy counts, mixed reasons and the empty state.

## Continuous integration

| Change | Pull request | Trusted branch | Merged main |
| --- | --- | --- | --- |
| Priorities 1–4 | [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51992777926) | [Full checks](https://github.com/aindaco1/scheduler/actions/runs/51992777132) | [Main checks](https://github.com/aindaco1/scheduler/actions/runs/51993381714) |
| Priority 5 | [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51993413741) | [Full checks](https://github.com/aindaco1/scheduler/actions/runs/51993412847) | [Main checks](https://github.com/aindaco1/scheduler/actions/runs/51993785151) |

An [earlier PR run](https://github.com/aindaco1/scheduler/actions/runs/51992529464) caught clipping at 768 pixels in Spanish after the note guidance was added. The correction keeps the booking action and keyboard focus indicator in view. The responsive assertion remains in place.

All six runs in the table passed. Each trusted branch and main run completed 100 Jev questions with 16 correct calibration cases, 24 correct validation cases and 34 passing rendered cases. None needed an approval. There were no blocking findings.

## Production

At 19:03 UTC, Cloudflare activated Worker `1af3906a-445d-4d2b-a42f-5609cba2881c` from [1fb40b7](https://github.com/aindaco1/scheduler/commit/1fb40b778d0097ae008b820cbfd2f40ee17250af) on all traffic. The previous Worker was `ec98292b-a3e0-4fe0-8215-16c70063343b`. The Durable Object namespace, plain configuration, ten secret names and `v1` encryption setting matched the preflight. Keep a [compatible reader](../OPERATIONS.md#encrypted-record-upgrades) for rollback.

Two early checks of the booking and privacy pages saw unexpected asset references in the first 30 seconds after activation. Four subsequent passes each verified all 17 route checks and all 16 build asset hashes. The route checks included eight localized pages, robots, sitemap, health, configuration, the anonymous session response and four protected owner reads returning HTTP 401 with `no-store`.

Chromium loaded the deployed English pages at 768 pixels and Spanish pages at 375 pixels. With API and Turnstile requests intercepted, it verified the booking note disclosure, booking action, rejected guest mail, pending owner retry and read-only presentation without horizontal overflow. The diagnostics used synthetic data and a simulated signed-in session.

## Providers and recipients

Two sequential public availability reads returned HTTP 200 with valid slot arrays in 697 ms and 197 ms. No real owner session, booking, calendar write, invitation or Resend send was used for these checks. Recipient rendering, authentication headers and inbox placement were not tested on this revision. A clear queue cannot confirm receipt.
