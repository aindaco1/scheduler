# Scheduler 1.0.12 · December 26, 2026

[PR 55](https://github.com/aindaco1/scheduler/pull/55) merged the [six Scheduler improvements](punctual-implementation-2026-12-26.md) at `e2e1a950e1351faedc08ef0c961ebfb8f0d48b85`. The merge tree was identical to the reviewed branch.

## Verification

- **Local** · All 301 Worker tests, deterministic browser and accessibility checks, build and audits passed. The local Wrangler identity can deploy but its Jev request returned 401. The deployment token was never copied to GitHub.
- **CI** · [PR checks](https://github.com/aindaco1/scheduler/actions/runs/51926837542), [trusted branch](https://github.com/aindaco1/scheduler/actions/runs/51926811557) and [trusted main](https://github.com/aindaco1/scheduler/actions/runs/51927166727) passed. Both live runs used the dedicated repository credential. Both source and corpus hashes matched the local capture. Jev 1.13.0 judged all 100 questions, with 16 calibration and 24 validation controls correct, 33 rendered passes and one existing exact-copy approval for `browser-pending-en`. No blocking findings, new approvals or policy changes.
- **Deployed** · At 09:23 UTC Cloudflare served Worker `264a7868-f4c7-4970-8566-029f7d7dbff2` at 100%. It reads both ciphertext formats, writes legacy records and retains the namespace, ten secret bindings and site configuration. Seventeen route checks passed, including both languages and anonymous owner access rejection. All 16 deployed build assets matched local SHA-256 hashes.
- **Providers** · Two read-only availability checks returned HTTP 200 in 806 ms and 466 ms. No provider writes, invitations, email deliveries or recipient acceptance were tested.

## Recovery and rollback

After reader deployment, a disposable Worker with a new namespace and synthetic secrets rehearsed Cloudflare bookmark recovery. The restored six-table SQL digest, KV and alarm matched the original. Synthetic credentials, a management link and a versioned held message decrypted successfully. An undo bookmark was returned. Quarantine paused bookings and left zero sessions, no alarm and no runnable jobs. The disposable Worker was deleted at completion. Production storage stayed untouched by the drill.

Keep this Worker as the rollback target once [bound writes](../OPERATIONS.md#encrypted-record-upgrades) are enabled. Retain the original key and namespace. See the [release package](https://github.com/aindaco1/scheduler/releases/tag/v1.0.12) for the verified checkout and checksum. The extracted archive passed the tag and submodule checks, `npm ci`, `bundle check`, the production build and quality gates. The SHA-256 of `scheduler-1.0.12.tar.gz` is `7156324bd87a8afeb386cc5a9447705007c82fca685b84b00f2ce7f4b2a54606`.
