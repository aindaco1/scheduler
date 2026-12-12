# CI and development tooling — December 12, 2026

The combined source at `5e1c75a` includes all three Dependabot commits on top of `29f445c`. The changes affect the Check workflow and development dependencies. Production dependencies, application code and both Dust Wave submodule pins are unchanged.

| Pull request | Update | GitHub Actions |
| --- | --- | --- |
| [#42](https://github.com/aindaco1/scheduler/pull/42) | ruby/setup-ruby 1.348.0 | [Passed](https://github.com/aindaco1/scheduler/actions/runs/48561346029) |
| [#43](https://github.com/aindaco1/scheduler/pull/43) | actions/setup-node 7.2.0 | [Passed](https://github.com/aindaco1/scheduler/actions/runs/48561359292) |
| [#44](https://github.com/aindaco1/scheduler/pull/44) | Playwright 1.65.2, Prettier 3.10.2 and Wrangler 4.171.1 | [Passed](https://github.com/aindaco1/scheduler/actions/runs/48561472199) |

Each individual PR passed the dependency audits and `npm run check:offline`. PR workflows skip live Jev. The [separate full check](https://github.com/aindaco1/scheduler/actions/runs/49027828526) uses the reviewed combined commit with both new setup actions, Node 24.22.1 and Ruby 3.3. The [Check workflow](../../.github/workflows/check.yml) also runs the full suite with Jev on pushes to main.

## Combined local checks

Both setup action revisions matched their upstream release tags. `actionlint`, `git diff --check` and `npm ci` passed. The dependency audits found no npm issues and no advisories across 34 locked Ruby packages. `npm ls` confirmed Vitest 4.1.12 and workerd 1.20260908.1 under the existing overrides.

On macOS with Node 24.22.1 and Ruby 3.0.0, `npm run check` passed the deterministic suite, including 268 Worker tests, Jekyll and fork builds, 327 paired translations, accessibility checks, 40 admin and 84 public layout cases, and Wrangler's dry run. The live Jev step attempted one request and recorded no answers. The command exited 2 with incomplete evidence.
