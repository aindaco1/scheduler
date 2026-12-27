# Changelog

## Unreleased

- Show the schedule time zone with temporary blackouts. Require a choice of UTC offset for a repeated hour and retain the exact saved time when a field is unchanged.

- Use the shared Design Core caret for booking, rescheduling and dashboard menus. Preserve native keyboard controls and the system indicator in forced colors.

- Show retry, rejection, uncertain delivery, expired and superseded mail counts in Calendar connections. Keep message bodies, links and recipient addresses out of the diagnostic breakdown.

- Stop uncertain mail retries at the shared 23-hour cutoff and hold inconsistent attempt history for review. Recheck the window immediately before delivery.
- Use the saved text brand and a single accessible light and dark email layout for guest, owner and sign-in messages. Keep the one-use sign-in terms in both languages and formats. Clarify zero-hour and one-hour deadlines.
- Link directly to supported Google Meet and Zoom rooms in active meeting mail. Omit the old destination from cancellation notices and explain where the guest note appears before booking.

- Clarify Jev checks for pending confirmations and rescheduled meetings in both languages. Match owner reviews to the full request and grading policy so unrelated edits do not prompt repeat approvals.
- Remove lingering outlines after clicking or tapping dropdowns in booking, rescheduling and the dashboard. Keep keyboard focus in place and show the outline for keyboard navigation and high contrast.
- Show upcoming meetings first and collapse read-only history. Settings → Bookings view defaults to seven days with a 30-day option. Cancelled meetings keep their separate timer. The server rejects new owner changes once a meeting has ended.
- Group weekly intervals by day, keep meeting types and locations expandable, and add compact fields with inline units, keyboard-accessible help and two rows of tabs on phones.

