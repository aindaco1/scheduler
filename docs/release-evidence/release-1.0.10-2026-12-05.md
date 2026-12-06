# Scheduler 1.0.10 — December 5, 2026

## Release contents

The release includes dependency PRs #30 through #40 since v1.0.9. The December PRs update the Ruby setup action, the Worker and image tooling, Node types and tsdav. The combined branch includes all three original PR heads. The [changelog](https://github.com/aindaco1/scheduler/blob/v1.0.10/CHANGELOG.md) lists the final versions. [PR #38](https://github.com/aindaco1/scheduler/pull/38) · [PR #39](https://github.com/aindaco1/scheduler/pull/39) · [PR #40](https://github.com/aindaco1/scheduler/pull/40)

All three December PR checks stopped at the npm audit. A scoped Miniflare override resolves both the test pool and Wrangler to ws 8.23.0. Once npm passed, the Ruby audit reported 14 advisories for Addressable 2.9.2. A conservative Bundler update changed that gem to 2.10.0. [ws advisory](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) · [Addressable advisories](https://github.com/sporkmonger/addressable/security/advisories)

The upgrade uses the existing Durable Object namespace, schema and provider credentials. The package includes the same Dust Wave Platform and Jekyll Template revisions used in 1.0.9.

## Verification

- **Local.** Node 24.22.0 and Ruby 3.0.0 passed the deterministic stages of `npm run check`, including 268 Worker tests, the Jekyll build, fork setup, 327 paired translations, 40 admin and 84 public responsive cases, accessibility checks and a Wrangler dry run. Both Miniflare trees resolved to ws 8.23.0. The dependency audits reported zero npm findings and zero findings across 34 Ruby packages. The subsequent local live Jev request returned an incomplete evaluation with no answers. The command exited 2.
- **GitHub Actions.** The combined branch passed PR CI. Trusted main then passed the full check on release commit `9766212ba07cdf62e7188126fb61b08aa3ee5749` with Node 24.22.1 and Ruby 3.3. Live Jev passed all 16 calibration and 24 validation controls. The rendered cases yielded 33 passes, one existing approved review and zero blocking findings. [PR check](https://github.com/aindaco1/scheduler/actions/runs/47612574353) · [Full release check](https://github.com/aindaco1/scheduler/actions/runs/47612827789)
- **Deployment.** At 10:26 p.m. Mountain time on December 5 (05:26 UTC December 6), Cloudflare routed 100% of production traffic to Worker `b15ec20c-ed51-48c5-8b00-4f02502341d5`. The version carries the release tag and source SHA. All 18 bindings matched the previous version, including the Durable Object binding and ten secret bindings. The public configuration fingerprint also matched before and after deployment. The previous Worker was `b0851aa4-fd41-4fd3-aa29-8d419502ebdb`.
- **Live site and calendar reads.** Between 05:26:34 and 05:26:40 UTC, all 24 GET route checks passed, including English and Spanish public, admin and management pages, health, redirects and anonymous access boundaries. All 15 public assets matched their local SHA-256 hashes. Five availability queries covering both video meeting types and all three in-person locations returned HTTP 200. Each returned distinct, in-range slots.
- **Provider writes and recipient acceptance.** The release checks made no live booking, calendar or Zoom mutation and sent no invitation or email. Actual write-side provider behavior, admin notification delivery and recipient receipt were not retested.

## Release package

The annotated tag `v1.0.10` points to the exact commit tested by trusted CI and deployed to Cloudflare. The archive contains a clean shallow checkout of that tag and each pinned submodule from its public upstream. A separate extraction passed Git integrity checks on all three repositories and resolved the tag to the deployed commit. From that extraction, `npm ci`, `bundle install` and the entire `npm run check:offline` suite passed. All 27 generated site files matched the build used for deployment byte for byte.

| Repository | Packaged revision |
| --- | --- |
| Scheduler | `9766212ba07cdf62e7188126fb61b08aa3ee5749` |
| Dust Wave Platform | `816da7b52ed346025f5bbe3a7a420e9ad7c4a815` |
| Dust Wave Jekyll Template | `351281a5aec60fa85653a3d23391e66fb860aae6` |

The SHA-256 for `scheduler-1.0.10.tar.gz` is `8adf8f84cd823035c9c9d43eb51c1f4659cef21c0c26d83449b3f9095fd1ba8e`. The [GitHub release](https://github.com/aindaco1/scheduler/releases/tag/v1.0.10) provides the complete checkout and this post-deployment record.
