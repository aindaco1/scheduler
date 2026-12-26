# Browser implementation

Jekyll emits one localized shell for each public, management, and admin route.
`booking.ts`, `manage.ts`, and `admin.ts` own their page state. `slots.ts` is the
shared availability picker. Guest moves use the private link and owner moves
use the authenticated range route. Both submit the original ISO instant and
reuse a request ID for an unchanged retry. `common.ts` shares repeated-hour
formatting with [mail](../worker/src/time-label.ts) and owns escaped HTML,
branding, appearance, Turnstile and the shared API client adapter.

The owner picker uses the saved schedule zone. Manual entry also uses that zone
even if the device is elsewhere. Choose a repeated hour by offset in the picker.
A new time or message starts a new move request. Calendar diagnostics use saved
settings and report stale results separately from a paused page. See the
[owner endpoints](../docs/API.md#owner-booking-changes) for the server contract.

The browser uses the server's availability and booking decisions. It never
creates calendar events directly. Management credentials remain in the URL
fragment and use a bearer header for reads, including rescheduling availability.
Guest names, email addresses, topics, and management credentials are never put in
browser storage. Only appearance and the last admin tab are stored as browser preferences.

Bookings uses the saved history window. The Worker filters before the row limit and checks the end time again before accepting an owner change. The weekly editor keeps disabled intervals in memory until save so a toggle can be undone. Only active intervals are sent to the Worker.

The pinned Dust Wave admin-shell supplies API requests, accessible responsive
tabs, field help, dirty-button state, unsaved-change guards, and Turnstile sizing. The local
declarations describe the inspected exports; they add no second implementation.
The stylesheet imports the shared layout/stack mixins and keeps all scheduler
tokens and composition local. [The build](../scripts/build.mjs) compiles SCSS
directly with Sass 2 through the npm alias `sass-standalone`. Vite runs the
Worker tests and leaves its optional Sass 1 peer uninstalled. The shared mixin
import still emits Sass’s upstream deprecation notice.

## Verification

```sh
npm run build
npx playwright install chromium
node web/tests/browser.mjs
```

The browser test serves `_site` locally and intercepts every API and Turnstile
request. It exercises public booking, in-person location selection, rescheduling,
the change cutoff, terminal failure recovery, language navigation retaining the
selected meeting/time, admin optimistic settings saves, and the iCloud credential
form. Coverage includes owner moves in the Spanish mobile picker, repeated times,
the sign-out confirmation, connection diagnostics and logo uploads. It runs axe scans across the main flows, English/Spanish, light/dark,
desktop/mobile, checks narrow-screen overflow, and checks that private guest
details do not enter localStorage. Fixture screenshots are written under
`work/frontend/` for visual inspection.

These checks verify the browser against the API contract. They do not verify
live OAuth, Turnstile provider acceptance, calendar synchronization, invitations,
or recipient email delivery. Those are tracked in [release status](../docs/STATUS.md). See the [documentation index](../docs/README.md) for the API, quality and contribution guides.
