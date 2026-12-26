# Scheduler maintenance · December 26, 2026

[PR 58](https://github.com/aindaco1/scheduler/pull/58) updated the owner, API, setup, quality and recovery guides. It moved earlier status entries into [release history](../history/release-notes-2026.md). The release tag and application source remain unchanged.

## Documentation and local checks

All 322 relative links in the 50 tracked Markdown files resolved, including 88 links to sections. The archived text and resolved link destinations matched the old status page. The dependency audits found no npm or Ruby advisories. The offline suite passed with 301 Worker tests, 8 localized pages, 356 message pairs, 40 responsive admin checks and 84 public checks. The production build and Wrangler dry run passed. Maintainer guides are excluded from the public site.

## CI review

[PR checks](https://github.com/aindaco1/scheduler/actions/runs/51929904016) passed. The first [main check](https://github.com/aindaco1/scheduler/actions/runs/51930212181) at `9427742036dda000a25dbadc9f78fe809bf1aca2` failed with one unresolved review. Jev authenticated and answered all 100 questions. The 16 calibration and 24 validation controls were correct. Of 34 rendered cases, 32 passed directly. The existing approval applied to the English pending screen. The Spanish rescheduling email required review.

The `email-rescheduled-es-text` request, source hashes, corpus, policy and model matched all four live checks for 1.0.12 and 1.0.13. Jev 1.13.0 scored the same request differently.

| Run | Pass | Fail | Uncertain | Margin | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| [Reader branch](https://github.com/aindaco1/scheduler/actions/runs/51926811557) | 0.56 | 0.39 | 0.05 | 0.17 | Pass |
| [Reader main](https://github.com/aindaco1/scheduler/actions/runs/51927166727) | 0.63 | 0.31 | 0.06 | 0.32 | Pass |
| [Writer branch](https://github.com/aindaco1/scheduler/actions/runs/51927999749) | 0.66 | 0.30 | 0.04 | 0.36 | Pass |
| [Writer main](https://github.com/aindaco1/scheduler/actions/runs/51928305989) | 0.58 | 0.38 | 0.04 | 0.20 | Pass |
| [Documentation main](https://github.com/aindaco1/scheduler/actions/runs/51930212181) | 0.52 | 0.43 | 0.05 | 0.09 | Review |

The [Spanish subject](../../worker/src/email.ts) says “Tu reunión se ha reprogramado” and the message gives the new time. The closing deadline applies to a later change. [Scheduler](../../worker/src/scheduler.ts) queues that notice after the required Google and Zoom changes succeed and the booking takes its new time. A rejected move does not send it.

The candidate and requirement match [October’s review](../research/jev-rescheduled-email-2026-10-13.md#owner-decision). The [December protocol change](https://github.com/aindaco1/scheduler/commit/3d64393) changed the policy digest, so that approval could not apply. The minimum margin stayed at 0.10. Request SHA-256 is `f4c6fd2013784353c36f7afd1fb314c70afe320f937d559b0f23d5a147875cfc` and policy SHA-256 is `6fa8ca270ccd5c24a4b423b8ee50edf5e09eb7a4547e161754792c0aa01bad0b`.

## Owner decision

On December 26 the project owner approved the exact Spanish plain-text rescheduling email for the `meaning` question under the current policy and `jev-1.13.0`. The [approval record](../../config/jev-reviews.json) retains the October candidate and requirement hashes. The [October decision](../research/jev-rescheduled-email-2026-10-13.md#owner-decision) remains part of the historical evidence.

Replaying the saved report with the December approval resolved the single outstanding review. The original run remains failed. A failed judgment, changed text, requirement, policy or model, or incomplete evidence still blocks release.

## Deployment

[PR 59](https://github.com/aindaco1/scheduler/pull/59) passed its [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51931408916) and [full branch run](https://github.com/aindaco1/scheduler/actions/runs/51931391258). [Trusted main](https://github.com/aindaco1/scheduler/actions/runs/51931702428) passed on `8084ef698bf8ace147413ad824c8ebd4e4dfcce9`. Each full run answered all 100 questions with 40 correct controls and zero blocking findings. The email, model, threshold and application source were unchanged.

At 10:03 UTC, Worker `d318db8a-0596-4c5f-af53-c8b417ae8c3a` served all traffic on the existing domain with `v1` writes. The namespace, ten secret bindings and remaining settings matched the previous deployment. The [1.0.12 reader](release-1.0.12-2026-12-26.md) remains the compatible rollback target.

Seventeen route checks passed, including both languages and four anonymous owner API rejections. The deployed SHA-256 hashes matched all 16 local assets. Two read-only availability requests returned HTTP 200 in 790 ms and 310 ms. No production calendar change, invitation or recipient check was initiated.

## Checkout cleanup

After deployment verification, the project cleanup removed build outputs, caches and test reports. Disposable CI downloads, local copies of published release archives and the isolated drill’s temporary credentials were removed. Historical release tags, the compatible reader and open dependency branches were preserved. Only branches with verified merged tips were deleted.

The local database, dependency installation, read-only preview and both submodule pins were preserved. A superseded documentation draft was archived privately with the diagnostic records. All 29 protected file hashes matched after cleanup, including the archived draft.
