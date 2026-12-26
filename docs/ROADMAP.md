# Roadmap

Prospective work, updated December 26, 2026. The [1.0.1 audit](release-evidence/security-audit-1.0.1-2026-09-10.md) and its fixes are complete. Phase 2 has no release date yet.

Current behaviour belongs in the [documentation index](README.md), completed changes in the [changelog](../CHANGELOG.md), and validation in [release status](STATUS.md) and [release evidence](release-evidence/).

## Transactional email and delivery

[Message inventory and Sendmate review](research/sendmate.md) · [Reproductions and verification limits](release-evidence/email-review-2026-12-26.md)

Priorities 1–4 are covered by [the changelog](../CHANGELOG.md#unreleased) and [email operations](OPERATIONS.md#email-delivery-and-held-failures). Keep owner diagnostics independent of post-acceptance delivery events.

- [ ] **5. Explain held mail without exposing it.** Extend the authenticated [connections summary](../worker/src/scheduler.ts#L622-L629) and [settings view](../web/admin.ts#L892-L913) with bounded counts by guest, owner and sign-in, plus the next safe action. Distinguish pending retries, terminal rejection and uncertain dispatch where the stored evidence permits it. Use fixed reason codes and an unknown fallback for older jobs. Preserve the cap, mark expired or obsolete jobs separately and avoid decrypting message bodies. Keep the aggregate for older clients.
   - Test authorization, the cap, mixed results, expired links, obsolete revisions and an empty queue. Keep addresses, identifiers, URLs, tokens, notes and raw provider responses out of the new mail diagnostics and logs. No automatic replay button. Direct the owner to reconcile provider history first. Keep tracking off and sending credentials narrowly scoped.
- [ ] **6. Consider signed delivery feedback only if needed.** Start with the Resend dashboard. Proceed only if post-acceptance failures need to surface inside Scheduler and the provider feed can be scoped appropriately. Keep this independent of 1–5. First validate an opaque, per-delivery correlation value on synthetic responses and signed events, including events arriving before the send response. Never match a shared-domain event by address alone.
   - If justified, default off. Use a dedicated route and secret, [bounded raw body](../shared/dust-wave-platform/packages/worker-core/src/request-validation.js), [signature and timestamp verification](../shared/dust-wave-platform/packages/worker-core/src/resend.js) before parsing and [shared status helpers](../shared/dust-wave-platform/packages/worker-core/src/outbox.js#L168-L195). Confine any same-origin exception to this signed POST. Keep only expiring correlation, deduplication and status data in the existing owner database. Ignore unrelated mail. Keep provider suppression authoritative.
   - Exercise missing, stale and invalid signatures, oversized bodies, foreign sends, duplicates, reordered events, retries, soft and hard bounces, complaints and suppression. A later delivery event must never clear a complaint. Keep API acceptance, recipient-server delivery and mailbox placement distinct. Never resend, unsuppress, mutate a booking or infer an RSVP from these events. See [Resend verification](https://resend.com/docs/webhooks/verify-webhooks-requests) and [replay behavior](https://resend.com/docs/webhooks/retries-and-replays).

### Email release checks

Apply the [common rollout](#acceptance-and-rollout) to each change. Keep the existing [Jev controls, full-candidate review rules and budget](QUALITY.md#required-jev-development-check). Run `npm run test:jev -- --dry-run` for changed copy, then full trusted CI including live Jev before release. Cover sign-in and owner mail deterministically. A changed candidate requires its own result. Keep the existing evaluator and controls. If a capture source must change, review the diff and update its source digest through the documented process.

Before claiming recipient acceptance, use a consenting test mailbox to check both parts, sender identity, SPF/DKIM/DMARC alignment, TLS, automatic headers, replies, direct links, placement and any forwarding. Verify the owner notification and single-use sign-in separately. Inspect actual Gmail, Apple Mail and Outlook rendering where available, recording gaps. Keep Google invitation checks separate from branded mail. No unsolicited test invitations or DNS changes. Roll back to the previous compatible Worker, preserve queued payloads and keys, and never replay an uncertain send.

## Priorities from the Punctual review

The [source comparison](research/punctual.md), [initial reproductions](release-evidence/punctual-review-2026-12-26.md) and [implementation evidence](release-evidence/punctual-implementation-2026-12-26.md) cover the six priorities. All six changes shipped in [1.0.12 and 1.0.13](STATUS.md#release-verification). The [operations guide](OPERATIONS.md#encrypted-record-upgrades) covers safe upgrades.

- [ ] Verify a long owner day and a repeated guest time against an isolated calendar with consenting participants before claiming provider acceptance.
- [ ] Review existing logos with the owner. Only a deliberate replacement changes an existing logo URL.
- [ ] Prioritize [Google decline reconciliation](#phase-2--two-way-google-calendar-sync) within Phase 2. Begin with read-only observations.

### Optional product experiments

- **One-off opening hours.** Allow a date to replace only that day's weekly owner hours. All blackouts, holidays, location rules, gaps, caps and external checks still apply. Start empty and keep closure in the existing blackout editor. Defer named schedules until multiple types need recurring differences.
- **Meeting-specific intake.** Try an optional bilingual label for the existing guest note before a form builder. Explain who sees the answer. Keep one bounded `topic` and the existing private delivery paths.
- **Morning agenda.** Default off. Use the existing alarm and encrypted Resend jobs, one logical delivery per owner date, confirmed starts only, no empty email. Test duplicate alarms, skipped or repeated hours, cancellation before dispatch and held delivery. Evaluate the pinned Digest Core renderer only if the current email template cannot serve the need.

For any new setting, preserve omitted fields from older clients, hidden Spanish text and revision-checked saves. Before adding private meeting-type fields, replace the object spread in `publicConfig` with an explicit projection that preserves the current public contract. Test both the JSON response and initial HTML. Verify existing bookings, reminder IDs and sharing metadata stay intact.

### Acceptance and rollout

Ship each change separately. Keep Jekyll, one Worker, the owner's SQLite Durable Object and the pinned packages. Use the existing [quality checks](QUALITY.md#commands-and-evidence) and [CI split](../.github/workflows/check.yml). Run focused fixtures first, then `npm run check` and `npm run audit:dependencies` for functional changes. Record blocked live Jev separately from deterministic results. Exercise English, Spanish on and off, both themes, keyboard, 320 px and 200% text for changed flows.

Update the owning API, operations or security guide when behavior changes. Record local, CI, deployed and consenting provider/recipient evidence [separately](STATUS.md). Use read-only deployment smoke checks. Pause new bookings if safety is uncertain, preserve reservations and in-flight jobs, and revert to a data-compatible Worker. Never restore an older database just to undo a release.

## Phase 2 — paid bookings with a sliding scale

- [ ] Add Stripe payments with an owner-configurable pay-what-you-can amount, including a free option. A zero-price booking must work without collecting payment details.
- [ ] Define suggested pricing, any minimum/maximum amounts, currency, cancellation/refund policy and the guest's final price before checkout.
- [ ] Coordinate payment, temporary slot holds, confirmation, expiry, retries and refunds through the existing reservation and durable job paths. Prevent duplicate charges and orphaned bookings.
  - Count an unexpired checkout reservation in the same owner conflict and cap checks across profiles. Enforce expiry on reads even if an alarm is late. Only the matching operation can convert its hold once, after verified payment and fresh conflict checks. Race expiry against duplicate or late payment events and test compensation when a paid slot can no longer be honored.
- [ ] Reuse the relevant Dust Wave payment/email packages and patterns. Verify paid and free booking lifecycles with Stripe test mode before authorized production acceptance.

## Phase 2 — booker-selectable profiles

- [ ] Let guests choose profiles such as **Dust Wave** or **Volver**, with the appropriate branding, meeting types, locations and destination calendar.
- [ ] Keep one person as the availability and conflict boundary across profiles; choosing another profile cannot allow double-booking the same owner.
  - Default unassigned types to the existing owner configuration. Keep the chosen calendar and authorized identity with each booking for retries and changes. Test simultaneous claims through different profiles and profile edits while jobs are pending.
- [ ] Use provider-authorized organizer identities and make the selected profile clear in the booking, invitation and messages. Share configuration and scheduling logic instead of maintaining separate schedulers.

## Phase 2 — direct Proton integration

- [ ] Revisit current integration options and use [the Protoxide research](research/proton-integration-notes.md) as the starting reference.
- [ ] Complete its [feasibility milestone](research/proton-integration-notes.md#phase-2-feasibility-milestone): conflict reads, event identity, create/update/cancel, actual invitation delivery, recurrence, Busy/Free behaviour, recovery, credential custody and an appropriate always-available runtime.
- [ ] Support the work profile's Proton calendar directly only once the full booking and invitation lifecycle is proven. Keep the existing Google subscription as the fallback while feasibility is unresolved.

## Phase 2 — two-way Google Calendar sync

The required guest-facing case: **when the booked guest declines the invitation through their calendar and that response reaches Google Calendar, the booking must appear as cancelled in Scheduler.** Version 1.0 does not yet reconcile that response into its own booking state.

**Suggested first milestone.** Start with a bounded read-only reconciliation pass over upcoming confirmed bookings, using the existing alarm and [Google adapter](../worker/src/providers/google.ts). Fetch only the event fields needed for identity, version, times and [attendee status](https://developers.google.com/workspace/calendar/api/v3/reference/events). Keep attendee addresses out of the availability cache and diagnostics. Measure read volume and latency before adding a webhook. Then enable only the verified decline transition described below.

- [ ] Reconcile changes to Google events created by Scheduler with the matching booking. Match the stored calendar/event identity and the booked guest; unrelated events or another attendee's RSVP must not cancel a booking.
  - Match the connected account, destination calendar, deterministic event ID, private owner/booking markers and a single explicit decline by the booked address. Missing or partial attendees, a missing event, a changed time and an unavailable provider are separate states. None alone proves a guest declined.
- [ ] On a confirmed guest decline, use the existing cancellation state and recovery path, stop future reminders, and apply the configured cancelled-booking visibility period. Reconcile the associated provider event so a cancelled reservation does not leave an orphaned busy event blocking the time.
  - Recheck local revision and status after I/O. Serialize against simultaneous moves and cancellation. Record Google as the source of a verified decline, including after the guest deadline. Only the internal job may act on that signal. Reuse the durable cancellation job, verify the latest RSVP and use [conditional Google writes](https://developers.google.com/workspace/calendar/api/guides/version-resources). On a changed version, read again before deciding. Define reversal and notification policy before enabling writes. Ensure one cleanup and at most one change notice per transition.
- [ ] Reflect organizer cancellations/deletions and externally changed meeting times in Scheduler. Define the conflict policy for external time edits and the notification/provider-cleanup policy before implementation; keep existing Scheduler-to-Google changes working.
- [ ] Evaluate authenticated change notifications with durable reconciliation and catch-up for missed updates. Confirm provider state before applying changes; handle duplicates, delayed/out-of-order updates, expired subscriptions, revocation and failed reads without feedback loops or duplicate notices.
  - [Google push notifications](https://developers.google.com/workspace/calendar/api/guides/push) are hints and can be lost. Retain periodic catch-up. If using [incremental sync](https://developers.google.com/workspace/calendar/api/guides/sync), advance the cursor only after the last page is durably handled. A 410 resets the sync projection only. Never clear Scheduler bookings or jobs.
- [ ] Verify the full cycle with designated test calendars: Scheduler booking → Calendar decline/cancellation/time edit → matching Scheduler state, reminders and availability. Include a late decline, a repeated update and recovery after a missed notification. Treat a local-only deletion that never reaches Google separately from an actual declined RSVP.

## Test quality follow-up

- [ ] Verify actual Zoom rescheduling read-back and expand creation checks across
  timezones after the whole-second UTC correction, using an owner-approved
  attendee-free fixture or the next authorized real booking. Denver creation
  and guest-first admission passed in the [October 2 live test](release-evidence/zoom-guest-first-2026-10-02.md);
  rescheduling and other timezone cases remain unverified. Compare saved provider
  instants; local contract tests do not prove live provider acceptance. See the
  [timestamp evidence](release-evidence/zoom-timestamp-2026-09-25.md).

- [ ] Expand Scheduler-specific Jev controls with fluent bilingual review and fresh validation after rubric changes. Keep failures and unapproved uncertain results blocking; do not loosen the judge merely to pass current copy. The current workflow belongs in [Quality](QUALITY.md#required-jev-development-check).

## Scope and sequencing

The completed 1.0.1 audit precedes new Phase 2 features. Profiles, payments and Google reconciliation can proceed independently of the Proton feasibility milestone. Phase 2 remains centred on one owner's schedule; public multi-owner hosting is a separate scope decision.

Keep the Jekyll, Cloudflare, Resend, Stripe and GitHub stack, reuse pinned shared packages, and extend the existing scheduling/reservation logic. Move completed work into the changelog with its evidence rather than treating a roadmap checkbox as release acceptance.
