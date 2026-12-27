# Documentation

Use this index to find the guide that owns a task. The root [README](../README.md) introduces Scheduler and provides installation steps; these guides describe the current product, operating procedures and future plans.

## Start here

| Task | Guide |
| --- | --- |
| Install Scheduler or configure a fork | [Installation and setup](../README.md#installation-and-setup), [fork guide](FORKING.md) |
| Understand the architecture, develop locally or deploy | [Operations](OPERATIONS.md) |
| Contribute a change | [Contributing](CONTRIBUTING.md) |
| Find repository-wide working rules | [AGENTS](../AGENTS.md) |

## Configure and operate

| Task | Guide |
| --- | --- |
| Connect calendars, provision accounts and verify bookings | [Owner setup](OPERATIONS.md#owner-setup), [fork credentials](FORKING.md#3-provision-your-accounts-and-secrets) |
| Upgrade an existing installation or roll back safely | [Encrypted record upgrades](OPERATIONS.md#encrypted-record-upgrades), [release status](STATUS.md) |
| Limit owner sign-in mail, revoke sessions or read the setup checklist | [Owner access and diagnostics](OPERATIONS.md#owner-access-and-diagnostics) |
| Move a meeting, choose a repeated time or check the daily cap | [Booking consistency and recovery](OPERATIONS.md#booking-consistency-and-recovery) |
| Connect your own Zoom account or replace its OAuth app | [Zoom app setup and branding](FORKING.md#zoom-for-your-own-scheduler), [reconnection procedure](OPERATIONS.md#zoom-reconnection-and-app-replacement) |
| Set hours, gaps, blackouts, reminders and branding | [Product decisions](decisions/phase-1.md), [operating guidance](OPERATIONS.md) |
| Investigate provider failures and interrupted bookings | [Booking recovery](OPERATIONS.md#booking-consistency-and-recovery), [availability failures](OPERATIONS.md#intermittent-availability-failures) |
| Review admin notifications, mail delivery and recipient receipt | [Email operations](OPERATIONS.md#email-delivery-and-held-failures), [delivery audit](research/email-deliverability-audit.md) |
| Release or clean the local checkout | [Cleanup and releases](OPERATIONS.md#local-cleanup-and-releases) |

## Develop and verify

| Task | Guide |
| --- | --- |
| Work on the browser or API | [Browser entry point](../web/README.md), [API contract](API.md) |
| Run checks and understand their limits | [Quality checks](QUALITY.md#commands-and-evidence), [required Jev check](QUALITY.md#required-jev-development-check) |
| Review authentication, private data and vulnerability reporting | [Security](SECURITY.md) |
| Maintain accessible layouts and translations | [Accessibility and localization](QUALITY.md#accessibility-and-localization-contract) |
| Maintain performance, calendar caching and search metadata | [Quality review](QUALITY.md), [calendar cache contract](QUALITY.md#calendar-cache-contract) |
| Review dependency licenses | [Third-party notices](THIRD_PARTY_NOTICES.md), [MIT license](../LICENSE) |

## Releases and future work

- The [roadmap](ROADMAP.md) covers [email improvements](ROADMAP.md#transactional-email-and-delivery), [follow-up checks from the Punctual review](ROADMAP.md#priorities-from-the-punctual-review) and Phase 2 features, including Google Calendar reconciliation.
- [Changelog](../CHANGELOG.md): completed releases and changes under Unreleased.
- [Release status](STATUS.md): current deployment and the limits of its verification.
- [Earlier release checks and investigations](history/release-notes-2026.md) preserve historical deployments, local results and verification limits.
- [1.0.1 security audit](release-evidence/security-audit-1.0.1-2026-09-10.md): scope, findings, data inventory and isolated recovery rehearsal.
- [Temporary blackout editing](release-evidence/blackout-2026-12-27.md) covers daylight-saving changes and traveling owners.
- [Release evidence](release-evidence/): dated metrics and verification records, separated from research.
- [December 26 shared select caret verification](release-evidence/caret-2026-12-26.md) covers the dropdown update, production assets and read-only availability.
- [December 26 transactional email verification](release-evidence/email-implementation-2026-12-26.md) covers the five changes, trusted checks, deployment and recipient verification limits.
- [December 26 email review](release-evidence/email-review-2026-12-26.md) records local rendering, retry behavior and the read-only sending-domain check.
- [December 26 dropdown focus verification](release-evidence/focus-2026-12-26.md) covers pointer and keyboard behavior, the English pending message and deployment.
- [December 26 dashboard verification](release-evidence/dashboard-2026-12-26.md) covers the history window, compact owner editors, CI and deployed interface.
- [December 26 Dependabot updates](release-evidence/dependabot-2026-12-26.md) covers the Sass and SAX compatibility checks, CI and deployment.
- [December 26 maintenance](release-evidence/maintenance-2026-12-26.md) covers the documentation checks and the Spanish email review.
- [1.0.13 release](release-evidence/release-1.0.13-2026-12-26.md) records the writer activation, verification and rollback target.
- [1.0.12 release](release-evidence/release-1.0.12-2026-12-26.md) records trusted CI, the compatible reader and the isolated recovery drill.
- [December 26 implementation evidence](release-evidence/punctual-implementation-2026-12-26.md) covers scheduling, owner workflows and privacy checks.
- [December 12 CI maintenance](release-evidence/ci-maintenance-2026-12-12.md) covers the Node and Ruby setup actions and development tooling in PRs #42–44.
- [October 13 CI maintenance](release-evidence/ci-maintenance-2026-10-13.md): dependency audit repair, pre-merge checks and merge evidence.
- [October 28 CI maintenance](release-evidence/ci-maintenance-2026-10-28.md): advisory fixes, header accessibility and combined dependency PR validation.
- [1.0.10 release](release-evidence/release-1.0.10-2026-12-05.md) covers the December maintenance release, dependency audits and verification.
- [November 16 maintenance](release-evidence/ci-maintenance-2026-11-16.md) records the earlier Addressable update and local dependency checks.
- [1.0.9 deployment](release-evidence/release-1.0.9-2026-10-28.md): tested release source, read-only live verification and local cleanup.
- [1.0.8 deployment](release-evidence/release-1.0.8-2026-10-13.md): tested release source, production version, public assets and read-only availability verification.
- [Pre-1.0 history](history/pre-1.0.md): older implementation and acceptance records.

## Research and decisions

- [Platform reuse migration](platform-reuse-2026-09-14.md) covers the original source candidate and validation limits.
- [Phase 1 decisions](decisions/phase-1.md): agreed behaviour and editable defaults.
- [Original scheduler research](research/scheduler-research-and-scope.md): project comparisons and initial scope.
- The [Punctual comparison](research/punctual.md) reviews scheduling, privacy and owner workflows alongside [local daily-limit and time-label experiments](release-evidence/punctual-review-2026-12-26.md).
- The [Scheduler email inventory and Sendmate comparison](research/sendmate.md) covers brand identity, delivery, privacy and reuse of the pinned Platform packages.
- [Design and code reuse](research/design-reuse-notes.md): Pool/Store styling and shared-package references.
- [Proton and Protoxide](research/proton-integration-notes.md): feasibility research for a direct integration.
- [Location hours](research/location-hours.md): dated sources for the owner's initial venues.
- [Zoom joining investigation](research/zoom-start-investigation-2026-10-02.md): unresolved host/guest admission report, preview observation and provider-setting limitations.
- [Jev score variation](research/jev-stability-2026-12-26.md) compares identical requests, the pending and rescheduling checks and the scope of owner decisions.
- [Jev rescheduling email investigation](research/jev-rescheduled-email-2026-10-13.md): identical Spanish email inputs with differing judge scores and unchanged gate policy.

## Documentation ownership

Following Pool's structure, keep detailed maintainer guides here and use the root README as an entry point. Operations owns procedures; Forking owns installation/account setup; API owns route contracts; Quality owns validation and its limits; Security owns reporting and security boundaries. Link to those guides rather than duplicating their instructions.

Roadmap owns prospective work. Changelog records completed changes; Status and `release-evidence/` preserve dated verification. Keep original investigations in `research/` and older narrative records in `history/`. Historical evidence is not a statement that a setting or provider status is still current.

README, LICENSE, AGENTS and CHANGELOG remain at the repository root, as in Pool. Contribution, security and third-party notice guides live only here in `docs/`; there are no duplicate root pointer files. Component READMEs stay beside their code. Preserve links and heading anchors when moving material. These maintainer documents remain excluded from the public Jekyll build.
