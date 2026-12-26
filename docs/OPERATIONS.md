# Development and operations

For a new deployment, follow [the fork/setup guide](FORKING.md). Identity and public routes come from Wrangler vars, so use `npm run build` rather than bare Jekyll.

## Architecture and local checks

Jekyll produces static shells, Inter/font assets and small browser entrypoints. A Cloudflare Worker serves them and the same-origin API. One SQLite Durable Object per owner contains settings, bookings, hashed sessions and a durable provider/email job queue. No separate SQL server, Redis, D1, KV, or application server is required.

Clone with `--recurse-submodules`, then run `npm ci`, `bundle install` and `npx playwright install chromium`. Use Node 24+ and Ruby 3.1+; CI uses Ruby 3.3. Copy `.dev.vars.example` to `.dev.vars`, generate separate random secrets at least 32 characters long, and supply provider credentials. `npm run dev` builds and serves at http://localhost:8787. It is not a fixture/demo authentication bypass.

`npm run check:offline` checks pinned shared-template synchronization, Worker and browser TypeScript, real Workers-runtime tests with mocked providers, the production Jekyll build, Chromium booking/admin/accessibility flows, and a Wrangler dry deployment. `npm run check` additionally captures synthetic rendered output and requires live Jev; see [Quality](QUALITY.md#required-jev-development-check). Browser fixtures never send real invitations. Browser screenshots are local under `work/frontend`; CI retains them briefly as artifacts. `npm run types` regenerates bindings after Wrangler changes. `npm run format` formats consumer code without modifying pinned dependencies.

## Deployment

The production configuration binds `scheduler.dustwave.xyz` as a Worker custom domain. The primary page is `/alonso`, with Spanish at `/es/alonso`. Only this Worker/domain is modified. `workers.dev` and preview URLs are disabled to keep the configured same-origin and Turnstile rules consistent.

For an existing installation, confirm the [encrypted record upgrade path](#encrypted-record-upgrades), run the [release checks](#local-cleanup-and-releases) and deploy the tested revision with `npx wrangler deploy`. For a new installation, follow [first deployment](FORKING.md#4-deploy-configure-and-verify). Provision secrets with `npx wrangler secret put NAME`, or `npx wrangler secret bulk` from a private, ignored JSON file. Never put secrets in Wrangler vars, GitHub source, public build output, screenshots, or test fixtures. Do not replace `ENCRYPTION_KEY` without decrypting and re-encrypting stored credentials and queued emails first. Ordinary code redeploys preserve the Durable Object and its alarm queue.

Required bootstrap secrets: `SESSION_SECRET`, `ENCRYPTION_KEY`, `ADMIN_EMAIL`, `RESEND_API_KEY`, `EMAIL_FROM`, `TURNSTILE_SECRET_KEY`. Google additionally requires `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` before connection or booking is possible. The paused site and owner dashboard can be deployed before Google credentials are available. Zoom additionally uses `ZOOM_CLIENT_ID` and `ZOOM_CLIENT_SECRET` when a Zoom type is enabled. `TURNSTILE_SITE_KEY` is public and belongs in Wrangler vars.

The Check workflow runs on pushes, pull requests and a weekly schedule with read-only repository permissions. Deployment currently runs from the authenticated local Wrangler CLI; it does not store a broad Cloudflare credential in GitHub. A future deployment workflow should use a dedicated scoped credential.

## Owner setup

1. Sign in at `/admin/` using the exact `ADMIN_EMAIL`. Turnstile protects login requests. The email link is single-use for 15 minutes; the secure owner session lasts 12 hours. Guest booking does not require email verification.
2. Connect Google through a Web application OAuth client with Google Calendar API enabled. Use redirect URI `https://scheduler.dustwave.xyz/api/admin/callback/google`. Local development needs a separately registered localhost callback. The application requests `openid`, `email`, `calendar.readonly`, and `calendar.events`. Refresh tokens are encrypted in the owner object. Select the Google calendars that should block time, including the subscribed Proton work calendar. All writes use `primary`.
3. Connect iCloud with the Apple Account email and an app-specific password. The adapter discovers actual calendars, then you select Family and any other blockers. The application only reads iCloud, although Apple's credential itself is not restricted to read-only access. Account login, two-factor approval, and app-password issuance must be done by the account owner.
4. Provision Zoom using [the per-owner app setup](FORKING.md#zoom-for-your-own-scheduler), which owns the scopes, branding and credential instructions. This deployment's redirect and allow-list URL is `https://scheduler.dustwave.xyz/api/admin/callback/zoom`; forks use their own origin. Connect from the dashboard and keep Zoom types disabled until verification passes. Meet needs no separate Google Meet credential.
5. Set the actual owner timezone, weekly hours, temporary and recurring blackouts, locations and their hours, meeting types, gaps, and reminders. Choose blocking calendars explicitly. Repository seed settings are editable starting defaults; the confirmed live launch values are documented in [phase 1 decisions](decisions/phase-1.md).
6. Use Verify connections. The application reads current provider data before allowing bookings to be enabled. Read failures close availability. Enable bookings only after reviewing the actual hours and locations.

Google OAuth applications left in external Testing can receive short-lived refresh tokens. Review Google's current publishing/verification requirements for the intended personal deployment. Supply the scheduler home and privacy pages when configuring consent. A production deployment is not evidence that Google/iCloud/Zoom authorization or recipient delivery has been verified.

### Owner access and diagnostics

After three new links in 15 minutes, additional requests across networks return the same message and send no mail. The separate per-IP limit and Turnstile still apply. Check the owner inbox and spam folder for a recent unused link, wait for the window to reset, then check Resend delivery history and sender configuration if the problem persists.

Use **Settings → Other → Sign out everywhere** after losing a device. Confirming signs out this browser too. Unused links and pending OAuth authorizations expire immediately. Connected calendars, bookings and their mail jobs remain in place. Revoke compromised provider credentials at the provider as well.

**Settings → Calendar connections** describes the saved schedule. Save edits before checking it.

| Indicator | What to do |
| --- | --- |
| Setup needed | Review the missing items, including weekly hours, active meeting types and required calendars. |
| Bookings paused | Leave the switch off if you only want to manage existing bookings. [Reopen the page](#pausing-new-bookings) when ready. |
| Check saved settings | Select **Verify connections** to check the current calendar configuration. |
| Configured | Review the time of the last successful conflict check. Cached results do not advance it. A later failure closes availability. |
| Email delivery and held email | Review the [status by recipient role](#email-delivery-and-held-failures). Wait for pending retries. Check Resend history before any manual send. |

The timestamp records a successful calendar read. Check Zoom access and mail delivery separately.

### Zoom reconnection and app replacement

The Zoom **Connected** badge means Scheduler has a saved connection record. It
does not identify the Zoom user or prove the OAuth app still exists. If reconnect
fails on Zoom before consent, check the original app in its creator's Marketplace
account, its development/production credentials, and the deployment's exact callback.
An empty app list in one account does not prove deletion.

If the original app cannot be recovered, prepare a user-managed General OAuth
replacement using the six scopes and strict callback in the
[fork guide](FORKING.md#zoom-for-your-own-scheduler). Use the development view
and Local Test for a private deployment. Zoom documents
[app creation](https://developers.zoom.us/docs/integrations/create/),
[callback matching](https://developers.zoom.us/docs/build-flow/basic-info/oauth-info/)
and [local testing](https://developers.zoom.us/docs/build-flow/local-test/).
Keep the replacement scoped to the same Zoom user that owns existing meetings.
Scheduler rejects a changed provider identity while pending operations or future
confirmed bookings exist; do not clear that identity or disconnect to bypass it.

Before replacing production credentials, pause new bookings and review pending
operations. Record the active Worker version for rollback. Stage only
`ZOOM_CLIENT_ID` and `ZOOM_CLIENT_SECRET` together with
`wrangler versions secret bulk` from a private file; this creates a version without changing traffic.
Review that version before deploying it. Preserve the existing Worker, Durable
Object and encryption key. Do not store credential values in Git, logs or
investigation evidence. Reconnect through Scheduler's dashboard so its
session-bound OAuth state is present. A successful reconnect pauses the booking
page; verify connections and deliberately re-enable it after validation.
After successful authorization, the stored tokens belong to the replacement
client. Rolling back only Worker credentials does not restore the previous
connection; keep the matching client credentials and stored grant together.

Finally, read an existing meeting under the reconnected account to confirm host
identity and effective admission settings. Reconnecting does not transfer,
recreate or repair existing Zoom meetings. Test new meeting creation and actual
host/guest admission only with the owner's selected time and consenting recipient;
record provider and recipient outcomes separately from deployment.

## Booking consistency and recovery

To move an existing meeting, expand it in **Bookings** and select **Reschedule → Choose an available time**. The owner can override the guest deadline until a meeting ends. The picker starts in the saved schedule zone. Review the guest’s time and the optional message before confirming. Manual entry stays in the saved schedule zone even if the device is travelling. For a repeated hour choose the desired UTC offset in the picker. A nonexistent local time cannot be submitted. On a lost response retry the unchanged move in place or refresh the booking before starting another operation.

The public booking and guest rescheduling pickers show seven dates with available slots per page, starting after minimum notice. Fully unavailable dates are skipped, including weekends, blackouts and fully booked days. Next shows the next seven available dates; the final page may contain fewer. Dates use the visitor's selected time zone, every slot on one date stays on that page, and the label names the first and last displayed dates. The configured booking horizon remains measured from the visit time, not from the first available date. If minimum notice reaches the horizon, the picker shows no availability without making a date-range request.

The shared picker scans consecutive ranges of seven local dates using the existing availability endpoint, stopping after finding one date beyond the page or reaching the horizon. That lookahead determines whether Next is enabled; each request stays within the eight-elapsed-day API maximum across daylight-saving transitions. Sparse schedules can require multiple reads, bounded by the configured horizon. It does not retain a second availability cache. Changing location refreshes from the current page's starting date, and changing time zone interprets that date in the new zone; returning to an earlier page rereads availability. Provider failures fail the entire page, including lookahead, rather than silently skipping dates. The usual single automatic retry, cancellation, stale-response protection and private rescheduling authorization apply to every scan.

Daily limits count distinct bookings by their start date in the schedule time zone. Midnight to the next local midnight can span 23, 24 or 25 hours. A pending move protects both times, counting the booking only once on each affected date. External busy events block their intervals without consuming the daily limit. A limit of zero disables the cap.

When local time repeats, match the UTC offset in the picker and review before confirming. A guest who changes the display zone can also check the saved booking zone used in email. Calendar invitations remain the provider’s responsibility.

Slots use the same rules for listing, booking, and rescheduling. Weekly hours use the owner's IANA timezone; minimum notice and cancellation cutoff use elapsed hours. Overnight periods can be represented as two periods meeting at midnight. Weekly From and Until controls use time pickers. Their display follows the browser locale; English uses a 12-hour clock where supported. A midnight Until value means the end of the selected day and is stored as `24:00`, preserving full-day and late-night ranges. Adjacent scheduler bookings require the greater of their two gaps; an external event receives the candidate meeting's gap. Calendar reads include recurring/all-day events. Busy events block time; Free/transparent events do not, including all-day Family events. An owner who needs extra time blocked can add a blackout. Incomplete or malformed provider responses fail closed.

The object rechecks external conflicts and claims each local interval synchronously before queuing provider writes. Google IDs derive from the booking UUID, so a lost insert response can be reconciled without creating another event. Google sends the calendar invitations; Resend sends separate branded confirmations, updates and reminders. These are intentionally different messages.

Rescheduling holds both the original and proposed time until provider updates succeed. A new conflict found before the Google write preserves the original booking. Uncertain Zoom creation is reconciled by the stored operation marker; the app does not blindly issue a second POST. An uncertain provider write can retain a pending reservation until it is reconciled. Reconnecting the same identity is supported; switching provider identities underneath active bookings is rejected.

Alarms retry pending jobs with bounded backoff. A failed job's error appears in the admin booking list. On `google_reconnect_required`, reconnect the same Google account. On Zoom uncertainty, inspect the scheduled meeting with the booking reference before any manual repair. Do not delete a reservation simply to free a slot while an external creation may have succeeded. The dashboard can cancel pending bookings and the cancellation job reconciles provider outcomes.

Zoom invitations include the saved joining URL in both Location and a localized
description section. Creation, recovery and rescheduling verify the description
copy and restore an empty Location. Repairs append to the current description,
preserve a nonempty custom location, and never replace attendees or their RSVPs.
They use Google's `If-Match` event version so concurrent edits cause a retry from
a fresh event instead of losing notes. A failed or incomplete repair keeps the
booking operation pending; a lost repair response is recovered on the same event.
An unrelated Google Meet link never replaces the saved Zoom URL.

Keep joining notes as a localized label, a line break and the bare joining URL;
do not add paragraph tags or Markdown link syntax. Scheduler's formatter already
uses this form, with authored text escaped for Google's description field.
Apple Calendar can expose paragraph markup literally and include a closing tag
in an automatically detected URL. For a reported existing invitation, inspect
the actual client's notes and link target; a connector's normalized description
alone does not establish the stored markup or successful client synchronization.

New Zoom meetings allow participants to join anytime before the host, with the
waiting room disabled. This is set explicitly when creating the meeting; a
deployment does not change existing Zoom meetings. Update an existing meeting's
options in Zoom when needed. Zoom can reject scheduled-setting edits while a
meeting is in progress; leave the active call intact. The scheduled time itself
does not launch a meeting.

Zoom creation and rescheduling serialize the booking instant as whole-second UTC
(`YYYY-MM-DDTHH:mm:ssZ`) while retaining the selected timezone. Do not send the
milliseconds produced by JavaScript's `toISOString()`: Zoom has acknowledged
that this unsupported format can be interpreted as local time. See the
[timestamp investigation](release-evidence/zoom-timestamp-2026-09-25.md).
This correction applies to future writes; it does not retime existing meetings.

This is not continuous Calendar reconciliation. A confirmed event edited outside
Scheduler is not polled or rewritten automatically. If its joining information
is missing, compare the saved booking and original confirmation with the actual
Google event, then restore the original Zoom URL on that event. Do not create a
replacement Zoom meeting. Separate the observed missing field from any hypothesis
about the calendar client that removed it.

Email messages and sender are frozen on first dispatch, with a stable Resend idempotency key. The shared retry window closes exactly 23 hours after the first attempt. The Worker checks again immediately before sending and holds uncertain jobs with a missing or future attempt time. A reminder's first attempt is its scheduled time, not its original enqueue time. Stale reminders after cancellation/rescheduling are discarded. An email API acceptance alone does not prove inbox delivery.

External calendars cannot participate in the local database transaction: a last-second edit made directly in Google/iCloud can race a scheduler write. Final provider conflict reads narrow that gap, but they cannot eliminate it. Proton's subscription-through-Google refresh delay is accepted for phase 1. Keep direct Proton integration in phase 2.

## Private data and maintenance

Provider credentials and management tokens are encrypted; login/session token lookups use hashes. Guest names, email addresses, topics and booking times remain in private storage for booking management. There is no automatic booking-history purge in phase 1. Guest management links carry secrets in the URL fragment; API requests use an Authorization header or JSON body. Public pages never expose busy-event titles or account credentials. Guest management allows 120 reads per minute and 20 mutations per ten minutes per IP, separately from booking/login/availability limits.

Pause bookings before operational repairs. Use Cloudflare's Durable Object storage recovery facilities if a data repair requires rollback, preserving the encryption key separately. Do not roll back only provider state or only local reservations without reconciling the other side. Cloudflare observability redacts request query strings, including OAuth callback values. Review redacted job error classifications instead of logging provider response bodies or full callback/management URLs.

## Backup and recovery

Cloudflare's [SQLite PITR API](https://developers.cloudflare.com/durable-objects/api/sqlite-storage-api/#pitr-point-in-time-recovery-api) restores SQL and KV state within its 30-day history. It is not available in local emulation. The encryption key is outside that storage: keep a separate secure copy of it and the deployment identity/configuration. A different key cannot decrypt recovered credentials, management tokens or frozen mail. A namespace deletion, lost key, or archival requirement beyond that window needs a separate recovery design; no independent export/backup service is shipped here.

Rehearse the actual platform mechanism with synthetic data:

```sh
node scripts/rehearse-recovery.mjs --live-isolated
```

This uses the configured account to create a temporary `scheduler-recovery-…` Worker and a new namespace. It never binds production state or supplies real provider credentials. It validates authentication, all six SQL tables, KV, encrypted payloads, an alarm, restoration, and quarantine, then deletes that temporary Worker. Ignored `work/recovery-drill-*/evidence.json` contains safe counts/outcomes; neighboring files are private operational scratch. A failed cleanup is an error and identifies the exact temporary resource. Do not point the fixture runner at production.

For a real incident:

1. Preserve the current source/configuration, Worker name, owner slug, namespace/migration identity and encryption key. Record the affected bookings privately and stop public mutations. Pausing new bookings alone does **not** stop management actions or alarms.
2. Use an access-controlled temporary maintenance Worker on the **existing namespace**, with normal mutation routes and all provider/email dispatch disabled, including its alarm handler. Do not add an Internet-accessible restore route to the normal app. Take a pre-repair bookmark. Review the repair and selected timestamp before invoking any restore.
3. Select the known-good bookmark, call `onNextSessionRestoreBookmark`, retain its returned undo bookmark privately, and restart with `ctx.abort()`. Confirm SQL/KV restoration and decrypt a controlled record with the preserved key. The isolated fixture shows this exact platform sequence; production credentials and guest rows must never be logged.
4. While still in maintenance, keep bookings paused, clear `tokens` to invalidate restored login/session/OAuth entries, remove the alarm, and hold queued jobs for review. The fixture's `quarantine()` transaction rehearses these steps. Do not replay all restored work: a provider or recipient may already have accepted it after the restored timestamp.
5. Reconcile affected Google event IDs, Zoom reference/attempt markers, local reservations and Resend idempotency/history. Keep uncertain slots reserved. Mail beyond the deduplication window stays held. Re-enable only reviewed operations with their original IDs; do not manufacture replacement events or resend automatically.
6. Restore the audited application on the same namespace, verify fresh conflicts and authorized access, rearm only reconciled jobs, and reopen bookings deliberately. Record deployed/provider/recipient outcomes independently.

Disconnect removes local provider credentials and pauses bookings; revoke compromised credentials in the provider account as a separate step. For an encryption-key rotation, preserve the old key, stop writers, re-encrypt every encrypted config/booking/job value with a deliberate migration, verify decryptability and recovery, then switch keys. Changing `ENCRYPTION_KEY` directly is not a rotation procedure. Use **Sign out everywhere** for normal session revocation and clear all tokens during a restore. Changing `SESSION_SECRET` alone leaves stored opaque sessions valid.

### Encrypted record upgrades

Version 1.0.12 is the compatible rollback target for 1.0.13. The upstream 1.0.13 configuration enables bound writes. On an existing installation, preserve your own settings and complete steps 1 and 2 before adopting that variable.

1. Preserve the existing `ENCRYPTION_KEY` and namespace. Deploy the dual reader with `ENCRYPTION_WRITE_VERSION` absent or set to `legacy`. Keep this build as a rollback target. Version 1.0.12 writes the original base64 format by default.
2. Verify mixed records and quarantine with the isolated drill in [Backup and recovery](#backup-and-recovery). The local fixture restores SQL only. Verify the real bookmark, KV and alarm lifecycle in the separate disposable namespace before activation. Confirm every running reader and rollback target accepts both formats.
3. In the separate writer deployment (1.0.13 upstream), set the non-secret Worker variable `ENCRYPTION_WRITE_VERSION` to `v1` in `wrangler.jsonc` under `vars`. New writes use `v1.` followed by base64 of the random IV and AES-GCM ciphertext with its tag. The authenticated context includes the format and exact provider key, booking ID or mail job ID. Read existing ciphertext in place. Refreshes and new writes adopt the selected version, with no bulk rewrite or guest-link change.
4. If a record fails authentication or uses an unknown version, stop and preserve the record, key and original identity. Verify the deployment configuration and restore history. Never retry that record under a different purpose. To stop new versioned writes, restore `legacy` on a dual reader. After the first bound write, a Worker that only reads the original format is unsafe even if new writes have reverted.

## Live acceptance procedure

Use an owner-designated recipient and an explicitly selected test time for a real booking. Verify one main-Google event, correct attendee invite and conference/location, Resend inbox receipt, selected Google and Family conflicts, reschedule update of the existing event, cancellation, and reminder timing. Repeat for Zoom and a real in-person location. No unattended test should invite another person without authorization. Record local, CI, deployed, provider, and recipient evidence separately in STATUS.md.

For the deployed owner's account, September 9 acceptance is recorded in [STATUS.md](STATUS.md). Repeat this procedure for new credentials or forks. Self-addressed Google tests verify event/attendee writes, but do not prove a separate invitation email to an external attendee.

## Email receipt and spam

A Resend `delivered` event means the recipient mail server accepted the message; inspect the actual mailbox to verify placement. During launch, Gmail placed the test confirmations, updates and reminder in Spam even though its original-message view reported SPF, DKIM and DMARC all passing. The owner confirmed receipt. Gmail does not forward its spam to the owner's HEY address. Marking expected messages as not spam can help future classification, but it does not guarantee inbox placement for other guests. No broad mail filter or domain authentication policy was changed. Both open and click tracking are disabled in Resend.

Before changing DNS, inspect the received message's authentication results and Resend's domain state. Gmail attributed this case to similarity with past spam, not an authentication failure. See [Gmail sender guidelines](https://support.google.com/mail/answer/81126?hl=en) and [Resend deliverability guidance](https://resend.com/docs/knowledge-base/how-do-i-avoid-gmails-spam-folder).

References: [Worker custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/), [Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Google OAuth web server flow](https://developers.google.com/identity/protocols/oauth2/web-server), [Google token expiration](https://developers.google.com/identity/protocols/oauth2#expiration), [Apple app-specific passwords](https://support.apple.com/en-us/102654), [Zoom OAuth](https://developers.zoom.us/docs/integrations/oauth/), [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys).

The dashboard preserves unrelated edits if another tab connects a calendar or changes different settings while a save is pending. It re-reads current settings, merges only whole fields changed by one side, and retries once with the current revision. Competing edits to the same field (including an hours or calendar-selection list) remain a conflict; the server revision check is never bypassed.

## Email delivery and held failures

**Settings → Calendar connections** shows mail issues only when there is something to review. The held total counts messages whose automatic delivery stopped. The rows also include pending retries, so adding the rows may give a different total. Each count displays 100+ at the cap. Guest, owner and sign-in identify the recipient role without displaying an address or message.

| Delivery status | Next step |
| --- | --- |
| Retry pending | Wait for the next automatic attempt. A future scheduled reminder alone never triggers this warning. |
| Rejected by Resend | Check sender configuration, suppression and delivery history in Resend. Resolve the cause before considering any manual action. |
| Delivery uncertain | Verify the original attempt in Resend. A lost response can follow successful acceptance. |
| Expired or no longer current | Leave it alone. The link or reminder expired, the token was used, or the booking changed. |
| Reason unavailable | Older jobs may lack a specific cause. Check delivery history before acting. |

The summary never opens the encrypted payload. It cannot detect a later bounce, confirm mailbox placement or trigger a resend. Older dashboards still receive the held total.

The six transactional messages share an HTML layout and a plain-text version. **Settings → Your booking page → Brand name** supplies the text beside Scheduler. Clear the name to show Scheduler alone. The uploaded site logo and custom button color stay on the website. Mail uses system fonts, a high-contrast action, a light fallback and an optional dark theme without remote images. Sign-in includes both languages and states the 15-minute, one-use limit. Booking messages use the recorded language, including earlier Spanish bookings after Spanish is switched off.

Active meeting mail links directly to recognized HTTPS Google Meet and Zoom joining URLs, preserving the query string. For other destinations, open the private meeting details or owner dashboard. In-person directions remain plain text. Cancellation identifies the old appointment without inserting its address, joining link, entry instructions or management action. This cannot retract an earlier invitation. Guest notes appear in the owner notice and calendar description. Keep sensitive details out of notes.

The pinned Worker Core package supplies content-preserving delivery defaults. `EMAIL_REPLY_TO` is optional and falls back to the configured owner `ADMIN_EMAIL` for sign-in and guest booking mail. Admin booking notifications explicitly address replies to the guest. All include `Auto-Submitted: auto-generated`. Replies do not automatically cancel or reschedule a booking; the existing management link owns those actions.

When a new booking first reaches `confirmed`, Scheduler atomically queues a separate Resend notification to `ADMIN_EMAIL`, the dashboard sign-in address. The email includes the guest's name/email, meeting type, date/time in the owner's configured time zone, duration, location or joining URL and optional guest note. It follows the booking's recorded English/Spanish language and links to the dashboard, which requires the normal owner login; it contains no guest management token. Calendar writes and required joining-detail repairs must succeed before either confirmation is queued. This applies to newly confirmed bookings; deployment does not backfill already confirmed records or add admin cancellation/reschedule/reminder mail.

Guest and admin mail use separate durable IDs and the same encrypted, frozen-payload retry path. A failure for one recipient does not prevent delivery to the other or undo the confirmed booking. The dashboard retains an outstanding email error until all failed deliveries for that booking revision succeed; a held permanent/uncertain failure takes priority. Revision checks discard obsolete unsent notifications after a cancellation or reschedule. Verify admin mailbox receipt separately from Resend acceptance when checking a consenting real booking.

The outbox freezes the message, sender, reply address and headers before the first provider call. Retries keep the same idempotency key and exact body even after settings change. Provider `Retry-After` delays take precedence over normal backoff. Permanent Resend rejections stop automatic attempts and leave an encrypted held job; the booking shows `email_needs_attention`. Uncertain delivery also stops before Resend's 24-hour deduplication window expires. Inspect Resend history before any manual resend. A held message does not invalidate a confirmed calendar event.

The production `dustwave.xyz` domain has verified SPF and DKIM, a DMARC monitoring record, and disabled open/click tracking. Initial test messages passed Gmail SPF/DKIM/DMARC and TLS but landed in Spam. Authentication is necessary and does not guarantee Inbox placement. Keep this distinction in recipient acceptance evidence. See the [shared delivery guide](https://github.com/aindaco1/dust-wave-platform/blob/main/docs/email-deliverability.md) for the cross-project policy.

## Messages with owner booking changes

In **Bookings**, choose **Reschedule** or **Cancel**, then optionally enter a message (up to 2,000 characters). Confirming sends the note inside the guest’s reschedule/cancellation email once the calendar providers finish the change. Leave it blank to use the existing notification. The note is plain text, preserves line breaks, and uses the guest’s selected email language for its heading; the note itself is not translated. It is not added to the calendar description or future reminders.

Failed dashboard requests keep the draft available for retry. Accepted changes retain their note through provider recovery, and the email outbox freezes the message before its first delivery attempt. A reschedule rejected by a new conflict sends no reschedule notice. These notes can only be authored through authenticated owner actions.

## Travel and temporary blackouts

Under **Settings → Automatic blackouts**, enable **Block U.S. federal holidays** and save to block all meeting types on the 11 annual nationwide holidays. The option starts off, including for existing installations. It includes each holiday's actual date and the standard observed weekday: Friday for a Saturday holiday, Monday for a Sunday holiday. These rules follow the [OPM annual holiday calendar](https://www.opm.gov/policy-data-oversight/pay-leave/federal-holidays/) and apply in the configured schedule time zone. Turning the option off restores normal availability rules; existing bookings are never cancelled automatically.

Holiday dates are calculated locally each year, without another calendar connection, feed or scheduled job. They do not add rows to temporary blackouts. Regional Inauguration Day, state holidays and one-off closures are outside this annual rule and can use manual blackouts. Changes to the nationwide holiday rules require updating the implementation. Older settings default to off, and older clients that omit the new preference preserve its saved value.

In **Availability → Temporary blackouts → Whole days**, choose **From date** and **Through date**, then set **Block** to **All meetings** or **In-person only**. Click **Block dates** and **Save changes**. Both dates are included; use the same date for a single day. For example, September 16–25 blocks ten full days and ends at midnight on September 26. The entire range is one editable/removable blackout. In-person-only blocks leave Google Meet and Zoom available subject to the normal hours, notice, gaps and calendar conflicts. Existing bookings are not cancelled by adding a blackout.

Saving blackouts, hours, branding or other local settings does not contact calendar providers. A provider outage must not prevent the owner from saving those edits or pausing bookings. Opening bookings, changing selected calendars or the iCloud requirement, and changing whether Zoom is offered still verify connections before saving. Use **Settings → Verify connections** to check provider health independently. Slot listing, new bookings and rescheduling continue to fail closed when any required calendar cannot be checked.

The same Block selector is available on dated periods, including a multi-day trip. Existing blackouts without an explicit scope keep blocking all meetings. Recurring blackouts continue to block all meetings. Blackout dates/times use the schedule time zone displayed above the controls, even when the browser is in another time zone. The end of a whole-day range is midnight after the final date, accounting for daylight-saving changes. Existing saved instants do not move when changing the display/schedule time zone.

In **Availability**, switch weekdays on or off, use **+** for another interval and **−** to remove one of several intervals. Turning a day back on before saving restores its intervals. A saved closed day has no hours. Expand the recurring or temporary blackout section to review exceptions.

## Branding, gaps and reminders

Use **Meeting types → Copy link** to share a saved, active type. The control remains visible with the editor collapsed. Unsaved/new or inactive types must be saved and activated first; links for existing types use saved settings. The dashboard's language selects the shared locale, with English used when Spanish is disabled. If clipboard access is denied, a selected read-only URL is provided for manual copying.

The initial HTML includes meeting-specific titles/descriptions, Open Graph/X cards and Schema.org WebPage/Person/Service data. The preview image and 180-pixel Apple touch icon are generated from the existing Scheduler mark by `npm run build`; generated files stay out of git. Main-page identity and meeting metadata come from the existing SQLite presentation read, with no calendar calls. Canonical URLs strip browsing state. Social apps cache previews independently, so previously sent bubbles may keep their old appearance even after settings change. Verify newly shared links and their actual recipient-side appearance separately from source checks; do not send unsolicited test messages or invitations.

**Settings** starts with Booking boundaries and Bookings view. Expand Your booking page, Reminders, Automatic blackouts, Calendar connections or Other to edit less frequent options. Use the info buttons for field help. Set defaults under Booking boundaries and override **Gap** in Meeting types. The shared gap policy governs availability and reservations, while existing bookings retain their gap snapshots.

Upload a PNG or JPEG logo under Your booking page. The maximum is 1,000,000 bytes and 2048 pixels per side; 512 × 512 is recommended. A transparent PNG works well across themes. The dashboard re-encodes the pixels and the Worker [filters file metadata](SECURITY.md#boundaries) before saving the draft. Review the preview, then choose **Save changes** to publish it. Replace a previously uploaded logo deliberately to apply the new filtering. Remove logo returns to the Scheduler icon after saving. Existing HTTPS logos remain usable and visible without re-uploading.

The dashboard decodes a static image, applies its orientation and draws it to a canvas. The preview uses this encoded image. Both the input and encoded file must fit the limits. JPEG encoding can change pixels slightly. The Worker removes container metadata before hashing and storing the draft. If conversion fails, resize or export a simpler image and try again. To remove metadata from an older published image, upload it again and save. Clients may retain previously cached copies for one day.

The existing SQLite Durable Object stores image bytes separately from settings, using content hashes for URLs. Uploads require an authenticated same-origin request, bounded bytes and validated raster headers/dimensions. Only the saved image is served publicly, with a fixed image MIME, nosniff, and a one-day immutable cache policy. The active image and ten recent drafts are retained; an evicted draft must be re-uploaded before saving. This avoids another storage binding and stays below Cloudflare's [2 MB SQLite row limit](https://developers.cloudflare.com/durable-objects/platform/limits/).

Add up to three distinct reminder times, in whole hours from 1–168 before the meeting, or remove all to disable them. The schedule applies to new and rescheduled meetings. Existing queued reminders keep their timing and IDs. New reminder jobs include the offset in their idempotency key, reuse the existing outbox and freeze their message on first dispatch. Expired reminder times are skipped; booking revision/status checks suppress stale reminders after cancellation or rescheduling. Legacy scalar settings read as a one-element list (or an empty list for zero).

Calendar names, including warning emoji, come from the provider's display names. Similar names can belong to distinct calendar IDs; only checked calendars block bookings. Scheduler connection problems appear separately under Needs attention. Do not merge or remove calendars merely because their names resemble one another.

## Booking preferences and language rollout

`defaultGaps.video` and `defaultGaps.inPerson` store default minutes (0–240). A meeting type’s `gap: null` inherits its mode’s current default; a number, including zero, is an explicit override. The shared gap policy governs listing, creation and rescheduling; persisted bookings carry concrete gap snapshots. Reads migrate legacy 15-minute video / 30-minute in-person values to inheritance and preserve other values. Older dashboard submissions that omit the new default/language preferences preserve the current values.

`spanishEnabled` defaults true. Turning it off retains authored Spanish strings and the recorded email language of existing bookings. New bookings use English. Site shells and the sitemap read public presentation preferences (language and branding) from SQLite alongside static asset loading; they never query calendar providers. A streaming [Cloudflare HTMLRewriter](https://developers.cloudflare.com/workers/runtime-apis/html-rewriter/) hides the language link and removes Spanish alternates while disabled. Spanish routes redirect temporarily to English with query state intact and no replacement fragment, preserving private booking links. Shells/sitemap are not browser-cached so changes take effect without a deploy; content-hashed assets keep immutable caching, and availability caching is unchanged.

Turning Spanish back on restores the links and bilingual editors. Runtime preferences do not alter generated bilingual source artifacts or require a rebuild.

## Location details and consistent branding

**Settings → Your booking page → Display name** supplies the host name for new calendar invitations as well as the booking page and emails. New invitation titles use `Meeting type · Host name & Guest name`; the description identifies both participants in English or Spanish. The host attendee uses the connected Google account address shown under Calendar connections, with an accepted response; the guest's response is left for the guest. If both addresses match (ignoring case), only one attendee is sent. This uses the existing account connection and display setting, so forks need no additional identity configuration. A legacy whitespace-only display name falls back to the connected address in the invitation.

Google assigns the organizer to the calendar where the event is created and adds the event directly to that calendar ([Google invitation model](https://developers.google.com/workspace/calendar/api/concepts/inviting-attendees-to-events)). Scheduler continues to write to the connected account's primary calendar and lets Google serialize and deliver invitations. It does not override organizer fields or invite the admin-login address as another participant. Actual display names and participant presentation still depend on the recipient's calendar client.

Saving a Display name changes subsequent invitation creation; it does not resend existing invitations. Recovery reuses an already-created event, and rescheduling patches its time without replacing titles, attendee lists or RSVPs. Existing descriptions are preserved, with missing Zoom joining details appended as described above. Existing bookings are not bulk-backfilled. For a report about one particular booking, check its dashboard status and matching event in the connected Google calendar; source tests alone cannot confirm that booking or its recipient's invitation.

A location keeps one full postal address and optional localized `instructions` separately. The editor shows a single full-width address field, shared across languages. For compatibility, stored `address` still uses the `{en, es}` shape: reads prefer nonempty English, then Spanish; editing the shared field updates both values. Reading legacy data does not overwrite it. Public configuration and new invitations use the same canonical address for either language. The calendar provider’s [Location field is plain text](https://developers.google.com/workspace/calendar/api/v3/reference/events), so the scheduler formats a single venue/address line there. The description has separate Guest note and Arrival instructions sections, with HTML escaping. This follows the distinction between [iCalendar LOCATION and DESCRIPTION](https://www.rfc-editor.org/rfc/rfc5545.html); Google owns the invitation’s iCalendar serialization. Existing guest `topic` data is preserved. Resend adds instructions as a separate section for confirmations, reschedules and reminders. Anonymous `/api/config` omits instructions; only the owner and token-authorized booking responses receive them. New bookings snapshot instructions; changing a location does not rewrite existing invitations.

`brand.name` is editable without rebuilding. New/legacy installations inherit `BRAND_NAME`; later changes belong to Settings. The existing presentation read and HTMLRewriter now render the saved name/logo into the initial header and site-name metadata on all shells, including Privacy. The shared browser/server logo renderer escapes content, enforces HTTPS and reserves image dimensions. The browser retains an already matching image instead of replacing it after configuration loads. Removing the logo restores the shared Scheduler icon template, using the same mark as the favicon. A saved empty `brand.name` hides the brand line and promotes Scheduler; site-name metadata also uses Scheduler. The field stays editable in Settings. Omitting the property from an older dashboard preserves the saved value, including empty strings.

Temporary blackout labels, date inputs and date-range conversion use `settings.timezone`; changing Schedule time zone updates the label and displayed values. Tests also exercise an owner browser in a different time zone. The booking-list header has its own bottom margin above the first row divider.


## Pausing new bookings

Use **Settings → Your booking page → Active**, then **Save changes**. The [native checkbox switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/examples/switch-checkbox/) supports Space, visible focus and forced-color modes. Its label remains Active in both states; its position and accessible checked state indicate the value.

A paused booking URL returns HTTP 200 and shows “Not accepting bookings right now” (with Spanish equivalent); it does not become a 404. Anonymous availability and new booking requests return `booking_paused` with HTTP 503, including submissions from a page left open before pausing. The page distinguishes an owner pause from temporary provider unavailability. Existing meetings and queued reminders remain unchanged. Token-authorized management links still allow cancellation and rescheduling under the existing deadline, meeting/location activation, blackout and provider-conflict rules. Reactivation runs the normal connection checks. Browser fixture tests cover pause/unpause; never toggle a live owner's settings just to test this behavior.


## Cancelled booking visibility and responsive administration

**Bookings** shows upcoming and in-progress meetings first. Expand a meeting to see its details and available actions. **Past meetings** starts collapsed. Once a meeting ends the owner can read it but cannot cancel or move it. Ended meetings with outstanding provider issues retain their diagnostics.

**Settings → Bookings view → Past meetings** defaults to **Last 7 days** for new and existing installations. Choose **Last 30 days** and **Save changes** to see a longer history. The window counts elapsed 24-hour days from the scheduled end. The exact cutoff is excluded.

**Hide cancelled after** in the same section has a separate timer. It defaults to one day after successful cancellation. Set 0 to hide immediately or choose up to 365 days. SQLite applies the filters before the 200-row limit and gives upcoming meetings priority. Changing either setting retains records, private links and email jobs.

`cancelledAt` is recorded after required calendar-provider cancellation succeeds, separately from `updated`; later email retries do not reset the timer. Legacy cancellations use `updated`, then `created` when needed. Reading older settings supplies the one-day default; a save from an older dashboard that omits the field preserves its current value. Saving either preference or returning to the Bookings tab refreshes the list. **Refresh** or a page reload also applies the current clock.

Booking-page, meeting-type and location Active controls share the same native checkbox switch renderer. Card switches sit outside native disclosure summaries so toggling activation never also expands or collapses a card. Both remain keyboard-operable. The responsive review covers 320, 390, 768, 1024 and 1280 pixels across all four admin tabs in English/Spanish, including normal save states, unsaved 44-pixel actions, vertical gaps, connection-divider clearance, independent switches and automated accessibility scans. Generated screenshots and measurements remain in ignored `work/frontend/`; release findings are recorded in STATUS.


## Intermittent availability failures

The iCloud reader retries a transient discovery or conflict-read failure once after 500 ms. Conflict checks send authenticated REPORT requests directly to the saved, validated calendar URLs; they do not rediscover the account or list unrelated calendars. Discovery is only needed to connect or list calendars in the owner dashboard. Recovery clears discovery metadata and rereads every selected iCloud calendar, discarding partial results. This applies to availability, confirmation, rescheduling, verification and queued operations. Recovery is skipped when the first attempt takes at least ten seconds, credentials/access are rejected, the provider throttles requests or asks for a longer Retry-After, or safety/size checks fail. Existing per-request deadlines and body limits remain in force; the ten-second threshold controls whether another attempt starts, not the total duration of discovery.

The shared booking/rescheduling picker retries a temporary Google unavailable response, generic service failure, network failure or HTTP 502/504 once after 500 ms. iCloud failures have already passed through server recovery and do not trigger another browser retry. The picker preserves the current page's starting date, location and time zone, clears old slots, and never treats a failed check as available time. Changing the page or time zone, choosing another venue, or leaving the picker cancels the old browser retry. Reconnection/configuration errors require attention rather than automatic retries. Persistent failures retain the manual Try again action.

Worker observability records known availability failures as `{ "event": "availability_failed", "code": "icloud_unavailable" }` (with the actual bounded application code), and uses `booking_failed` / `reschedule_failed` for rejected submissions. The iCloud reader records `icloud_read_retry`, `icloud_read_recovered` and `icloud_read_failed`, with a bounded operation (`discovery` or `busy`), failure code, fixed reason label and numeric upstream status where applicable. It does not log the request query, guest details, credentials, provider response bodies or calendar contents. Unknown exceptions retain the existing `request_failed` / `internal_error` classification. Use Settings → Verify connections to investigate persistent calendar errors. `icloud_reconnect_required` means Apple rejected credentials or calendar access; update the saved app-specific password or restore access, then verify. `icloud_rate_limited` requires waiting; temporary `icloud_unavailable` / `icloud_incomplete` failures do not by themselves require new credentials.


## Local cleanup and releases

After verifying the deployment, record the results before deleting local evidence. CI retains uploaded evidence for 14 days.

1. Inspect `npm run clean -- --dry-run`. Run `npm run clean` to remove the [fixed list of outputs](../scripts/clean.mjs), including generated manifests, bundles, site files, caches, temporary packaging, browser reports and local Jev evidence.
2. Preserve `node_modules`, Ruby dependencies, local credentials, fixtures, the pinned submodules and `.wrangler/state`. `npm run dev` rebuilds the site. Avoid `git clean -fdx` because it can erase secrets and development state.
3. Review additional scratch files separately. Keep private recovery material out of Git and public archives. Remove disposable clones only after checking the published archive and checksum.
4. Before pruning a branch, verify that its exact tip is in `main` and it has no open PR or active worktree. Retain release tags and the compatible rollback build.

Update the package and lockfile versions, README, fork guide and changelog. Run `npm run audit:dependencies` and complete `npm run check`. If the local deployment login lacks Workers AI access, run `npm run check:offline` locally and use the [trusted workflow](QUALITY.md#credentials-spending-and-ci) for the full check. Wait for successful trusted CI on the release commit before deploying it to the existing Worker. Verify the deployed version, public routes, asset hashes and read-only availability, then tag that commit. Record the CI run, source SHA, Worker version and verification limits in [STATUS](STATUS.md) and the dated release evidence.

Attach a complete checkout to the GitHub release. Start from a clean shallow recursive clone of the public tag, include the two pinned submodules and their portable Git metadata, and exclude local configuration files with credentials, build output and operator state. Extract the archive in a separate directory and check the tag, submodule pins and installation. Publish its SHA-256 alongside the download. GitHub’s automatic source archives omit the submodule contents.
