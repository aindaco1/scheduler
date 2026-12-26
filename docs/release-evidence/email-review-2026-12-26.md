# December 26, 2026 · Scheduler email review

[Comparison and inventory](../research/sendmate.md) · [Execution order](../ROADMAP.md#transactional-email-and-delivery) · [Release status](../STATUS.md)

Reviewed [Scheduler 13ed9c3](https://github.com/aindaco1/scheduler/tree/13ed9c327b3cacb2d3109e77cd6a9633ba59472f) with [Platform 0.84.0](https://github.com/aindaco1/dust-wave-platform/tree/9ff538c5c4067430036b713b6b414fda131a1822). These results describe the existing code. The proposed design has no production deployment.

## Local rendering

A temporary harness bundled the real [renderers](https://github.com/aindaco1/scheduler/blob/13ed9c327b3cacb2d3109e77cd6a9633ba59472f/worker/src/email.ts) and `defaultSettings` with esbuild, following [the existing Jev capture](https://github.com/aindaco1/scheduler/blob/13ed9c327b3cacb2d3109e77cd6a9633ba59472f/web/tests/jev.mjs#L306-L395). It used example domains, a distinct host and brand, a guest in Chicago and an owner in Denver, a 30-minute meeting at 17:00 UTC on January 14, 2027, a guest note, a change message and either a synthetic join URL or a venue with entry instructions. All page requests were blocked. No production messages or account data entered the harness.

- Render four guest kinds and the owner notification in English and Spanish for Meet, Zoom and in person. Add the single bilingual sign-in. All 31 outputs had subjects, HTML and text. The explicit HTML link destinations also appeared in text.
- Change only the brand name, primary color and logo URL. All 30 booking outputs stayed identical, including the subjects and both bodies. Sign-in takes only an address and link.
- Load each HTML body at 320 and 680 CSS pixels in Chromium under both system color preferences. All 124 renders fit their viewport. The booking layout kept its light background throughout. None had viewport metadata, and only sign-in lacked a language and main element. No images or external requests were observed.
- Repeat at 320 pixels with the original fixtures and a second pass using a 100-character host name, long URL or arrival text and unbroken 2,000-character notes. Doubling body and heading font sizes produced no horizontal page overflow in 62 checks. Removing all inline styles in a separate pass caused overflow in 30 of 62 checks. This deliberately extreme loss of styling models a fallback risk. It establishes no particular mail client's behavior.
- All six cancellation outputs included their old URL or venue address in **both** formats. Management links and arrival instructions were already absent. Across all 20 video messages, the URL was printed as text. An email app might create a link on its own.
- Sign-in text says the link can be used once. HTML mentions only the 15-minute expiry. Its link was the only action below a 44-pixel height in this browser.
- With `cancelHours` set to 0, 1, 24 and 720, the English and Spanish templates used the plural throughout. One hour produced “1 hours” and “1 horas”. Zero produced a literal zero-hour deadline. The [booking sidebar](https://github.com/aindaco1/scheduler/blob/13ed9c327b3cacb2d3109e77cd6a9633ba59472f/web/booking.ts#L97) also uses unconditional plurals. These are presentation findings.

## Local delivery and recovery

`npm test` passed 307 tests across 20 files. The pinned Worker Core email, Resend, outbox and request-validation suites passed 20 tests in total. Two additional temporary characterization tests used [the recovery fixtures](https://github.com/aindaco1/scheduler/blob/13ed9c327b3cacb2d3109e77cd6a9633ba59472f/worker/test/recovery.test.ts#L1-L180) with external connections disabled. These are observations of current behavior, separate from the committed suite.

1. Confirm a Meet booking with the mock event, cancel as the guest, let Google's mocked delete succeed and drain only the cancellation job. Both parts of the intercepted Resend request contained the original Meet URL. Neither contained the management path. This verifies inclusion in the outbound payload only. It says nothing about whether a cancelled conference can be entered.
2. Return a temporary error for the first guest confirmation. Take the resulting encrypted job with its first-attempt timestamp, disable its alarm and call `processEmail` on fresh copies with a fixed clock and a counting fetch stub. The fixture's meeting stays in the future. Compare with [Worker Core's boundary](../../shared/dust-wave-platform/packages/worker-core/src/outbox.js#L114-L132).

| Time relative to the first attempt | Scheduler mock requests | Platform window |
| --- | ---: | --- |
| 23 hours minus 1 ms | 1 | Open |
| Exactly 23 hours | 1 | Closed |
| 23 hours plus 1 ms | 0 | Closed |
| 24 hours | 0 | Closed |
| 1 ms before the saved timestamp | 1 | Closed |

[Scheduler](https://github.com/aindaco1/scheduler/blob/13ed9c327b3cacb2d3109e77cd6a9633ba59472f/worker/src/scheduler.ts#L1481-L1557) checks elapsed time with a strict greater-than comparison before asynchronous preparation. It checks token expiry and booking revision again before dispatch. The retry window lacks this final check. The exact cutoff remains inside [Resend's documented 24-hour window](https://resend.com/docs/dashboard/emails/idempotency-keys). No duplicate delivery was observed.

## Provider configuration and verification limits

- **Read-only** · Resend reported the documented `dustwave.xyz` domain verified and sending enabled, with both open and click tracking disabled. Public DNS returned DKIM and return-path SPF records and a root DMARC monitoring policy (`p=none`). No provider setting, DNS record or secret changed.
- **CI and deployment** · No CI, live Jev evaluation, build release or deployment for this review. No application, dependency or submodule change.
- **Receipt** · No sign-in requests, live bookings, invitations, test sends or mailbox access. Domain status cannot establish which headers arrived, TLS on a given delivery, forwarding, placement, client rendering or successful reply routing. The [September audit](../research/email-deliverability-audit.md#authentication-and-receipt) is historical evidence for an earlier message.