- Update the iCloud XML validator to SAX 2.0.0 with its bundled TypeScript definitions. Add checks for unbound namespaces, mismatched tags and incomplete trailing markup.
- Update Playwright to 1.66.1, Sass to 2.2.0, TypeScript to 7.1.2 and Wrangler to 4.176.1. Keep the standalone Sass compiler separate from Vite’s optional Sass 1 integration and check the installed dependency tree in CI.
- Refresh the guides for 1.0.13 and preserve earlier status entries in [release history](docs/history/release-notes-2026.md).
- Record the [owner’s review](docs/release-evidence/maintenance-2026-12-26.md#owner-decision) of the exact Spanish rescheduling email under the December 26 maintenance policy.

## 1.0.13 — 2026-12-26

- Activate bound writes for provider credentials, recoverable management links and queued mail in the upstream deployment. Existing ciphertext stays readable with the same key. For existing installations, [deploy 1.0.12 first](docs/OPERATIONS.md#encrypted-record-upgrades) and retain it as the rollback target.

## 1.0.12 — 2026-12-26

- Count bookings across the whole owner date when applying a daily limit, including a 25-hour day. Listing, booking and rescheduling use the same local window.
- Show UTC offsets for repeated clock times in the picker, review, dashboard, private management and newly composed mail. Guest move confirmation also identifies the saved email time zone when it differs.
- Limit new owner sign-in links to three per 15 minutes across networks. Add **Sign out everywhere** to revoke all sessions, outstanding links and pending OAuth authorizations.
- Let owners pick an available time for an existing meeting and compare it with the guest’s local time. Manual entry uses the saved schedule zone. Unchanged move retries reuse the request ID.
- Show saved setup, the last successful calendar conflict check and held email in Settings. Distinguish a paused page from missing configuration, lost access and temporary failures.
- Remove metadata from new logo uploads. Read both legacy and versioned encrypted records and support opt-in writes bound to a provider, booking or mail job. Follow the [reader-first rollout](docs/OPERATIONS.md#encrypted-record-upgrades).
- Report the HTTP status of failed Jev requests without logging provider details. Keep the evaluation credential out of build and test subprocesses.
- Use the shared Platform 0.84.0 dark mode button in both languages. Selecting the current device theme resumes automatic switching.

## 1.0.11 — 2026-12-17

- Share axe checks across five browser suites, keep touch inputs readable and preserve the scheduler’s provider timeout response when upgrading Platform to 0.72.0.

- Update the pinned GitHub Actions for Node setup to 7.2.0 and Ruby setup to 1.348.0. Update Playwright to 1.65.2, Prettier to 3.10.2 and Wrangler to 4.171.1.

## 1.0.10 — 2026-12-05

- Upgrade the CalDAV client used for iCloud calendar discovery and conflict checks to tsdav 2.5.2. Existing installations keep their saved connections, booking settings and database.
- Resolve development dependency advisories in both Miniflare installations with ws 8.23.0 and in the Jekyll build with Addressable 2.10.0. [WebSocket advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) · [Addressable advisories](https://github.com/sporkmonger/addressable/security/advisories)
- Incorporate the November and December tooling updates through Wrangler 4.169.1, Sharp 0.35.6, Playwright 1.65.1, axe-core 4.14.1, Sass 1.108.2, Prettier 3.10.1, Node types 26.6.11 and the SHA-pinned Ruby setup action 1.346.0.
- Provide a downloadable checkout with both pinned Dust Wave repositories. [Release and upgrade instructions](docs/FORKING.md#local-development-and-upgrades)

## 1.0.9 — 2026-10-28

- Let the header home link use its visible brand/Scheduler text or logo alt text
  as its accessible name, including after removing a logo or clearing the brand.
- Update dependencies in two reviewed batches: tsdav 2.5.0, Zod 4.6.7,
  development tooling, and SHA-pinned Node/Ruby/artifact actions. Preserve the
  supported Vitest 4/workerd combination and both Dust Wave submodule pins.
- Resolve Miniflare's Undici to patched 7.30.1 and the Cloudflare test pool's
  nested Zod to the patched direct version, clearing the October 26 audit failures.

## 1.0.8 — 2026-10-13

- Update development tooling (Wrangler, Sass, Acorn and Node types) and resolve
  `source-map-js` to patched 1.2.2, clearing its dependency-audit finding.
- Update tsdav to 2.3.5 and verify that mixed XML text/CDATA and unrelated
  same-name XML properties preserve iCloud busy intervals.
- Allow the repository owner to explicitly run the complete live Jev gate on a
  reviewed branch before merging. Ordinary PR checks remain offline; semantic
  thresholds, model policy and controls are unchanged.
- Record the owner's exact-copy approval for the Spanish rescheduling email's
  uncertain Jev finding. Changed text, failures, failed controls and incomplete
  evidence remain blocking under the existing review policy.

## 1.0.7 — 2026-10-05

Email the admin when a new booking is confirmed, after required calendar writes succeed.

- Send the configured `ADMIN_EMAIL` the guest's name and email, meeting type, date/time in the owner's time zone, duration, location or joining URL, optional guest note and private dashboard link. Replies address the guest; the message follows the booking's English or Spanish language.
- Queue guest and admin mail atomically with confirmation, using separate durable delivery IDs, encrypted frozen payloads and bounded retries. Recovery cannot enqueue duplicate notifications. Existing confirmed bookings are not backfilled.
- Preserve outstanding mail failures when the other recipient's message succeeds. Add delivery, recovery, revision-race, localization and narrow-layout checks.

## 1.0.6 — 2026-10-05

Fix iCloud calendar discovery failures blocking booking confirmation even when the selected calendar remains readable. Existing credentials and calendar selections are retained.

- Read saved iCloud calendars directly for conflict checks. Account-wide discovery is only needed for the owner's calendar picker, removing an unnecessary failure point from availability, booking, rescheduling and queued operations.
- Retain fresh, complete conflict checks, bounded retries, validated Apple hosts, authentication and atomic reservations. Deleted or inaccessible calendars still block booking.
- Parse strictly validated calendar XML even when the upstream Content-Type is missing or incorrect, preventing the DAV library from silently dropping busy events.

## 1.0.5 — 2026-10-05

iCloud calendar-read recovery. Existing installations retain their saved credentials and selected calendars; no migration is needed.

- Retry a temporary iCloud discovery or conflict-read failure once after 500 ms, rebuilding discovery and rereading every selected iCloud calendar. Apply the same recovery to listing, booking, rescheduling, verification and queued booking operations. Never accept partial or stale results.
- Stop automatic recovery for rejected credentials, throttling, long Retry-After instructions, unsafe responses and slow initial failures. Distinguish iCloud access problems from temporary failures in the English and Spanish owner dashboard.
- Record only bounded iCloud recovery outcomes and booking/rescheduling failure codes. Avoid stacking the browser's retry on the server's exhausted iCloud recovery.

## 1.0.4 — 2026-10-02

Zoom setup guidance and dependency maintenance. Existing installations need no migration or provider reconnection.

- Document per-owner Zoom app setup, required scopes, matching Scheduler branding and safe credential replacement. Distinguish private installations from a publicly distributed Zoom integration.

- Update Wrangler to 4.142.0, Sharp to 0.35.5, Sass to 1.105.0, Prettier to 3.9.9, Node types to 26.6.3 and the SHA-pinned Ruby setup action to 1.327.0.
- Pin Miniflare's Undici dependency to patched 7.30.0 to clear current security advisories without downgrading the Cloudflare test pool. Retain the supported Vitest/workerd combination and both shared-package pins.

## 1.0.3 — 2026-09-28

Zoom invitation reliability and dependency maintenance. Existing installations need no migration or provider reconnection.

- Send Zoom creation and rescheduling timestamps in the documented whole-second UTC format. Removing milliseconds avoids a provider parsing ambiguity that matches the observed seven-hour scheduled-time shift; the booked instant and selected timezone are retained.
- Allow participants to join newly created Zoom meetings anytime before the host, without a waiting room. Existing meetings retain their provider settings unless updated separately.
- Include Zoom joining details in calendar descriptions as well as the location, in English and Spanish. Calendar clients that rewrite the location retain a second copy of the link.
- Check Zoom links during invitation creation, recovery and rescheduling. Restore empty locations and append missing joining details without replacing owner notes, custom locations or attendees. Use Google's event version to protect concurrent edits; keep failed or uncertain repairs pending and reuse the original event and Zoom meeting.

- Update tsdav to 2.3.4, Wrangler to 4.136.0, Node types to 26.6.2, Prettier to 3.9.8, and the SHA-pinned Ruby setup action to 1.325.0. Retain the supported Vitest/workerd combination and both shared-package pins.

## 1.0.2 — 2026-09-23

Required semantic checks, clearer pending status, available-date paging and invitation identity. Existing installations need no migration or provider reconnection.

- Require live Jev evaluation alongside deterministic checks for synthetic English/Spanish booking flows and rendered emails. Reuse Platform Test Core, retain raw evidence and separate labeled controls, block failures/unapproved reviews/incomplete results, and provide explicit offline/preview commands. Wire trusted-main CI for a dedicated Workers AI credential; pull requests remain explicitly offline.
- Record an owner-approved review exception for the exact English pending-copy finding. Bind it to the candidate, question, policy and model; retain raw scores and block changed text, failures, unrelated reviews, control failures and incomplete evidence.
- State explicitly in English and Spanish that a new pending meeting is not confirmed yet. Keep waiting-for-calendar guidance shared across pending operations without implying an existing reservation has lost confirmation.
- Include disposable Jev evidence in the existing cleanup command while retaining dependencies, local secrets and development database state.

- Page booking and guest rescheduling by seven dates with actual availability after minimum notice. Skip unavailable dates, retain all slots for each displayed date, look ahead before enabling Next, and stop at the configured horizon. Keep provider failures visible and preserve location/time-zone browsing context.

- Identify the host in new calendar invitations using the saved Display name and connected Google account. Titles include both participants, descriptions name the host and guest in the booking language, and the host is included as an accepted attendee. Preserve existing events and guest responses during recovery and rescheduling.
- Update Zod to 4.6.5, Wrangler to 4.131.2, Sass to 1.104.1, Node types to 26.5.1, and the SHA-pinned Ruby setup action to 1.322.0. Retain the Cloudflare-compatible Vitest 4 and workerd pins; verify the combined updates with the full check and dependency audits.
- Detect variable-length GitHub App installation tokens in the source audit, including dots, underscores, and hyphens, while keeping credential values out of diagnostics.

## 1.0.1 — 2026-09-10

Security audit, recovery verification and meeting sharing. Existing installations need no schema migration or provider reconnection; preserve the namespace and encryption key.

- Complete the documented engineering audit and fix all seven confirmed findings. Keep credential-bearing requests on approved endpoints and enforce response deadlines through body reads; sanitize provider diagnostics.
- Prevent a late Zoom refresh from restoring a disconnected credential and recheck booking state immediately before sending queued mail.
- Rate-limit guest management, reject out-of-policy reschedules before provider I/O, enforce the change deadline after provider reads, and return accurate client-validation errors.
- Update Ruby JSON to 2.21.2 for CVE-2026-71847, add fail-closed Ruby advisory checks alongside npm in CI, and avoid persisting checkout credentials.
- Add an isolated live Cloudflare recovery/quarantine drill and a production repair runbook. Verify restored SQL, KV, encrypted payloads and alarm state without touching live bookings or sending mail.

- Add Copy link for saved, active meeting types, localized meeting-specific Open Graph/X metadata and WebPage/Person/Service JSON-LD, runtime canonical/language links and a sitemap of active types. Render public summaries before JavaScript, supply a raster preview and Apple touch icon, and show a noindex 404 for retired or ambiguous meeting links. Saved content changes update previews without a rebuild.
- Organize maintainer guides around `docs/README.md`, move detailed contribution/security/license notices into `docs/`, and separate release evidence from research. Remove redundant root pointer files so each detailed guide has one home.
- Document Phase 2 separately, including two-way Google Calendar sync when a booked guest declines. Phase 2 features remain planned.

See the [audit report](docs/release-evidence/security-audit-1.0.1-2026-09-10.md) and [release verification](docs/STATUS.md) for evidence and limits.

## 1.0.0 — 2026-09-10

First stable, MIT-licensed release for a single owner's self-hosted scheduling page.

- Google Calendar and direct iCloud conflict checking; automatic Google invitations; Google Meet, Zoom and in-person bookings.
- Configurable notice, booking horizon, daily limits, default/per-type gaps and cancellation/rescheduling deadlines.
- Weekly hours, recurring and date-range blackouts, in-person-only travel blocks, and optional U.S. federal holiday blocking.
- Guest booking management, optional owner messages with changes, and up to three reminders.
- Private owner dashboard with logo upload, editable branding, optional Spanish, system themes and responsive layouts.
- Monday-based week navigation that stays in place when switching venues, bounded availability caching and one automatic retry for transient reads.
- Durable reservation/provider/email recovery, private credentials, Turnstile, access controls, and automated quality checks.
- Mobile/tablet save controls are centered; booking addresses and management summaries have clearer spacing, including with enlarged text.
- Node 24 CI and Acorn 8.18.0; retain Vitest 4 until the Cloudflare test pool supports the next major.
- Recursive-clone installation instructions, provider setup guide, documented upgrades and safe generated-output cleanup.

Existing installations need no new database migration or account reconnection for 1.0.0. Keep the Worker name, owner slug, migration and encryption key unchanged when upgrading. Provider setup and actual email receipt must be verified for each new fork.

Profiles, Stripe pay-what-you-can bookings (including free), and direct Proton integration remain phase 2. The owner deployment uses Proton through Google. This release does not claim public Google/Zoom app verification, universal Inbox delivery, or a formal accessibility certification.

See [release verification](docs/STATUS.md) and the [pre-1.0 development history](docs/history/pre-1.0.md) for dated evidence.
