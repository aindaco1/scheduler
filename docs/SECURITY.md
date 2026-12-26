# Security

Please report vulnerabilities privately through [GitHub's private vulnerability reporting](https://github.com/aindaco1/scheduler/security/advisories/new). Include the affected version, reproduction steps using synthetic data, and the expected impact. Do not post calendar contents, guest information, credentials, session cookies, or booking links in public issues.

Fork maintainers should enable private reporting under their repository's Security settings and replace the reporting URL above. There is no promised response-time SLA or independent security certification.

## Boundaries

- Each deployment is for one owner. Guests can book public meeting types and manage only the booking authorized by their high-entropy private link. This is not a shared multi-tenant SaaS.
- Owner sessions and one-time sign-in tokens are hashed and time-limited. **Sign out everywhere** also revokes outstanding links and OAuth state and removes queued login mail. Any message already handed to the provider can still arrive with an invalid link. Mutations enforce same-origin requests and authenticated owner or booking scope. Turnstile and per-IP limits protect booking and sign-in. New sign-in links share one additional three-per-15-minute owner limit across networks.
- Provider credentials, recoverable guest management tokens and queued email payloads use AES-GCM with the deployment’s `ENCRYPTION_KEY`. Follow the [encrypted-record rollout](OPERATIONS.md#encrypted-record-upgrades) to bind new values to their record. Legacy values remain readable with the original key. Guest booking records are private Durable Object data, not application-encrypted individually; Cloudflare's platform storage boundary still applies.
- Google Calendar owns event invitations; the durable queue reserves and reconciles operations before declaring success. Viewing an opening is not a reservation. Every confirmation/reschedule performs a fresh provider conflict read.
- Calendar browsing snapshots are bounded, owner-local memory with a 30-second maximum age, no stale-on-error fallback, and no persistence. Credentials, events, and guest data never enter CDN caches or browser storage. Raw event details are not returned to guests.
- HTML responses disallow intermediary transformations so zone-wide analytics/security-script injection cannot conflict with CSP. Explicit Turnstile remains active.
- The dashboard renders a new raster from decoded logo pixels before upload. The Worker independently filters PNG chunks and JPEG segments, checks the size and dimensions again, and stores only the filtered image. This removes container metadata. Visible details and information encoded in pixels remain. Existing and external logos are unchanged.
- Admin, management and API responses are private/no-store/no-transform with noindex, strict referrer policy and restrictive CSP. Only content-addressed public assets/logos have long cache lifetimes. Guest management has separate read/mutation rate limits; invalid reschedule targets are rejected before provider reads.
- Apple requests use validated HTTPS Apple CalDAV hosts and bounded redirects/bodies. XML entities and incomplete snapshots are rejected. The app reads iCloud only, but Apple's app-specific password itself grants broader access.
- Outbound requests do not automatically follow redirects, and deadlines cover response-body reads. JSON/iCloud parsing failures expose only bounded error classifications. Zoom refreshes cannot restore a removed or replaced credential.

The [1.0.1 engineering audit](release-evidence/security-audit-1.0.1-2026-09-10.md) records scope, seven resolved findings, synthetic reproductions, data inventory and exclusions. The [quality review](QUALITY.md) owns regression commands. Keep `npm run check` and `npm run audit:dependencies` green; the latter checks npm and locked Ruby dependencies. Do not weaken provider failure handling to improve apparent uptime.

Use the [recovery procedure](OPERATIONS.md#backup-and-recovery) before restoring storage. A restore can revive consumed tokens and queued messages; quarantine the restored state before reconnecting providers. The isolated drill verifies platform recovery, not possession of a separately backed-up production encryption key or an independent archival backup.
