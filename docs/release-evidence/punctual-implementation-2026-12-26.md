# Scheduler improvements · December 26, 2026

The [comparison](../research/punctual.md) and [original experiments](punctual-review-2026-12-26.md) describe Scheduler at `f106cc4`. This record covers the subsequent local implementation with the same Platform 0.84.0 and Jekyll Template 0.1.0 pins. No schema migration, new runtime dependency, provider account or secret is required.

## What the fixtures establish

| Priority | Local evidence |
| --- | --- |
| Daily cap | [Scheduling tests](../../worker/test/scheduler.test.ts) cover both ends of 23-, 24-, 24½- and 25-hour days, narrow and wide searches, moves and competing requests for one remaining opening. The uncapped control keeps distinct non-overlapping reservations available. |
| Repeated hours | [Picker and private move](../../web/tests/booking-weeks.mjs) distinguish both Denver starts in English and Spanish. The Tokyo view confirms the saved Denver offset, retries the same ISO start and request ID after a lost response, then polls the final time. [Mail tests](../../worker/test/email.test.ts) cover guest and owner output, Lord Howe, Chatham, spring and a no-DST control. |
| Owner access | [HTTP and job tests](../../worker/test/scheduler.test.ts) exercise multiple networks, concurrent requests, expiry, single use and an identical delivery retry. Revocation clears outstanding sessions, login and OAuth state and queued login mail. The previous callback cannot replace credentials after sign-out. Booking work survives. |
| Owner moves | [Browser tests](../../web/tests/browser.mjs) cover keyboard selection, guest time, invalid manual times, preserved messages and an unchanged retry. [Authorization tests](../../worker/test/audit.test.ts) check rejection before provider reads. The scheduling tests compare paused owner and guest lookups and confirm failed checks leave the original booking intact. |
| Saved setup | Fresh setup, intentional pause, offline edits, stale settings, discovery without a successful conflict read, and a provider response arriving after a settings edit are covered. The [recovery suite](../../worker/test/recovery.test.ts) keeps a held guest message visible after the admin message succeeds. Only the private diagnostics return the capped count. |
| Privacy | [Logo tests](../../worker/test/logo.test.ts) check metadata filtering, progressive scans, content addresses, active publication, failed replacement, draft limits and caching. [Browser fixtures](../../web/tests/settings.mjs) exercise real decoding and JPEG rotation. [Encrypted-record tests](../../worker/test/security.test.ts) cover historical ciphertext, mixed reads, invalid versions, altered data and swapped identities. |

## Image processing

The dashboard uses the browser’s native raster encoder. The Worker filters bounded PNG chunks or JPEG markers without allocating a full pixel buffer. A 2048 × 2048 RGBA canvas represents 16 MiB before browser overhead. The Worker uses one extra compressed-byte buffer of at most 1,000,000 bytes for filtering. Direct API clients must apply orientation and color conversion before upload. The filter removes container metadata and validates image structure and dimensions. It does not decode every compressed pixel or remove visible information.

In a local Node 26.12.1 check, Sharp generated solid-color fixtures with a synthetic author field. The decoded pixels before and after Worker filtering matched exactly, including PNG alpha. Median filtering times over 51 iterations were 0.006 ms for 512 px PNG, 0.011 ms for 2048 px PNG and 0.074 ms for 2048 px progressive JPEG. These measurements exclude browser encoding and network, storage and hashing costs. They do not measure deployed CPU, worst-case inputs or JPEG re-encoding loss.

## Upgrade safety

[The local drill](../../worker/test/record-upgrade.test.ts) copied and restored the six SQL tables with mixed record formats. It compared the restored digest, decrypted synthetic credentials, a management token and held mail, and confirmed that quarantine paused bookings with zero sessions, no alarm and zero runnable jobs. Two concurrent Zoom refresh callers shared one rotation from legacy to bound storage. The [operational drill](../../scripts/recovery-drill/worker.ts) now seeds a versioned mail payload alongside legacy records by default. Cloud bookmark restore, KV recovery and real alarm lifecycle remain separate checks.

Follow [Encrypted record upgrades](../OPERATIONS.md#encrypted-record-upgrades). Production configuration still defaults to legacy writes. No stored records or logos were migrated.

## Verification boundaries

- **Local** · The deterministic portion of `npm run check` passed including the 17-file template contract, both TypeScript projects, 15 tooling tests, 301 Worker tests in 20 files, the Jekyll build, quality checks, fork setup, browser acceptance and Wrangler dry run. The main test configuration exercises `v1` writes. A separate local configuration omitted the write flag and passed the same 301 tests. The upgrade fixture explicitly exercises both formats.
- **UI and size** · Eight localized shells and 356 message pairs passed quality checks. Browser coverage included axe, keyboard operation, the Spanish owner picker at 320 px, 40 responsive admin checks and 84 responsive public checks. Initial gzip sizes in bytes were 11,187 for booking, 9,919 for management, 74,706 for admin and 6,729 for privacy. Worker dry run reported 316.44 KiB gzip.
- **Dependency and source checks** · `npm run audit:dependencies` reported zero npm vulnerabilities and zero findings across 34 Ruby packages. `git diff --check` and Prettier for changed TypeScript and browser scripts passed. A full stylesheet format check also flagged pre-existing formatting in `.meeting-share`. The picker styles match the formatter and the unrelated block was left intact.
- **Live Jev** · The initial run stopped without a valid first response. The final run on the revised source returned HTTP 401 on its first Cloudflare model request. No question received a judgment. The local Wrangler OAuth session was signed in and reported no Workers AI scope. No dedicated API token was set. `npm run check` exited 2. Release requires a successful run with the [configured Workers AI credential](../QUALITY.md#credentials-spending-and-ci). No threshold or approval changed.
- **CI and deployment** · Neither ran for this working tree. No real restore, production record rewrite or rollout occurred.
- **Provider and recipient acceptance** · All scheduling, sign-in, OAuth, Zoom and Resend fixtures were synthetic. No real calendar event, invitation or email was sent. Live provider and recipient acceptance remains outstanding.
