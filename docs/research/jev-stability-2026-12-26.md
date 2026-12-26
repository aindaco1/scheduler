# Jev score variation · December 26, 2026

## Identical requests, different answers

Across three [dropdown focus evaluations](../release-evidence/focus-2026-12-26.md#english-pending-message), all 74 serialized requests, the source and candidate hashes, the policy and the returned model (`jev-1.13.0`) matched. Of 100 questions, 55 had at least one change in the returned probabilities. Only one changed its leading choice and decision.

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

The [third trial](https://github.com/aindaco1/scheduler/actions/runs/51987687105) required explicit status in the candidate. All 34 rendered cases and [18 additional examples](https://github.com/aindaco1/scheduler/blob/bd7f0e815b2708b2b093a7aee471caef875f0c04/scripts/jev-held-out.mjs) passed, including the two omissions above. The English calibration example asking the guest to keep the page open while the calendar confirms the meeting received a review at 0.06. Controls cannot be approved, so the trial stayed blocked.

The [fourth trial](https://github.com/aindaco1/scheduler/actions/runs/51988097674) distinguished waiting for calendar confirmation from waiting for an unrelated action. All 40 controls and 34 rendered cases passed, covering 100 questions with no reviews or approvals. All [24 supplemental examples](https://github.com/aindaco1/scheduler/blob/35a35929506552431cef302a0dd8366161a1dc1b/scripts/jev-held-out.mjs) also passed. These included the previous 18 and six new cases covering instructions to wait, confirmed meetings awaiting a receipt and links with no status.

| Rendered question | Pass | Fail | Uncertain | Margin |
| --- | ---: | ---: | ---: | ---: |
| English pending consistency | 0.93 | 0.07 | 0.00 | 0.86 |
| Spanish pending consistency | 0.89 | 0.11 | 0.00 | 0.78 |
| Spanish plain-text rescheduling | 0.62 | 0.33 | 0.05 | 0.29 |

## Scope and limits

All 74 candidate hashes matched the original corpus. The new corpus, including the questions and comparison context, has SHA-256 `7b0a194404bb81717e0beb59d875a507ef555358003f6584352a811eaa112fed`. No trial changed the 0.10 margin, the model allowlist, the expected control labels or the guest-facing text.

The supplemental examples were separate development checks, frozen before each trial. The standard check still evaluates 100 questions with one attempt per case. It does not sample multiple answers, reuse an earlier verdict or discard an unfavorable answer. These observations do not guarantee identical future scores. A hard failure still requires investigation.
