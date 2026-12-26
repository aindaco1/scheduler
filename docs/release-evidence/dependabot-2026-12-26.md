# Dependabot verification — December 26, 2026

[PR 61](https://github.com/aindaco1/scheduler/pull/61) integrated [tooling PR 53](https://github.com/aindaco1/scheduler/pull/53) and [SAX PR 54](https://github.com/aindaco1/scheduler/pull/54) on current main. Both original heads are ancestors of the deployed commit.

## Compatibility

- Vite 8.4.5 accepts Sass 1 as an optional peer. A clean install of Sass 2 succeeded but `npm ls --all` flagged an invalid peer. The build imports Sass 2.2.0 through the `sass-standalone` npm alias. CI checks the dependency tree after installation.
- SAX 2.0.0 includes its own types and runs on Scheduler’s supported Node versions. Removed the old type package. The separate parser used by `xml-js` retains its compatible SAX 1 dependency. New tests reject undeclared namespace prefixes, mismatched tags and incomplete trailing markup in calendar responses.

## Local checks

- Clean install, dependency tree, npm and Ruby audits, workflow lint and `npm run check:offline` passed. The 304 Worker tests included the malformed response cases.
- The browser checks covered 40 admin and 84 public layout scenarios, both languages, keyboard operation and accessibility scans. All 16 asset hashes matched a build of `cb62df8`.
- The Wrangler dry run reported 328.19 KiB compressed. Live Jev checks ran in trusted CI.

## CI

[PR checks](https://github.com/aindaco1/scheduler/actions/runs/51968680273) and [trusted branch checks](https://github.com/aindaco1/scheduler/actions/runs/51968652855) passed for `ff2fa0b`. [Main checks](https://github.com/aindaco1/scheduler/actions/runs/51969101317) passed on the identical merged tree. Both trusted runs completed all 100 Jev questions with zero blocking findings. Review policy and approvals were unchanged.

## Deployment

Cloudflare created Worker version `505807bd-def7-40c8-a4a2-edd05a17e1e9` at 15:39 UTC from [247d5ea](https://github.com/aindaco1/scheduler/commit/247d5eae583bd0a27eec6313b45406bef10c0b33). It served 100% of traffic with the original Durable Object namespace and `v1` writes. The [reader requirement](../OPERATIONS.md#encrypted-record-upgrades) still applies.

At 15:40 UTC all 17 route checks passed, including English and Spanish pages and four unauthenticated owner requests that returned HTTP 401 with `no-store`. All 16 deployed assets matched the verified build.

## Providers and recipients

Two sequential availability reads returned HTTP 200 in 913 ms and 525 ms. These samples verify the public read path only. No live calendar writes, invitations, email delivery or recipient checks were attempted. See [release status](../STATUS.md) for remaining acceptance work.
