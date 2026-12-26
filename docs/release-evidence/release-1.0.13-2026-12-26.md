# Scheduler 1.0.13 · December 26, 2026

[PR 56](https://github.com/aindaco1/scheduler/pull/56) merged at `14dad15f5e5ce91ee7f9b8f26b5b94af03023e0f`. Its tree matched the tested branch. The only runtime change from the [compatible reader](https://github.com/aindaco1/scheduler/releases/tag/v1.0.12) is `ENCRYPTION_WRITE_VERSION=v1`. The Worker source, dependency versions and both submodule pins stayed the same.

## Verification

- **Local** · `npm run check:offline` passed, including 301 Worker tests, the bilingual browser and accessibility checks, production build and Wrangler dry run. The local deployment login returned HTTP 401 for Jev on the reader. The live checks ran in trusted CI with the dedicated Workers AI credential.
- **CI** · [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51928030651), [trusted branch](https://github.com/aindaco1/scheduler/actions/runs/51927999749) and [trusted main](https://github.com/aindaco1/scheduler/actions/runs/51928305989) passed, including dependency audits. Both live runs matched the local source and corpus hashes. Jev 1.13.0 evaluated all 100 questions, with 16 calibration and 24 validation controls correct. Of 34 rendered cases, 33 passed directly and `browser-pending-en` used its existing exact-copy approval. There were no new approvals or blocking findings.
- **Deployed** · At 09:32 UTC, Worker `537c7a0d-42c8-4aa1-ab8f-83587302d66e` served 100% of production traffic with `v1` writes. The namespace, ten secret bindings and other settings matched the previous deployment. All 17 route checks passed, including English and Spanish pages and four anonymous owner API rejections. All 16 asset hashes matched the local build.
- **Providers and recipients** · Read-only availability returned HTTP 200 in 930 ms and 277 ms. No production booking, calendar change, invitation, sign-in email or recipient test was initiated. Encryption writes were exercised with synthetic records. No private production records were inspected.

## Rollback and recovery

Before activation, 1.0.12 served all traffic with legacy writes. The [isolated recovery drill](https://github.com/aindaco1/scheduler/blob/v1.0.13/docs/release-evidence/release-1.0.12-2026-12-26.md) verified mixed formats across six SQL tables, KV, the alarm, quarantine and cleanup.

Rollback requires 1.0.12 (Worker `264a7868-f4c7-4970-8566-029f7d7dbff2`) or a later compatible reader. Preserve the encryption key and namespace. Legacy records stay readable in place and adopt the new format on subsequent writes. No bulk rewrite ran. See [encrypted record upgrades](https://github.com/aindaco1/scheduler/blob/v1.0.13/docs/OPERATIONS.md#encrypted-record-upgrades).

## Release package

The [release](https://github.com/aindaco1/scheduler/releases/tag/v1.0.13) includes `scheduler-1.0.13.tar.gz` and its SHA-256 checksum, `8f148481cf59cb1610b0d91b2d05092499a8f3fabcc359fc9bd04626232f7f6d`. The extracted archive passed the tag and submodule checks, `npm ci`, `bundle check`, the production build and quality checks.
