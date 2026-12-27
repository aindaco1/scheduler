# Scheduler release status

Updated December 27, 2026. Production includes [temporary blackout editing](release-evidence/blackout-2026-12-27.md) in the schedule owner’s time zone.

[Production](https://scheduler.dustwave.xyz/alonso) includes the [shared select caret](release-evidence/caret-2026-12-26.md), [transactional email changes](release-evidence/email-implementation-2026-12-26.md), [dropdown focus fix](release-evidence/focus-2026-12-26.md) and [dashboard update](release-evidence/dashboard-2026-12-26.md) following [Scheduler 1.0.13](https://github.com/aindaco1/scheduler/releases/tag/v1.0.13). See the [changelog](../CHANGELOG.md) for changes and the [roadmap](ROADMAP.md) for remaining acceptance and Phase 2 work.

**Rollback requires [1.0.12](https://github.com/aindaco1/scheduler/releases/tag/v1.0.12) or a later compatible reader.** Keep the original encryption key, Worker identity, owner slug and Durable Object namespace. Existing records remain readable in place. Follow [encrypted record upgrades](OPERATIONS.md#encrypted-record-upgrades) on an older installation.

## Scope and license

[MIT licensed](../LICENSE), one owner per deployment. Google creates events and sends invitations. Selected Google and direct iCloud calendars block time. Resend handles confirmations, changes and reminders. English is always available and Spanish is enabled by default. See the [installation guide](../README.md#installation-and-setup) and [fork guide](FORKING.md).

## Release verification

### December 27 — Turnstile layout

- **Local** · The offline suite and browser checks passed. Admin Shell 0.34.0 shows a challenge only when someone needs to interact.
- **CI** · [Trusted main](https://github.com/aindaco1/scheduler/actions/runs/52138523132) passed the full check, including live Jev.
- **Production** · The deployment of [9bec915](https://github.com/aindaco1/scheduler/commit/9bec9151bfc1b2527d8fea50ea7c13a4fc9b0da8) serves both languages. A first request during rollout referenced old scripts. Two subsequent passes matched all 15 built JavaScript and CSS files. The signed-out settings request returned 401. Zoom and in-person availability returned valid slots.
- **Browser** · The live sign-in page loaded Turnstile. In an isolated browser with test keys, the automatic check used no height. The interactive widget fit at 320, 390 and 1440 CSS pixels. No appointment, sign-in email or calendar change was requested.

### December 27 — temporary blackouts

- **Local** · The fixture suite covered the spring gap, both fall offsets, a traveling owner and reverted changes.
- **CI** · [Trusted main](https://github.com/aindaco1/scheduler/actions/runs/52131206974) passed, including the live Jev gate.
- **Production** · [Deployment verification](release-evidence/blackout-2026-12-27.md#production) confirmed the bilingual bundles and both availability modes. No settings were changed, bookings made or messages sent.

### December 26 — shared select caret

- **Local** · `npm run check:offline` passed with Design Core 0.4.0. The built dropdown kept its inset on focus at 320 and 1280 px and used the system indicator in forced colors.
- **CI and deployment** · [Trusted main checks and production verification](release-evidence/caret-2026-12-26.md) passed. All 16 built assets matched, and two read-only availability requests succeeded. No booking or email was sent.

### December 26 — transactional email and owner diagnostics

- **Local** · Both dependency audits, 332 Worker tests, 124 responsive checks, 31 synthetic emails and the deployment dry run passed on the merged revision.
- **CI** · [PR 68 and PR 69 verification](release-evidence/email-implementation-2026-12-26.md#continuous-integration) includes both trusted branch runs. [Combined main](https://github.com/aindaco1/scheduler/actions/runs/51993785151) passed all 100 Jev questions with zero blocking findings or approvals.
- **Deployment** · Worker `1af3906a-445d-4d2b-a42f-5609cba2881c` runs [1fb40b7](https://github.com/aindaco1/scheduler/commit/1fb40b778d0097ae008b820cbfd2f40ee17250af) on all traffic. [Verification](release-evidence/email-implementation-2026-12-26.md#production) covers the existing bindings, access controls, hosted pages and 16 build assets.
- **Providers and recipients** · Two read-only availability requests succeeded. The hosted booking and owner interface checks used synthetic responses. No live login, booking, calendar write, message or invitation was initiated. Recipient rendering and inbox placement remain unverified for this deployment.

### December 26 — transactional email review

- **Local** · [Rendering and outbox evidence](release-evidence/email-review-2026-12-26.md) covers 31 synthetic messages, 307 passing Scheduler tests, 20 passing Platform tests and two temporary experiments. The [comparison](research/sendmate.md) records the pre-change findings.
- **CI and deployment** · Documentation only. No new CI run or deployment.
- **Providers and recipients** · Read-only Resend and public DNS checks confirmed the documented sending domain was verified, tracking was off and DMARC was in monitoring mode. No live messages, bookings or invitations. No new recipient verification.

### December 26 — Jev review stability

- **Local** · Both dependency audits, 16 Jev unit tests, 307 Worker tests, 124 responsive checks and the deployment dry run passed. Replay of three saved evaluations reproduced the two approved reviews and the failure.
- **CI** · The [validation run](https://github.com/aindaco1/scheduler/actions/runs/51988097674) passed the required 100 questions without approvals and all 24 supplemental checks. The [investigation](research/jev-stability-2026-12-26.md) retains the earlier blocked trials.
- **Deployment** · Evaluation and test changes only. No runtime update.
- **Providers and recipients** · Only synthetic cases went to Jev. No calendar writes, invitations or delivery tests.

### December 26 — dropdown focus

- **Local** · Both dependency audits and `npm run check:offline` passed, including 307 Worker tests, 40 admin and 84 public responsive checks. Separate Playwright runs covered pointer and keyboard transitions in Chromium, Firefox and WebKit with synthetic booking, guest rescheduling and dashboard data. Chromium also covered forced colors and increased contrast.
- **CI** · [PR 65](https://github.com/aindaco1/scheduler/pull/65) and the trusted branch passed. The first main run failed on the English pending message. After [investigation and verification](release-evidence/focus-2026-12-26.md#english-pending-message), a [fresh full main check](https://github.com/aindaco1/scheduler/actions/runs/51983933581) passed on the same commit with 100 Jev questions and zero blocking findings.
- **Deployment** · Worker `ec98292b-a3e0-4fe0-8215-16c70063343b` from [864a6bb](https://github.com/aindaco1/scheduler/commit/864a6bb9351a8a74d856605a8540b7675d8fbc07) served 100% of traffic. All 17 route checks and 16 asset hashes passed. [Production checks](release-evidence/focus-2026-12-26.md#production) used synthetic booking and owner data for browser interactions.
- **Providers and recipients** · Two read-only availability checks returned HTTP 200. No live booking, calendar write, invitation or recipient test was initiated.

### December 26 — owner dashboard

- **Local** · Both dependency audits and `npm run check:offline` passed with 307 Worker tests, 40 admin and 84 public responsive checks. Coverage includes the seven-day default, 30-day option, split hours and read-only past meetings.
- **CI** · [PR 63](https://github.com/aindaco1/scheduler/pull/63) passed its checks. [Trusted branch](https://github.com/aindaco1/scheduler/actions/runs/51973389571) and [trusted main](https://github.com/aindaco1/scheduler/actions/runs/51973802137) each completed 100 Jev questions with zero blocking findings.
- **Deployment** · Worker `7343848c-7bd7-4547-aa05-dee272f382ee` from `ef2ecf0176cbf691d326cbabe70807ea1974c033` served 100% of traffic with the same namespace and `v1` writes. All 17 routes and 16 asset hashes passed [verification](release-evidence/dashboard-2026-12-26.md#production). The deployed UI was exercised with synthetic owner responses.
- **Providers and recipients** · Two read-only availability checks returned HTTP 200. No live owner save, calendar write, invitation, email delivery or recipient test was initiated.

### December 26 — Dependabot updates

- **Local** · The installed dependency tree, both dependency audits and `npm run check:offline` passed, including 304 Worker tests. All 16 browser assets matched the previous build.
- **CI** · [PR 61](https://github.com/aindaco1/scheduler/pull/61) combined the two updates with the compatibility fixes. [Trusted branch](https://github.com/aindaco1/scheduler/actions/runs/51968652855) and [trusted main](https://github.com/aindaco1/scheduler/actions/runs/51969101317) each completed all 100 Jev questions with zero blocking findings.
- **Deployment** · Worker `505807bd-def7-40c8-a4a2-edd05a17e1e9` from `247d5eae583bd0a27eec6313b45406bef10c0b33` received 100% of traffic. Version 1.0.13 retained `v1` writes and the same namespace. [Deployment checks](release-evidence/dependabot-2026-12-26.md#deployment) passed for 17 routes and all 16 assets.
- **Providers and recipients** · Both read-only availability requests returned HTTP 200. No live event changes, invitations, emails or recipient tests were initiated.

### December 26 — documentation maintenance

- **Local** · Documentation links and archived text verified. Both dependency audits and `npm run check:offline` passed, including all 301 Worker tests.
- **CI** · [PR 58](https://github.com/aindaco1/scheduler/pull/58) passed its checks. The [main run](https://github.com/aindaco1/scheduler/actions/runs/51930212181) authenticated and answered all 100 questions. It stopped on [one Spanish email review](release-evidence/maintenance-2026-12-26.md#ci-review) under the current policy.
- **Owner decision** · [Exact-copy approval](release-evidence/maintenance-2026-12-26.md#owner-decision) in [PR 59](https://github.com/aindaco1/scheduler/pull/59) resolved the review. [Trusted branch](https://github.com/aindaco1/scheduler/actions/runs/51931391258) and [trusted main](https://github.com/aindaco1/scheduler/actions/runs/51931702428) each evaluated 100 questions with zero blocking findings.
- **Deployment** · At 10:03 UTC Worker `d318db8a-0596-4c5f-af53-c8b417ae8c3a` served 100% of traffic from `8084ef698bf8ace147413ad824c8ebd4e4dfcce9`. Version 1.0.13 still uses `v1` writes on the original namespace. All 17 routes and 16 asset hashes passed [verification](release-evidence/maintenance-2026-12-26.md#deployment).
- **Providers and recipients** · Two read-only availability checks returned HTTP 200. No live calendar write, invitation, email delivery or recipient test was initiated.

### December 26 — compatible reader and encrypted writes

- **1.0.12** · [PR 55](https://github.com/aindaco1/scheduler/pull/55) passed [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51926837542), [trusted branch CI](https://github.com/aindaco1/scheduler/actions/runs/51926811557) and [trusted main CI](https://github.com/aindaco1/scheduler/actions/runs/51927166727). The dedicated CI credential authenticated Jev for all 100 questions with zero blocking findings on both live runs.
- **1.0.12 deployment** · Commit `e2e1a950e1351faedc08ef0c961ebfb8f0d48b85` reached 100% of traffic at 09:23 UTC as Worker `264a7868-f4c7-4970-8566-029f7d7dbff2` with legacy writes. Preserve this reader for rollback. [Release evidence](release-evidence/release-1.0.12-2026-12-26.md) includes the isolated restore and quarantine.
- **1.0.13 local** · `npm run check:offline` passed with all 301 Worker tests. The local Wrangler login still lacks Workers AI permission. Trusted CI used the dedicated Workers AI credential.
- **1.0.13 CI** · [PR 56](https://github.com/aindaco1/scheduler/pull/56) passed [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51928030651), [trusted branch CI](https://github.com/aindaco1/scheduler/actions/runs/51927999749) and [trusted main CI](https://github.com/aindaco1/scheduler/actions/runs/51928305989). Both live Jev checks evaluated 100 questions with zero blocking findings.
- **1.0.13 deployment** · Commit `14dad15f5e5ce91ee7f9b8f26b5b94af03023e0f` reached 100% of traffic at 09:32 UTC as Worker `537c7a0d-42c8-4aa1-ab8f-83587302d66e`. Record-bound writes are enabled. The existing key and namespace were retained. All 17 route checks passed and all 16 asset hashes matched. See the [writer verification record](release-evidence/release-1.0.13-2026-12-26.md).
- **Providers and recipients** · Read-only availability returned HTTP 200 twice on each version. No calendar writes, real invitations, sign-in emails or inbox tests were performed.

## Provider and recipient acceptance

The December 26 production checks used read-only requests. No new end-to-end calendar or inbox acceptance is claimed. The [remaining checks](ROADMAP.md#priorities-from-the-punctual-review) include a long owner day and a repeated guest time with consenting participants.

The [September acceptance record](history/pre-1.0.md#live-provider-and-recipient-acceptance) covers real Meet, Zoom and in-person bookings, changes, cancellation, conflicts and a reminder. [Email delivery](history/pre-1.0.md#final-email-rollout) and the [October Zoom check](release-evidence/zoom-guest-first-2026-10-02.md) have separate evidence. Forks require their own [provider and recipient checks](OPERATIONS.md#live-acceptance-procedure).

## Deployment boundaries

The personal Google application and private Zoom integration do not transfer to forks. Proton blocks time through its Google subscription and inherits that refresh delay. Fresh conflict reads reduce races with external edits, but cannot reserve other calendar clients’ time atomically. Formal screen-reader and native-speaker review and independent penetration testing remain open. See [quality boundaries](QUALITY.md).

## Earlier evidence

- [Local implementation checks](release-evidence/punctual-implementation-2026-12-26.md) and [original reproductions](release-evidence/punctual-review-2026-12-26.md) precede both deployments above.
- [Earlier release checks and investigations](history/release-notes-2026.md) preserve dated results, including the local Jev authentication failure and earlier operational notes.
- [1.0.11 release](https://github.com/aindaco1/scheduler/releases/tag/v1.0.11), [1.0.1 security audit](release-evidence/security-audit-1.0.1-2026-09-10.md) and [pre-1.0 history](history/pre-1.0.md) cover earlier milestones.
