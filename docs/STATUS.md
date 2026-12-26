# Scheduler release status

Updated December 26, 2026. This is the current release summary. The [pre-1.0 history](history/pre-1.0.md) preserves the dated implementation, CI, deployment and provider checks without presenting older snapshots as current settings.

## Scope and license

Version 1.0.0 is the first stable release for one owner, under the [MIT license](../LICENSE). The [README](../README.md#installation-and-setup) and [fork guide](FORKING.md) describe installation, account provisioning and upgrades. The [changelog](../CHANGELOG.md) lists the release features. The 1.0.1 engineering audit and fixes are complete; release verification is recorded below. The [roadmap](ROADMAP.md) owns Phase 2 profiles, pay-what-you-can bookings, direct Proton integration and two-way Google Calendar sync.

The owner page is [scheduler.dustwave.xyz/alonso](https://scheduler.dustwave.xyz/alonso). Google owns new events and attendee invitations; selected Google and direct iCloud calendars block time. Availability respects Busy/Free settings, per-location hours, defaults and overrides, blackouts and booking boundaries. English is always available and Spanish can be enabled in Settings.

## Release verification

### December 26 — compatible reader and encrypted writes

- **1.0.12** · [PR 55](https://github.com/aindaco1/scheduler/pull/55) passed [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51926837542), [trusted branch CI](https://github.com/aindaco1/scheduler/actions/runs/51926811557) and [trusted main CI](https://github.com/aindaco1/scheduler/actions/runs/51927166727). The dedicated CI credential authenticated Jev for all 100 questions with zero blocking findings on both live runs.
- **Deployment** · Commit `e2e1a950e1351faedc08ef0c961ebfb8f0d48b85` reached 100% of traffic at 09:23 UTC as Worker `264a7868-f4c7-4970-8566-029f7d7dbff2` with legacy writes. Preserve this reader for rollback. [Release evidence](release-evidence/release-1.0.12-2026-12-26.md) includes the isolated restore and quarantine.
- **1.0.13 local** · `npm run check:offline` passed with all 301 Worker tests. The local Wrangler login still lacks Workers AI permission. Trusted CI used the dedicated Workers AI credential.
- **1.0.13 CI** · [PR 56](https://github.com/aindaco1/scheduler/pull/56) passed [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51928030651), [trusted branch CI](https://github.com/aindaco1/scheduler/actions/runs/51927999749) and [trusted main CI](https://github.com/aindaco1/scheduler/actions/runs/51928305989). Both live Jev checks evaluated 100 questions with zero blocking findings.
- **1.0.13 deployment** · Commit `14dad15f5e5ce91ee7f9b8f26b5b94af03023e0f` reached 100% of traffic at 09:32 UTC as Worker `537c7a0d-42c8-4aa1-ab8f-83587302d66e`. Record-bound writes are enabled. The existing key and namespace were retained. All 17 route checks passed and all 16 asset hashes matched. See the [writer verification record](release-evidence/release-1.0.13-2026-12-26.md).
- **Providers and recipients** · Read-only availability returned HTTP 200 twice on each version. No calendar writes, real invitations, sign-in emails or inbox tests were performed.

### December 26 — local implementation before CI

[Implementation evidence](release-evidence/punctual-implementation-2026-12-26.md) covers the daily cap, repeated times, sign-in safeguards, owner moves, setup diagnostics and privacy changes. The [upgrade procedure](OPERATIONS.md#encrypted-record-upgrades) keeps legacy writes as the first release default.

- **Local** · The deterministic portion of `npm run check` passed. All 301 Worker tests passed with versioned writes and again with the legacy default. Both dependency audits passed.
- **Local Jev** · The deployment-only Wrangler login received HTTP 401. The local command exited 2. The subsequent hosted runs above authenticated with Scheduler’s dedicated Workers AI credential and evaluated the identical corpus.
- **Deployment** · The local implementation stage involved no deployment, data migration, image replacement or production variable change.
- **Providers and recipients** · Calendar and mail operations used synthetic fixtures. No live invitations or recipient checks. Integration acceptance remains open.

### December 26 — local scheduling review

[Isolated experiments](release-evidence/punctual-review-2026-12-26.md) reproduced a daily-limit mismatch on a 25-hour day and ambiguous repeated-hour buttons in both languages. Locally, the original 268 Worker tests passed. Two of eight extra cases failed on that source. A temporary prototype passed all 276 and type checks. No runtime change was applied, no CI or deployment ran for this review, and no live provider or recipient was contacted. The [implementation checks](release-evidence/punctual-implementation-2026-12-26.md) cover the subsequent local changes.

### December 23 — shared dark mode button

Local `npm run check:offline` passed with Platform 0.84.0, including Spanish mobile keyboard switching, accessibility scans, booking fixtures and a Worker dry run. The local live Jev request did not complete. CI and deployment results belong to the linked GitHub runs. This change involves no live calendar writes or recipient tests.

### December 17 — unreleased Platform upgrade

Local `npm run check:offline` passed with Platform 0.72.0. This includes the browser suites, provider timeout regression and Worker dry run. The evaluation protocol digest now reflects Test Core’s inclusive decimal threshold. No live evaluation, delivery or deployment was performed.

### December 12 — unreleased CI and tooling updates

- **Local.** The combined changes from PRs #42–44 passed both dependency audits and every deterministic stage of `npm run check`, including 268 Worker tests. Local Jev returned no answers and the command exited 2.
- **CI.** All three [individual PR checks](release-evidence/ci-maintenance-2026-12-12.md) passed the offline suite. The [combined workflow run](https://github.com/aindaco1/scheduler/actions/runs/49027828526) records the separate live Jev result for `5e1c75a`.
- **Deployment.** Wrangler packaged the Worker in a dry run. This maintenance did not deploy a release.
- **Provider and recipient.** Calendar and email checks used fixtures. No live bookings, invitations or email delivery tests took place.

### Version 1.0.10 — December 5

[Scheduler 1.0.10](https://github.com/aindaco1/scheduler/releases/tag/v1.0.10) covers dependency PRs #30 through #40 and patches the WebSocket and Addressable advisories. The release download includes both pinned Dust Wave submodules.

- **Local.** All deterministic checks and both dependency audits passed. The local live Jev attempt ended without an evaluation.
- **CI.** Trusted main passed the full check on release source `9766212ba07cdf62e7188126fb61b08aa3ee5749`, including all 40 Jev controls and zero blocking findings. [Release CI](https://github.com/aindaco1/scheduler/actions/runs/47612827789)
- **Deployment.** Worker `b15ec20c-ed51-48c5-8b00-4f02502341d5` received 100% of traffic. All 24 live route checks, 15 asset hashes and five read-only availability queries passed.
- **Provider and recipient.** Live calendar reads succeeded for both video types and all three in-person locations. Calendar writes, invitations, notification delivery and recipient receipt were not retested.

See the [deployment and package record](release-evidence/release-1.0.10-2026-12-05.md) for the archive checksum, CI runs, previous Worker and verification scope.

### Version 1.0.9 — October 28: dependency updates and header accessibility

[1.0.9](https://github.com/aindaco1/scheduler/releases/tag/v1.0.9) was deployed at
[scheduler.dustwave.xyz/alonso](https://scheduler.dustwave.xyz/alonso). It includes
all ten merged dependency PRs and the header accessible-name repair. Existing
settings, credentials and the Durable Object namespace are unchanged.

- Local: all deterministic checks passed, including 268 Worker tests, bilingual
  browser/accessibility checks and deployment packaging. Both dependency audits
  are clean. Local live Jev remains unverified without its credential.
- CI: release source `4a8dc4bfe2876568ad60ebe6585be47479436439` passed
  [complete trusted-main checks](https://github.com/aindaco1/scheduler/actions/runs/40738758968),
  including live Jev: all 40 controls correct and zero blocking findings.
- Deployment: Worker `b0851aa4-fd41-4fd3-aa29-8d419502ebdb` serves 100% of
  traffic from 17:48:52 UTC. All 24 route/private-boundary checks, 15 asset
  hashes and ten read-only availability requests passed. The calendar checks
  cover the upcoming daylight-saving transition and all active meeting types
  and venues.
- Live browser: both languages passed at 320/1280 CSS pixels with system
  light/dark appearance, accessible header naming, keyboard focus and no
  overflow. Each brief-chat picker showed 92 times across seven available dates.
  No browser warning/error or production warning/error was observed through
  the 17:49:51 UTC telemetry cutoff.
- Provider/recipient: live calendar reads only. No test booking, invitation,
  login email or notification was sent. Actual admin-notification delivery and
  recipient receipt remain unverified.
- Cleanup: removed generated builds/caches/reports; archived superseded document
  copies and temporary release evidence outside the checkout; deleted two merged
  local branches, pruned eleven stale remote-tracking refs and one obsolete
  worktree record. Only `main` and one worktree remain. Dependencies, local
  preview tooling and all 22 local database files are retained unchanged.

See [1.0.9 deployment and cleanup evidence](release-evidence/release-1.0.9-2026-10-28.md).

### October 28 pre-release CI and dependency maintenance

The merged dependency update fixes the October 26 Undici/Zod audit failures
and the header accessible-name mismatch exposed by Axe 4.14 in PR #24. It includes
PRs #18, #19, #21, #22 and #24, retaining the pinned shared packages and supported
Vitest/workerd combination.

- Local: installation and dependency audits passed (zero npm findings; all 34
  locked Ruby packages clear). `CI=true npm run check` passed all deterministic
  stages, including 267 Worker tests and browser/accessibility flows, then exited
  2 because no local Jev token was supplied. This is not a local live Jev pass.
- CI: [ordinary combined-candidate checks](https://github.com/aindaco1/scheduler/actions/runs/40734463839)
  and [complete owner-dispatched checks](https://github.com/aindaco1/scheduler/actions/runs/40734493131)
  passed on `25e2dd5`: all 40 Jev controls correct, 33 rendered passes, one
  previously approved English pending-copy review and zero blocking findings.
  No thresholds, controls, copy or review approvals were changed.
- Source: PRs #18, #19, #21, #22 and #24 are merged. Merge `b358b6c` has exactly
  the tested candidate's tree. Historical failed runs remain historical evidence.
- Deployment: pre-merge checks made no deployment. These changes subsequently
  shipped in 1.0.9, verified above.
- Provider/recipient: synthetic tests only; no invitations, bookings or emails.
  Actual admin-notification delivery and recipient receipt remain unverified.

See [October 28 maintenance evidence](release-evidence/ci-maintenance-2026-10-28.md).

Dependabot opened a fresh batch after the original merges: PRs #25–29 update
Sass/Wrangler, tsdav, Zod and the Ruby/artifact actions. The combined follow-up
passed [ordinary checks](https://github.com/aindaco1/scheduler/actions/runs/40736036029)
and [complete live checks](https://github.com/aindaco1/scheduler/actions/runs/40736060206)
on `2fca506`: 268 Worker tests, all deterministic stages, all 40 Jev controls
correct and zero blocking findings. Its local deterministic checks, audits and
24 focused iCloud tests pass; local live Jev remains unverified without a token.
All five follow-up PRs merged through `8aeb5ef`, whose tree exactly matches the
tested candidate. Both batches subsequently shipped in 1.0.9 above.

### Version 1.0.8 — October 13: dependency and CI maintenance

[1.0.8](https://github.com/aindaco1/scheduler/releases/tag/v1.0.8) was deployed
on October 13 and superseded by 1.0.9 on October 28.
The release preserves booking settings, provider credentials and stored state;
no migration or reconnection is needed.

- Local: dependency audits and every deterministic stage of `npm run check`
  passed. The 61 provider regressions and all 11 Jev gate tests passed. An offline
  replay verified the approved exact finding and five rejection boundaries.
  Live Jev is not established locally because the CI token was omitted.
- CI: PR #16 passed ordinary and owner-dispatched full live checks. After the
  owner's exact-copy review, PR #17 passed [fresh ordinary checks](https://github.com/aindaco1/scheduler/actions/runs/38495332172)
  and [complete live checks](https://github.com/aindaco1/scheduler/actions/runs/38495339509):
  266 Worker tests, all 40 semantic controls and zero blocking findings. The
  Spanish email passed outright in that run; the committed approval only applies
  when this exact finding is uncertain. Thresholds and controls are unchanged.
- Source: both PRs merged after validation, producing `06cdd7a881b71cd9b60e596b5c6b2b1921c4eae2`.
  Its tree exactly matches the tested combined candidate. The workflow supports
  explicit repository-owner live checks on reviewed branches; ordinary PRs remain
  offline. Release source `a36c6c0dd744c7e4d136f89574d166bbcf4073fe` adds
  the 1.0.8 version and passed [complete trusted-main checks](https://github.com/aindaco1/scheduler/actions/runs/38496723597),
  including 266 Worker tests, all 40 Jev controls and zero blocking findings.
- Investigation: the October 5 Spanish rescheduling-email finding showed
  different judge scores for identical inputs, with no demonstrated copy defect.
- Deployment: Worker `89dafd4b-40c8-4113-824f-0ec6d7a25462` serves 100%
  traffic from October 14 at 01:41:25 UTC (October 13 Mountain time). All 24
  route/private-boundary checks, 15 asset hashes and ten read-only availability
  checks passed. Public settings, ten secret binding names and the Durable
  Object namespace are unchanged.
- Live browser: English and Spanish showed 82 available times across seven
  dates. The Spanish picker fits 320 CSS pixels without horizontal overflow.
  No browser warning/error or production warning/error was observed during
  verification, which ended at 01:46:21 UTC.
- Provider/recipient: live calendar availability passed. No test booking,
  provider write, invitation or email was sent. Admin-notification delivery and
  recipient inbox acceptance remain unverified.

See [1.0.8 deployment evidence](release-evidence/release-1.0.8-2026-10-13.md),
[maintenance evidence](release-evidence/ci-maintenance-2026-10-13.md) and
[Jev investigation](research/jev-rescheduled-email-2026-10-13.md).

### Version 1.0.7 — October 5: admin booking notifications

New confirmed bookings queue an admin email alongside the guest confirmation.
The admin receives guest/contact details, the meeting time in the owner's time
zone, destination, optional guest note and a dashboard link. Replies address
the guest. Independent delivery IDs and retries preserve failures for either
recipient; existing confirmed bookings are not backfilled.

- Local: `npm run check` passed every deterministic stage, including 264 Worker
  tests in 19 files, type/build checks, browser/accessibility flows, English and
  Spanish admin emails at 320/768 pixels, and dry deployment. Local live Jev
  remains incomplete because the Wrangler login lacks Workers AI permission.
- CI: source `031d110ed4f3a2e8ab43faaa2d66d34015012bac` passed
  [trusted-main checks, attempt 2](https://github.com/aindaco1/scheduler/actions/runs/37365991450/attempts/2),
  including dependency audits and live Jev with zero blocking findings. The
  first attempt could not acquire a GitHub-hosted runner and ran no tests.
- Deployment: Worker `9c23862c-090c-4f3d-9bbe-be61bf3b7b6b` serves 100%
  traffic from 21:59:33 UTC. Eleven route/private-boundary checks, nine asset
  hashes and ten availability reads passed. Public settings, credential binding
  names and the Durable Object namespace are preserved. No warning/error was
  observed during the deployment verification window.
- Provider/recipient: live calendar availability passed; new admin email
  delivery and inbox receipt are unverified.
  No live test booking, invitation or notification was sent.
- Cleanup: generated build/cache/test output was removed; old diagnostics and
  three stale documentation copies were moved to a private recoverable archive.
  Dependencies, secrets, local database state and the local preview helper are
  retained. Only `main` remains locally/remotely; no stale branches existed.

See [notification evidence](release-evidence/admin-booking-notifications-2026-10-05.md).

### Version 1.0.6 — October 5: direct iCloud conflict reads

The owner reported continued booking failures after 1.0.5. Logs now confirm
`icloud_unavailable` / upstream HTTP 503 on the booking path. A private,
read-only reproduction found iCloud account-wide calendar discovery returning
503 with `Retry-After: 3600`, while a direct authenticated REPORT against the
saved calendar succeeded for the exact confirmation window. Conflict checks
now use the saved calendar URLs directly; every selected calendar must still
return a complete fresh result.

- Local: `npm run check` passed every deterministic stage, including 251 Worker
  tests in 19 files, build/type checks, browser/accessibility flows and dry
  deployment. Live Jev remains incomplete under the local Wrangler login;
  CI separately completed that required gate.
- CI: source `8c460fd9bfd88826d65a99b2acd7ee0c9b174251` passed
  [trusted-main checks](https://github.com/aindaco1/scheduler/actions/runs/37361236381),
  including dependency audits and live Jev, with zero blocking findings.
- Deployment: Worker `a853514c-9a80-4eeb-a1bf-1ad3d888977b` serves 100%
  traffic from 19:12:44 UTC. Settings fingerprint, credential binding names and
  Durable Object namespace are preserved. Eleven route/security checks, nine
  asset hashes and ten availability reads passed.
- Provider: three fresh production coordinator reads passed for the exact
  reported confirmation window at 19:13 UTC. All three also passed the booking
  policy check for October 6 at 13:30 Mountain, with unchanged settings revisions;
  provider checks took 742, 386 and 409 ms. No post-deployment warning/error was
  observed during verification.
- Recipient: no live booking/invitation was created, and inbox receipt remains
  unverified. These are live conflict/policy checks, not a completed submission.

Subsequent owner-reported booking verification on October 5: a real submission
after deployment reached `confirmed`, its matching event exists on the owner's
primary Google calendar, and Resend reports the guest confirmation `delivered`.
This confirms the real creation/delivery path at the provider level. Guest inbox
placement and the owner's calendar-client sync were not inspected. The current
email flow sends branded confirmations to the guest only; it does not send a
separate owner notification. No booking or email was created during this
read-only investigation.

See [follow-up evidence](release-evidence/icloud-direct-reads-2026-10-05.md).

### Version 1.0.5 — October 5: iCloud read recovery

The October 5 investigation reproduced `icloud_incomplete` during public
availability and found earlier `icloud_unavailable` failures. Three booking
submissions returned 503 at 11:38/11:45 Mountain; the previous release did not
record their application codes, so attribution to those exact submissions is
unconfirmed. Subsequent reads succeeded without credential replacement.

- Local: all deterministic checks passed, including 243 Worker tests in 19 files,
  build/type/package/quality checks, browser/accessibility flows, 327 paired
  messages, fork setup and dry deployment. Local live Jev remained incomplete
  because this Mac's Wrangler OAuth login lacks `ai:write`.
- CI: deployed source `4c03ec97cea8a0e9b58b98e19797b3a8bc4eea2b` passed
  [trusted-main CI](https://github.com/aindaco1/scheduler/actions/runs/37355255054)
  on Node 24 / Ruby 3.3, including the full check with live Jev and dependency
  audits. No evaluator policy or approval changed.
- Deployment: Worker `c463e769-62c6-4523-b5be-8d7dd4f52b07` at 100% traffic
  from 18:24:40 UTC. Eleven route/security checks and nine asset hashes passed.
  Public settings, credential binding names and the Durable Object namespace
  are preserved; no migration or password replacement was needed.
- Provider: all ten final availability reads passed across two date windows and
  every active type/location. An additional fresh studio read at 18:26 UTC
  triggered `icloud_read_retry` with `multistatus_error`, then
  `icloud_read_recovered` and HTTP 200 with 28 slots. Automatic recovery is
  observed in production, not only fixtures. The browser displayed 66 studio
  times over seven available dates.
- Recipient: no live booking/invitation was sent. Confirmation/delivery was not
  reverified. Apple can still fail both attempts; such failures continue to
  block booking safely. The earlier failed deployed probes remain recorded in
  the [incident evidence](release-evidence/icloud-recovery-2026-10-05.md).

### Version 1.0.4 — October 2

[1.0.4 is released](https://github.com/aindaco1/scheduler/releases/tag/v1.0.4)
and deployed. Both pending maintenance PRs are merged; the release documents
per-owner Zoom setup, matching branding and credential replacement, and pins
Miniflare to patched Undici 7.30.0. Booking/provider logic, Vitest/workerd pins
and shared packages are unchanged.

- Local: clean install, audits, all deterministic checks (223 Worker tests,
  browser/accessibility, fork setup and deployment packaging) and isolated
  local-server smoke passed. Local Jev stopped incomplete because the current
  Wrangler login lacks Workers AI permission; this is not a local full-gate pass.
- CI: [PR checks](https://github.com/aindaco1/scheduler/actions/runs/37074854980)
  and [trusted-main CI](https://github.com/aindaco1/scheduler/actions/runs/37075046779)
  passed on Node 24 / Ruby 3.3. Trusted main ran the full `npm run check`,
  including live Jev: all 40 controls correct, 33 rendered passes, the existing
  exact-copy approved review and zero blocking findings. npm/Ruby audits passed.
- Deployed source: `68de35f320468b56715a4a85d9f51e7f72a45d55`; Worker
  `e9b50b30-ff94-4ca7-8529-fb3a33f9e98c` at 100% traffic. Health/eight shells,
  eleven asset hashes, two private API boundaries and five live availability
  reads passed. The browser Zoom picker loaded seven dates / 126 times.
  Public configuration, namespace, compatibility settings and credential bindings
  are preserved. No migration or reconnection is needed. Credential-compatible
  rollback: `47c125f9-aa61-4e58-b826-4840f09d65cd`.
- Provider/recipient: this release used read-only availability, without another
  booking or invitation. Actual guest-first entry and provider cancellation were
  verified earlier today as recorded below; remaining client/recipient limits
  are unchanged.
- Cleanup: generated output and merged branches removed; only `main` remains
  with one worktree and no open PRs. Three duplicate/superseded documents and
  local/hosted evidence are archived privately. Dependencies, fixtures, pinned
  submodules, local database state and preview helpers remain; all 25 protected
  local files retain their hashes.

See [1.0.4 evidence](release-evidence/maintenance-1.0.4-2026-10-02.md).

### Zoom guest-first live acceptance — October 2

**Passed:** a new Brief chat booked through the public Scheduler page admitted a
signed-out guest before the host, immediately after booking and before its
scheduled date. Zoom showed **Participants (1)** with only the synthetic test
guest and a **Claim Host** control. Its saved settings had a passcode, waiting
room off, no required authentication, and participants allowed to join anytime.

- Local / CI / deployment: no functional change, new check run or deployment for
  this acceptance. The earlier OAuth recovery checks below remain separate.
- Provider: Zoom's meeting ID/passcode matched the generated Scheduler link.
  Both Zoom and Google retained the expected local start time; the Google event
  contained the Zoom link in both Location and Description.
- Client: actual entry passed in the signed-out Zoom Web App after its normal
  Join click. No host joined. Camera and microphone access were declined; media,
  another participant and native guest-app entry were not tested.
- Cleanup: the guest left, Scheduler confirmed cancellation, Google returned
  cancelled, and Zoom's browser link returned **This meeting link is invalid
  (3,001)**. The temporary reservation is no longer active.
- Recipient: the owner supplied their own address for normal test notifications.
  Inbox receipt/rendering was not inspected. No unrelated person was invited.

The earlier 12:30 incident remains unverified; the successful test applies to a
new booking after reconnection. See [live test evidence](release-evidence/zoom-guest-first-2026-10-02.md).

### Zoom pre-join preview investigation — October 2

The reconnect failure is repaired. A replacement user-managed **Scheduler** app
in the owner's intended Volver account now has the current Scheduler clock icon
in both light and dark modes. It uses development credentials and Local Test;
it is not publicly distributed. Other single-owner installations use their own
Zoom apps and credentials as described in the [fork guide](FORKING.md#zoom-for-your-own-scheduler).

- Local: `npm run build`, `npm run test:setup` and 85 existing authorization,
  provider and Zoom calendar-link tests passed. The fork fixture uses an
  independent domain, owner, route, brand and timezone. Its initial run lacked
  generated build metadata; building first resolved that prerequisite. No
  functional code changed, so the complete `npm run check` was not rerun.
- CI: no new run.
- Deployed: bookings were paused, then version
  `47c125f9-aa61-4e58-b826-4840f09d65cd` replaced
  `e7a53911-e9eb-4b78-98a1-6cc1ebbf7830` at 100% traffic. Only the two Zoom
  credential bindings changed; the script hash and Durable Object namespace
  matched. No source build was deployed.
- OAuth/provider: reconnect reached Zoom consent instead of its generic error.
  The owner completed authorization directly. Scheduler returned with
  `connected=zoom`; Verify connections completed successfully. Active was then
  restored and saved, with **Ready to book** displayed. This verifies the new
  grant, not the identity or fate of the original app. A second owner's real
  Zoom account has not been tested.
- Branding: the app's name and icon were read back in its Zoom detail page.
  The icon is rasterized from the repository's current SVG mark; the builder's
  apply-to-dark-mode option was checked when saving.
- Original meeting: Zoom's preview preference was enabled, but that explains
  only the preview screen. The preview-only diagnosis is withdrawn. Google
  read-back found a passcode-bearing Zoom link in the event description and an
  empty Location. The original meeting's host identity, effective admission
  settings and successful host/guest entry remain unverified. The preview
  preference was left unchanged.
- Recipient: the recovery steps made no invitation, email, new booking, calendar
  or meeting write. The subsequent authorized live test is recorded above.

See [recovery evidence](release-evidence/zoom-oauth-recovery-2026-10-02.md) and
[the joining investigation](research/zoom-start-investigation-2026-10-02.md).

### Version 1.0.3 — September 28 UTC

The three dependency PRs ([#8](https://github.com/aindaco1/scheduler/pull/8),
[#9](https://github.com/aindaco1/scheduler/pull/9),
[#10](https://github.com/aindaco1/scheduler/pull/10)) are merged. This release
also records the September 25 Zoom joining-policy and timestamp corrections in
Git; their adapter hash matches the already deployed version, so the dependency
rollout preserves those production fixes.

- Local: `npm ci`, `npm run check` and `npm run audit:dependencies` passed.
  The complete check covered 223 Worker tests, 11 Jev gate regressions,
  325 paired messages, eight localized shells, browser/accessibility flows,
  40 admin and 84 public responsive cases, and Wrangler dry deployment.
  Live Jev completed 74 requests / 100 questions: all 40 controls correct,
  33 rendered passes and the existing exact-copy approved review, with zero
  blocking findings. No policy, rubric or approval was changed.
- Local development: the updated Wrangler/Miniflare starts with the retained
  workerd pin and disposable storage. Health and both booking shells returned
  200; unauthenticated settings returned 401. The temporary server used no
  provider credentials. Node 26.8.2 / installed Ruby 3.0.0 were used locally;
  supported Node 24 / Ruby 3.3 are covered separately by hosted CI.
- Audit: zero npm advisories and no findings across 34 Ruby packages.
- CI: [release PR checks passed](https://github.com/aindaco1/scheduler/actions/runs/36379284226).
  [Trusted main checks passed](https://github.com/aindaco1/scheduler/actions/runs/36379492704)
  for source `1dafb4d165650a55d995fa032dcee4edf67517b0` on Node 24 / Ruby 3.3,
  including live Jev with all controls correct, 33 rendered passes, the existing
  approved review and zero blocking findings.
- Deployment: Worker `e7a53911-e9eb-4b78-98a1-6cc1ebbf7830` was deployed at
  04:55 UTC and confirmed at 100% traffic. Health and all eight localized shells
  returned 200; two anonymous owner APIs returned 401 with no-store headers.
  Nine compiled assets and both social images match the tested build. Public
  settings match their pre-deployment fingerprint and remain enabled/ready.
  Five bounded availability reads returned 64 and 41 Zoom slots and 29, 20 and
  5 in-person slots. An initial availability probe returned 503; its error code
  was not retained, and its cause is unconfirmed. The complete repeat succeeded,
  as did a later read after the cache window and the live browser pickers.
  English Zoom showed seven dates / 139 times; English and Spanish in-person
  showed seven dates / 87 times with the location and timezone retained.
  Rollback target: `3c9b0134-bfd0-4da3-a958-9ef72bf0896c`.
- Provider/recipient: no new booking, provider write, invitation or email was
  used. Actual Zoom creation/rescheduling read-back and recipient rendering
  remain separate outstanding acceptance items in the roadmap.
- Cleanup: eight iCloud duplicate/superseded files were moved to a private,
  recoverable archive. No additional duplicate names remain, including in the
  read-only scan of shared directories. Synthetic local/CI evidence was archived;
  fixed generated output and merged branches were removed. Only `main` remains
  locally and on origin. Dependencies, source fixtures, submodules, local secrets,
  Worker database state and preview helpers are retained; all 25 protected
  local files have unchanged hashes. No open PRs or extra worktrees remain.

See the [release evidence](release-evidence/maintenance-1.0.3-2026-09-28.md).

### Literal paragraph tags in an existing invite — September 25 UTC

Apple Calendar displayed `<p>` and `</p>` literally in an owner-reported Zoom
invitation. Its detected hyperlink included the closing tag, making this a link
formatting defect as well as a cosmetic issue. Scheduler's current creation and
missing-link repair paths already use escaped text with line breaks, without
paragraph wrappers; no runtime change was needed or made for this investigation.

- Local: all 12 existing Zoom calendar-link tests passed. Replacing the notes
  locally removed the visible tags and corrected the detected URL, but Calendar
  reported a refresh error. That local edit did not establish a synced repair.
- Actual provider/client: a description-only connector update was accepted;
  fresh reads preserved the event identity, title, times, location, attendees
  and reminders. Connector reads normalize the description and did not expose
  its markup. Apple Calendar subsequently displayed the paragraph wrapper again.
  Google Calendar's event editor remained blank after normal and cache-bypassing
  reloads. The owner subsequently confirmed fixing the existing invitation
  manually. This resolves the reported invite issue by owner confirmation;
  no independent post-repair provider or recipient check was performed.
- CI/deployment: no new CI run or deployment; no application behavior changed.
  The full functional check was not rerun for this operational investigation.
- Recipient: no recipient rendering or delivery acceptance is claimed. No new
  booking, meeting or diagnostic invitation was created.

### Zoom scheduled-time format correction — September 25 UTC

Two reported Zoom meetings had saved start instants seven hours later than their
Google events. The adapter used JavaScript ISO timestamps with milliseconds,
outside Zoom's documented whole-second UTC format. Zoom staff acknowledged an
equivalent seven-hour parsing shift. This is strong evidence for the observed
discrepancy; no fresh live API A/B reproduction was performed.

Creation and rescheduling now share whole-second UTC serialization, preserving
the booked instant and selected timezone. Local `npm run check` passed all 223
Worker tests, including 16 new timezone/DST cases, the browser/accessibility
checks, Wrangler dry deployment and the complete live Jev gate. CI was not run.
Worker `3c9b0134-bfd0-4da3-a958-9ef72bf0896c` was deployed at 18:55 UTC and
confirmed at 100% traffic. Health and all eight localized shells returned 200;
unauthenticated admin settings returned 401. All nine compiled assets matched
the local build, and public configuration remained enabled/ready. Rollback
version: `7310f571-928c-4f05-a534-ca0a2d726d7d`.

Existing meeting times were not changed, and no new test meeting or invitation
was created. Actual Zoom write/read-back
and recipient verification remain outstanding. See the
[investigation and verification record](release-evidence/zoom-timestamp-2026-09-25.md).

### Zoom joining policy and second calendar repair — September 25 UTC

The owner requested joining before the host without a waiting room. The local
creation default now explicitly enables joining anytime and disables the
waiting room. The complete `npm run check` passed 207 Worker tests and the full
deterministic/live Jev gate. CI was not run. Worker
`7310f571-928c-4f05-a534-ca0a2d726d7d` was deployed at 18:41 UTC and confirmed at
100% traffic. Health and all eight localized shells returned 200; unauthenticated
admin settings returned 401. All nine compiled assets matched the local build,
and public configuration remained enabled/ready. Rollback version:
`b6cbf295-0a79-4b67-901f-bdbc549b9eb3`.

The earlier meeting's requested Zoom settings were saved and verified. A second
existing Google event had no joining URL; its original Zoom link was restored
to Location and the description, with unchanged time, title and attendees on
read-back. Zoom rejected a joining-policy update for the second meeting because
it was in progress; its original settings remain in effect. Recipient-side
refresh is unverified. The original cause of the missing link remains unproven.
The separately observed scheduled-time discrepancy is investigated in the
timestamp correction above. See the
[investigation and verification record](release-evidence/zoom-joining-policy-2026-09-25.md).

### Zoom calendar joining-link protection — September 25 UTC

Zoom invitations now retain joining details in both Location and the description.
Creation, recovery and rescheduling repair missing details on the existing event,
preserving notes, custom locations and RSVPs. Conditional updates protect
concurrent edits, and unsuccessful repairs keep the operation pending. This
addresses a reproduced Scheduler weakness; the exact external edit that cleared
the reported event's location remains unproven. See the
[investigation and verification record](release-evidence/zoom-calendar-link-2026-09-25.md).

- Local: complete `npm run check` passed 206 Worker tests, 11 gate regressions,
  build/fork/privacy/localization/browser/accessibility checks, 40 admin and
  84 public responsive cases, and Wrangler dry deployment. Live Jev passed all
  40 controls, 33 rendered cases and the existing exact-copy approved review,
  with no blocking findings. Nine new regression cases fail against pre-fix
  source; all 12 provider cases and the added coordinator case pass with the fix.
- Dependency audit: zero npm advisories and no findings across 34 Ruby packages.
- CI: [PR checks passed](https://github.com/aindaco1/scheduler/actions/runs/36162527757).
  [Trusted main checks passed](https://github.com/aindaco1/scheduler/actions/runs/36162804283)
  for source `db7134b246f4c1f8c11b84a5e46865d013b0ef25`, including the required
  live Jev gate with 40 correct controls, 33 rendered passes, the existing
  exact-copy approved review and zero blocking findings.
- Deployment: Worker `b6cbf295-0a79-4b67-901f-bdbc549b9eb3` serves 100% of traffic.
  Health and all eight localized shells returned 200; unauthenticated admin
  settings returned 401. Nine compiled assets and both social images matched
  the tested build. Public configuration remained enabled/ready. Five bounded
  availability reads for September 28–October 5 succeeded: 64 and 46 video slots,
  and 40, 31 and 16 in-person slots. Code rollback target:
  `1316ceae-f045-4796-8232-139bfb915fba`. No settings, secrets, connections or
  schema migrations changed.
- Actual provider/client: the original event repair remains verified. An
  owner-approved attendee-free Apple Calendar diagnostic was inconclusive because
  its edit was not confirmed synced and the client reported a connection error.
  The fixture was removed and Google search confirmed cleanup. A final Google
  read retained both joining details, the original time and all three accepted
  attendees; Apple Calendar also displayed the restored Zoom location. No new
  application booking, Zoom meeting or guest invitation was created for testing.
- Recipient: no new recipient-side rendering or delivery acceptance is claimed.
  Confirmed events are not continuously polled or bulk-rewritten by this change.

### Existing Zoom invitation repair — September 25 UTC

An owner-reported booking had no joining link in its Google Calendar event.
The original Resend confirmation and latest reminder both contained the same
Zoom joining URL and had provider `delivered` status. The existing Google event
was updated with that original URL in its location and description; no new
booking or Zoom meeting was created.

- Local/source: traced Zoom creation, durable result storage and Google event
  creation. The current implementation supplies the saved Zoom URL as the Google
  event location. Available evidence does not establish when or how that field
  became empty. No application code or settings changed; functional checks were
  not rerun for this operational repair.
- CI/deployment: no new CI run or deployment. Wrangler confirmed version
  `1316ceae-f045-4796-8232-139bfb915fba` still serves all traffic.
- Actual provider/client: a fresh Google event read confirmed the repaired
  location and description, unchanged time, and all three accepted attendees.
  The Zoom desktop calendar subsequently displayed the same joining URL and a
  Start button. The meeting itself was not started as a test.
- Recipient: the original confirmation and latest reminder were accepted by
  the recipient's mail server. Recipient inbox rendering and receipt of a
  calendar update were not independently inspected. No separate email was sent.

Guest identities, event IDs, joining URLs and private management links are
excluded from this record.

### Version 1.0.2 — required Jev checks and explicit pending status

Scheduler reuses Platform Test Core to evaluate 34 synthetic English/Spanish
browser/email cases with 40 labeled controls. Live checks remain required;
failures, unapproved reviews and incomplete runs block. The new-booking screen
explicitly says the meeting is not confirmed yet, without applying that statement
to an existing reservation during changes. The owner approved one uncertain
English pending-copy finding, bound to the exact candidate, question, model and
policy in the [review record](../config/jev-reviews.json). Raw scores remain visible;
changed inputs and genuine failures invalidate the exception. Earlier trials
remain in the [development evidence](release-evidence/jev-development-2026-09-23.md).

- Local: complete `npm run check` passed 193 Worker tests, 11 gate regressions,
  325 paired messages, fork/build/browser/accessibility checks, 40 admin and
  84 public responsive cases, and Wrangler dry deployment. Live Jev completed
  74 requests / 100 questions: all 40 controls, 33 rendered passes and one
  approved review, with zero blocking findings. Dependency audits found zero
  npm advisories and no findings across 34 Ruby packages.
- CI: [offline PR checks passed](https://github.com/aindaco1/scheduler/actions/runs/35887209748).
  [Trusted main/live checks passed](https://github.com/aindaco1/scheduler/actions/runs/35887448480)
  for deployed source `259bd4eadd95b2f74145a9a43cb2a88faf963c9a`, on Node 24 / Ruby 3.3,
  using the dedicated Workers AI secret. Local and hosted corpus hashes match;
  hosted Jev also recorded 33 rendered passes plus the one approved review.
- Deployment: Worker `1316ceae-f045-4796-8232-139bfb915fba` serves 100% of traffic.
  Health and all eight localized shells returned 200; unauthenticated admin
  settings returned 401. All nine compiled assets and both social images matched
  the tested build. Public configuration remained enabled/ready. All five bounded
  availability reads succeeded, with 71 and 50 video slots and 30, 24 and 0 slots
  across the in-person locations. Zero slots is a successful no-openings result.
  Rollback target: `524bcce3-a49a-4280-9e89-6e59163defcb`.
- Provider/recipient limits: live calendar reads passed; no live bookings,
  calendar writes, invitations or emails were used. Actual invitation rendering
  and recipient delivery were not repeated. No settings, secrets, provider
  connections or schema migrations changed.
- Cleanup: raw local/CI Jev reports were archived, generated builds/caches/reports
  removed, and the merged feature branch deleted locally and remotely. Only
  `main` remains. Dependencies, secrets, pinned submodules, local Worker state
  and preview helpers were preserved; state/helper hashes were checked unchanged.

See the [release evidence](release-evidence/jev-release-2026-09-23.json) for exact
versions, hashes, raw pending scores and separated local/CI/deployed outcomes.
Jev remains development tooling; it does not run in the production scheduler.

### Seven available dates and invitation identity — September 22 UTC

Booking and guest rescheduling now show up to seven dates with actual slots after minimum notice, skipping unavailable dates. Next starts at the next available date; a lookahead scan determines whether another page exists. All times on a displayed date stay together, dates use the visitor's selected time zone, and scans stop at the configured horizon. Location changes retain the current page's starting date. A provider error during any scan stops the page and uses the existing retry/error flow. Calendar-provider operations and reservation rules are unchanged.

- Local: `npm run check` passed on Node 26.8.2 / Ruby 3.0.0, including 193 Worker tests, 324 paired translations, independent fork setup, browser/axe flows, 40 admin and 84 public responsive checks, and Wrangler dry deployment. The 13 date-paging cases cover skipped weekdays/blackouts, complete-date grouping, notice, sparse/final pages, lookahead failures, time zones, DST and bounded searches. Browser checks verify previous/next pages, duplicate-free date sequences, final partial pages, retry/cancellation, location retention, and authorization on every rescheduling scan. English desktop and Spanish 320-pixel dark previews were visually reviewed; `git diff --check` passed. This run also includes the invitation identity fix below.
- CI: [Check passed](https://github.com/aindaco1/scheduler/actions/runs/35772145438) for source `9774a418723fcbed23b931e5180566ba413b06e5` on Node 24 / Ruby 3.3. The local dependency audit also found zero npm advisories and no findings across 34 Ruby packages.
- Deployment: that source is live as Worker `524bcce3-a49a-4280-9e89-6e59163defcb`, including the invitation identity fix below. Health and all eight English/Spanish shells returned 200; unauthenticated owner settings returned 401. Nine compiled assets and both generated preview images matched the tested build. Public configuration remained enabled and ready. The live Brief chat picker in America/Chicago showed seven available dates on each of its first two pages, with 112 and 143 slots, no overlapping dates, and successful Previous navigation. The code rollback target is `ccecef10-b77b-47f2-8397-94f881daa1c3`, confirmed as the version deployed immediately beforehand. See the [deployment evidence](release-evidence/available-dates-and-host-2026-09-22.json).
- Actual provider/recipient: live availability reads passed, but calendar writes and recipient acceptance were not repeated. No live bookings, invitations or mail were sent. Invitation rendering is covered by synthetic provider fixtures; actual rendering and recipient receipt remain unverified. Sparse schedules require more bounded reads; the live smoke sampled two pages without a formal latency measurement.
- Cleanup: after verification, stopped the temporary local servers and ran the repository's fixed-output cleanup. Removed generated builds, manifests, caches and browser reports; moved reviewed scratch logs and verification scripts to Trash. Retained dependencies, source/fixtures, pinned submodules, local Durable Object state and the small read-only preview helper under ignored `work/local-preview/`. Fetch/prune and remote inspection confirmed only `main` locally and on GitHub, with one worktree and no stale branches to delete. No production settings, secrets, provider connections or schema migrations changed.

### Invitation host identity — September 22 UTC (local)

New Google invitations now include the saved Display name in the title and localized description, plus the connected Google account as an accepted attendee. Source inspection found that the previous title contained only the meeting type and guest name, while the attendee list contained only the guest. Events still go to the connected account's primary calendar. Existing events, including recovered creations and reschedules, keep their identity and attendee responses. See [operating guidance](OPERATIONS.md#location-details-and-consistent-branding).

Local `npm run check` passed on Node 26.8.2 / Ruby 3.0.0: type checks, audit/platform tests, 186 Worker tests, build, quality/localization/privacy gates, independent fork setup, browser/axe flows, 40 admin and 84 public responsive checks, and Wrangler dry deployment. Ten added Worker cases cover the coordinator's use of saved identity, all meeting modes and languages, escaped names, duplicate host/guest addresses, uncertain insert recovery and rescheduling without replacing RSVPs. `git diff --check` passed. Existing Sass import deprecation and Wrangler configuration/fixture-secret warnings remain; no new production credentials were used.

This fix is included in the successful CI and September 22 deployment above. Actual Google invitation rendering and recipient receipt remain unverified; no live bookings, calendar writes, invitations or mail were used. The guest's particular event was not inspected, so the fix does not confirm that booking's current provider state.

### Dependency PR validation — September 20 UTC

[PR #4](https://github.com/aindaco1/scheduler/pull/4), [PR #5](https://github.com/aindaco1/scheduler/pull/5), and [PR #6](https://github.com/aindaco1/scheduler/pull/6) update the SHA-pinned Ruby setup action, development tooling, and Zod. The combined source passed `npm ci`, `npm run check` (176 Worker tests, browser/axe flows, 40 admin and 84 public responsive checks, and Wrangler dry deployment), and `npm run audit:dependencies` (zero npm advisories and no findings across 34 Ruby packages). A separate isolated Wrangler local-server smoke returned healthy/public responses and denied unauthenticated owner settings. Vitest 4, the workerd override, both submodule pins, and application source are unchanged.

Each original PR's hosted Check passed on September 17; the combined branch's hosted verification is tracked in [PR #6 checks](https://github.com/aindaco1/scheduler/pull/6/checks). Local validation used Node 24.21.0 and the installed Ruby 3.0.0; the supported Ruby 3.3 environment is covered by CI. See the [dependency review record](release-evidence/dependencies-2026-09-20.md) for revisions, upstream review, and validation limits.

This maintenance validation does not deploy a Worker or repeat live provider/recipient acceptance. The most recent recorded production deployment remains the September 14 Platform rollout below. No live bookings, calendar writes, invitations, or email were used.

### Platform 0.37.0 reuse rollout — September 14 UTC

[PR #2](https://github.com/aindaco1/scheduler/pull/2) merged the characterized migration and removed the duplicate browser declarations. Platform is pinned at `30b1cf9c1154b6f38e3da34fc7b2ed3b6d312088`. Local `npm run check` passed, and [main CI passed](https://github.com/aindaco1/scheduler/actions/runs/34803846422) for merge `7a0287a224c70796f80ecf89bbc798ffaf5cb3e7`.

The tested source `f8f5bce9ffd5efae01d2b3075c3eebe0f0681593` is deployed as Worker `ae6665e9-4e79-452e-875c-ec22cc5e7b93`. Public health, English/Spanish booking shells and the admin shell returned HTTP 200; all three referenced CSS/JavaScript assets matched the tested build. The previous Worker `f44ec8f7-54cd-4d07-8960-8ca5f2487c3e` is the code rollback target. No settings, secrets or schema migrations changed, and no new bookings, provider writes or messages were used for verification. See the [release record](release-evidence/platform-reuse-2026-09-14.json) and [migration/rollback rehearsal](platform-reuse-2026-09-14.md).

### Version 1.0.1 security and sharing release

The [engineering audit](release-evidence/security-audit-1.0.1-2026-09-10.md) covers all nine roadmap review areas and records seven confirmed findings, all fixed. No critical/high finding was confirmed. This is not an independent penetration test or certification.

Local `npm run check` passed on Node 24.20.0: 176 Worker tests in 17 files, two Ruby-advisory gate tests, TypeScript, Jekyll build, eight localized shell/asset/privacy gates, 321 paired browser messages, independent fork setup, complete browser flows/axe, 40 admin and 84 public responsive states, and Wrangler dry deployment. The updated advisory command reported zero npm advisories and no findings across all 34 locked Ruby packages after updating JSON to 2.21.2.

The actual Cloudflare recovery drill passed on an isolated temporary Worker: all six SQL tables, KV, encrypted credentials/management/email payloads and the alarm matched their saved state after PITR and restart. Restored-state quarantine invalidated sessions, held jobs, paused bookings and removed the alarm. Temporary resources were deleted successfully. No production namespace or real provider credentials were supplied.

[CI passed](https://github.com/aindaco1/scheduler/actions/runs/34499812594) for application source `401ff059415f93179672964737156cbcb750bd11`, deployed as Worker `f44ec8f7-54cd-4d07-8960-8ca5f2487c3e`. Read-only production checks passed for eight localized shells, two unauthenticated owner APIs (401), an invalid private booking (404), nine matching built assets, eight main/type preview pages, ten sitemap entries, two matching preview assets, and retired-type GET/HEAD (404). Booking remained enabled/ready. September 14-week availability returned 104 and 81 slots for the two video types and 24, 18 and 0 for the three in-person locations, all with successful provider reads. A zero count is a successful no-openings result.

No live bookings, provider writes, invitations or recipient messages were used in the audit. The [1.0.1 release](https://github.com/aindaco1/scheduler/releases/tag/v1.0.1) includes the tested application and the final documentation/evidence update; that update changes no deployed runtime or assets. See [the release evidence](release-evidence/security-1.0.1.json) for separated outcomes and probe limits.

### September 10 meeting-link preview upgrade

Local `npm run check` passed on Node 24.20.0: 158 Worker tests in 16 files, type checks, Jekyll build, eight localized shell/asset/privacy gates, 321 paired browser messages, independent fork setup, complete booking/admin/browser accessibility flows, the new sharing fixtures, 40 admin and 84 public responsive states, and Wrangler dry deployment. The September 10 dependency audit reported zero known vulnerabilities. The new copy controls and generated 1200 × 630 preview were visually inspected.

The native macOS LinkPresentation baseline reproduced the old deployed issue: the Brief chat type link resolved to the main page, had the generic title, and supplied neither image nor icon.

[CI passed](https://github.com/aindaco1/scheduler/actions/runs/34482088793) for source `9057a738362d88aca1a4b0cd8885a5a5a1b3da3c`. That source is deployed as Worker `a8fa6c88-eed4-4440-82c7-882150471331`. Live verification passed for the main page and all three meeting types in English/Spanish: eight initial HTML responses with correct titles, canonicals, images and parsed JSON-LD; ten public sitemap entries; both raster assets matching local hashes; and retired-type GET/HEAD returning 404. The live Brief chat link opened its picker and loaded available times for the September 14 week.

Native Apple LinkPresentation now returns the exact main/type URL, correct localized title, preview image and icon for the main page and the English/Spanish Brief chat links. In Messages itself, pasting the Brief chat URL into a new draft with no recipient produced an attached rich link titled **Brief chat · 30 min · Zoom · Alonso Indacochea**, with **Scheduler clock symbol** image caption and one image. The unsent attachment/draft was removed and the original conversation view restored. This verifies the macOS Messages draft preview; no recipient-delivery or iPhone-device claim is made. No live invitations, bookings or messages were sent. See [the public-facts-only evidence](release-evidence/meeting-sharing-2026-09-10.json).

### Version 1.0.0 launch verification

The final local `npm run check` passed: 150 Worker tests in 15 files, TypeScript, eight localized page/asset/privacy gates, 312 paired messages, independent fork setup, complete browser flows and Wrangler dry deployment. The dependency audit reported zero known advisories on September 10.

The responsive matrix passed 40 admin and 84 public states in English/Spanish, including 320/390-pixel phones, 768/1024-pixel tablets, a 1280-pixel admin baseline, system themes, keyboard dialogs and 200% text. Saved and unsaved controls are centered on mobile/tablet; location addresses clear the focus outline, management summaries have breathing room, and enlarged text keeps usable horizontal space. These are Chromium fixture and visual checks, not device/screen-reader certification.

[Dependabot PR #1](https://github.com/aindaco1/scheduler/pull/1) updates Acorn to 8.18.0 and runs CI on Node 24. Vitest remains at 4.1.11 because the latest Cloudflare test pool (0.22.0) requires Vitest 4; its incompatible Vitest 5 proposal is deferred until those peer requirements change. All four SHA-pinned GitHub actions declare the Node 24 action runtime.

Production deployment verified September 10 from source `10487b0b6433e08cc075c4b57e739c4f7c4de526`, following [successful CI](https://github.com/aindaco1/scheduler/actions/runs/34461926796) on Node **24.20.0**. Cloudflare Worker version: `1f930a09-d255-453d-85da-e05fe54e0e35`. All eight localized routes and nine built assets matched; unauthenticated private API reads returned 401. Public settings remained enabled/ready. Read-only availability for the September 28 week returned 58, 46 and 16 slots across the three locations (one cold read of 2.38 seconds, then 0.42 and 0.34 seconds; these three samples are not a performance percentile).

See the [published 1.0.0 release](https://github.com/aindaco1/scheduler/releases/tag/v1.0.0) for the exact tested source, successful CI and production Worker identifiers. The [launch evidence](release-evidence/launch-1.0.0.json) contains fixture counts and asset metrics without private data.

## Checkout cleanup

September 28: `npm run clean` removed reproducible bundles/site output,
manifests, caches, Wrangler temporary packaging and reports after release
verification. Eight iCloud duplicate/superseded files and local/CI evidence
were moved to a private recoverable archive. Only `main` remains locally and
on origin, with one worktree and no open PRs. Dependencies, source fixtures,
pinned submodules, local secrets, Worker database state and the read-only
`work/local-preview/` helper remain. All 25 protected local files match their
pre-cleanup hashes; submodule worktrees are clean.

## Provider and recipient acceptance

September 9 acceptance covered Google Meet, Zoom and an in-person booking, rescheduling the same provider event, cancellation, selected Google/iCloud conflict behavior and a real scheduled reminder. These controlled tests used the owner's authorized account; all test bookings were cancelled. See [the dated acceptance record](history/pre-1.0.md#live-provider-and-recipient-acceptance).

Initial messages reached Gmail Spam despite passing SPF, DKIM and DMARC. The subsequent authorized delivery check passed authentication and forwarded to HEY; [the delivery record](history/pre-1.0.md#final-email-rollout) distinguishes that from the earlier complete booking lifecycle. Inbox placement for all recipients is not guaranteed.

The September 10 intermittent availability error was no longer reproducible when inspected. All three locations then returned valid availability. The shared picker now retries transient reads once and records privacy-safe failure classifications; the original cause remains unconfirmed. Failed conflict checks still withhold slots.

The 1.0 release review does not send new invitations or change production settings. Fork owners must perform their own provider and recipient acceptance with consenting recipients.

## Deployment boundaries

The app is self-hosted per owner, not a multi-tenant SaaS. Upstream Google OAuth is in production mode for the personal deployment, but the app is not verified for public multi-user distribution. Zoom uses the owner's private local-test app rather than a public Marketplace listing. New forks supply their own credentials and approval setup.

Proton currently blocks time through its Google subscription and inherits that refresh delay. Direct Proton remains a separate phase 2 feasibility task. External calendar edits can race a booking across providers; fresh final reads reduce but cannot eliminate that risk. The [isolated restore and quarantine drill](release-evidence/security-audit-1.0.1-2026-09-10.md) used synthetic state. Formal screen-reader and native-speaker approval and independent penetration testing remain open. See [quality boundaries](QUALITY.md).

## Documentation follow-up

The maintainer index and full contribution, security and third-party guides now live in `docs/`, with release metrics in `docs/release-evidence/`. The root keeps README, LICENSE, AGENTS and CHANGELOG; the redundant contribution, security and third-party pointer files were removed. Component READMEs stay beside their code. The roadmap records the next audit and Phase 2 plans separately from verified 1.0 behaviour. This follow-up changes documentation only; the deployed 1.0.0 source and release tag above remain unchanged.

Documentation validation passed: local links and heading anchors across 21 Markdown files, six byte-identical moved evidence records, the Jekyll build and quality gates for eight localized pages/312 paired messages. All nine generated assets match the published 1.0.0 hashes. No application code, deployment configuration, package version or production state changed.

## November 16 dependency maintenance

The dependency and Ruby advisory repair is documented in [CI maintenance evidence](release-evidence/ci-maintenance-2026-11-16.md). Local offline checks and dependency audits passed; current GitHub Actions establish CI and live Jev results separately. This maintenance does not deploy a new Worker or renew actual calendar/email provider acceptance.

## Public meeting sharing

Platform 0.76.1 provides compact sharing in the slot picker for an enabled meeting type. English and Spanish links keep only the localized booking path and type. The guest form, management links and administrator tools remain separate.
