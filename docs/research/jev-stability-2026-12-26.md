# Jev score variation · December 26, 2026

## Identical requests, different answers

I compared the three [dropdown focus evaluations](../release-evidence/focus-2026-12-26.md#english-pending-message) by case and question. All 74 serialized requests, the source and candidate hashes, the policy and the returned model (`jev-1.13.0`) matched. Of 100 questions, 55 had at least one change in the returned probabilities. Only one changed its leading choice and decision.

| English pending status | Pass | Fail | Uncertain | Margin | Result |
| --- | ---: | ---: | ---: | ---: | --- |
| [Branch](https://github.com/aindaco1/scheduler/actions/runs/51980351737) | 0.50 | 0.49 | 0.01 | 0.01 | Review |
| [Main](https://github.com/aindaco1/scheduler/actions/runs/51983394191) | 0.44 | 0.55 | 0.01 | 0.11 | Fail |
| [Independent main check](https://github.com/aindaco1/scheduler/actions/runs/51983933581) | 0.51 | 0.48 | 0.01 | 0.03 | Review |

The differences are already in the provider answers. Applying Scheduler’s unchanged 0.10 margin and exact owner decisions to the saved reports reproduced both accepted reviews and the blocking failure. The reports cannot tell us which provider implementation detail caused the variation. [TypeSafe](https://docs.typesafe.ai/confidence) explains how closely competing choices affect confidence. The [Cloudflare Jev interface](https://developers.cloudflare.com/ai/models/typesafe/jev/) documents no seed or temperature control.

A separate issue affected the [Spanish email review](../release-evidence/maintenance-2026-12-26.md#ci-review). The earlier policy bundled source file hashes with grading rules. Updating a source file changed every approval’s policy hash, even when the affected request was identical. Source checks now run independently of [review matching](../QUALITY.md#judge-policy-and-review).

## Validation

The [first trial](https://github.com/aindaco1/scheduler/actions/runs/51986670508) clarified the difference between a pending request and a completed booking, and between a completed move and a later deadline. All 40 controls and [ten independent bilingual examples](https://github.com/aindaco1/scheduler/blob/fa9e427ac66e5f74cefb53ed89cc9830bf174f1e/scripts/jev-held-out.mjs) were correct. The full English pending page still failed by 0.13 and the Spanish plain-text rescheduling email needed review at 0.03. The gate blocked the trial.

The [second trial](https://github.com/aindaco1/scheduler/actions/runs/51987211834) supplied the same synthetic booking context to faithful and flawed examples. All 100 regular questions passed without approvals. Two of [twelve additional examples](https://github.com/aindaco1/scheduler/blob/92566e819f6fa76e1e6c7c22724c982ff47c9955/scripts/jev-held-out.mjs) exposed a gap. The consistency question alone accepted a date and link with no status, in both languages. The separate progress question correctly rejected the regular missing-status controls. The additional checks blocked the trial.
