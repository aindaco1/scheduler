# Scheduler 1.0.10 — December 5, 2026

## Release contents

The release includes dependency PRs #30 through #40 since v1.0.9. The December PRs update the Ruby setup action, the Worker and image tooling, Node types and tsdav. The combined branch includes all three original PR heads. The [changelog](../../CHANGELOG.md) lists the final versions. [PR #38](https://github.com/aindaco1/scheduler/pull/38) · [PR #39](https://github.com/aindaco1/scheduler/pull/39) · [PR #40](https://github.com/aindaco1/scheduler/pull/40)

All three December PR checks stopped at the npm audit. A scoped Miniflare override resolves both the test pool and Wrangler to ws 8.23.0. Once npm passed, the Ruby audit reported 14 advisories for Addressable 2.9.2. A conservative Bundler update changed that gem to 2.10.0. [ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) · [Addressable advisories](https://github.com/sporkmonger/addressable/security/advisories)

The upgrade uses the existing Durable Object namespace, schema and provider credentials. The package includes the same Dust Wave Platform and Jekyll Template revisions used in 1.0.9.

## Verification

- Local dependency installation resolves both Miniflare trees to ws 8.23.0. The npm audit and all 34 Ruby package checks passed.
- CI and deployment results are recorded after the release commit is built and deployed. The production deployment checked before rollout served Worker `b0851aa4-fd41-4fd3-aa29-8d419502ebdb` at 100%.
- Calendar writes, invitations, branded email delivery and recipient receipt require separate provider or recipient evidence. Fixture-based checks use synthetic data.
