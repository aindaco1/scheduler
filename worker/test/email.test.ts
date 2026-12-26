import { repeatedOffset } from "../src/time-label";
import { describe, expect, it } from "vitest";
import { adminBookingEmail, bookingEmail, loginEmail } from "../src/email";
import { defaultSettings, type Booking } from "../src/model";

const booking: Booking = {
  id: "11111111-2222-4333-8444-555555555555",
  requestId: "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee",
  typeId: "conversation",
  typeName: "A conversation",
  mode: "meet",
  locationId: "",
  location: "Google Meet",
  start: Date.parse("2026-09-12T16:00:00Z"),
  end: Date.parse("2026-09-12T16:30:00Z"),
  gap: 15,
  name: "Fixture guest",
  email: "guest@example.test",
  topic: "",
  locale: "en",
  timezone: "America/Denver",
  status: "confirmed",
  created: 0,
  updated: 0,
  managementHash: "fixture-hash",
  revision: 2,
};
const settings = defaultSettings();

it.each(["", " Scheduler ", "Studio <A> & B"])(
  "uses the saved brand safely across all mail with branding %j",
  (name) => {
    const branded = {
      ...settings,
      brand: {
        ...settings.brand,
        name,
        logoUrl: "https://image.example/logo.png",
      },
    };
    const origin = "https://scheduler.example";
    const mails = [
      ...(["confirmed", "rescheduled", "cancelled", "reminder"] as const).map(
        (kind) => bookingEmail(booking, branded, origin, "fixture", kind),
      ),
      adminBookingEmail(booking, branded, origin, "owner@example.test"),
      loginEmail("owner@example.test", origin + "/admin/#login=fixture", name),
    ];
    for (const { html, text } of mails) {
      expect(text.split("\n")[0]).toBe(
        name.startsWith("Studio") ? "Studio <A> & B · Scheduler" : "Scheduler",
      );
      expect(html).toContain(
        name.startsWith("Studio") ? "Studio &lt;A&gt; &amp; B" : "Scheduler",
      );
      expect(html).not.toMatch(
        /<A>|Scheduler · Scheduler|image\.example|<img|@import|url\(/i,
      );
      expect(html).toContain("prefers-color-scheme:dark");
      expect(html).toContain('name="viewport"');
      expect(html.split("<main")[0]).not.toMatch(
        /guest@|fixture|login=|token=|<A>/,
      );
    }
  },
);

it("includes both sign-in limits and the unexpected request guidance in both parts", () => {
  const url = "https://scheduler.example/admin/#login=fixture";
  const mail = loginEmail("owner@example.test", url);
  for (const part of [mail.html, mail.text]) {
    for (const phrase of [
      url,
      "15 minutes",
      "used once",
      "ignore this email",
      "15 minutos",
      "una vez",
      "ignora este correo",
    ])
      expect(part).toContain(phrase);
  }
});

it.each(["en", "es"] as const)(
  "keeps a %s cancellation free of old directions and actions",
  (locale) => {
    for (const joinUrl of [
      "",
      "https://meet.google.com/old-room",
      "https://us02web.zoom.us/j/123",
    ]) {
      const email = bookingEmail(
        {
          ...booking,
          locale,
          joinUrl,
          location: "Old address",
          locationInstructions: "Old instructions",
          changeMessage: "Host note",
        },
        settings,
        "https://scheduler.example",
        "guest-token",
        "cancelled",
      );
      for (const part of [email.html, email.text]) {
        expect(part).not.toMatch(
          /Old address|Old instructions|guest-token|\/manage\/|old-room|zoom\.us|href=/,
        );
        expect(part).toContain("Host note");
        expect(part).toContain("America/Denver");
        expect(part).toContain(booking.typeName);
      }
    }
  },
);

it.each([
  [0, "before the meeting starts", "antes de que comience"],
  [1, "1 hour before", "1 hora antes"],
  [24, "24 hours before", "24 horas antes"],
  [720, "720 hours before", "720 horas antes"],
] as const)(
  "states the %i-hour change policy in both formats",
  (cancelHours, en, es) => {
    for (const locale of ["en", "es"] as const)
      for (const kind of ["confirmed", "rescheduled", "reminder"] as const) {
        const email = bookingEmail(
          { ...booking, locale },
          { ...settings, cancelHours },
          "https://scheduler.example",
          "fixture",
          kind,
        );
        for (const part of [email.html, email.text])
          expect(part).toContain(locale === "es" ? es : en);
      }
  },
);

describe("Repeated time labels", () => {
  it.each([
    ["America/Denver", "2026-11-01T07:00Z", " UTC-06:00"],
    ["America/Denver", "2026-11-01T08:00Z", " UTC-07:00"],
    ["Australia/Lord_Howe", "2026-04-04T14:45Z", " UTC+11:00"],
    ["Australia/Lord_Howe", "2026-04-04T15:15Z", " UTC+10:30"],
    ["Pacific/Chatham", "2026-04-04T13:30Z", " UTC+13:45"],
    ["Pacific/Chatham", "2026-04-04T14:30Z", " UTC+12:45"],
    ["America/Denver", "2026-03-08T09:00Z", ""],
    ["Asia/Kolkata", "2026-11-01T08:00Z", ""],
  ])("formats %s at %s", (zone, start, suffix) => {
    expect(repeatedOffset(start, zone)).toBe(suffix);
  });
  it.each(["en", "es"] as const)(
    "keeps the later instant in %s mail",
    (locale) => {
      const start = Date.parse("2026-11-01T08:00Z");
      const b = { ...booking, locale, start, end: start + 1800000 };
      for (const email of [
        adminBookingEmail(
          b,
          settings,
          "https://scheduler.example",
          "owner@example.test",
        ),
        bookingEmail(
          b,
          settings,
          "https://scheduler.example",
          "fixture",
          "rescheduled",
        ),
      ]) {
        expect(email.text).toContain("UTC-07:00");
        expect(email.html).toContain("UTC-07:00");
      }
    },
  );
});

describe("Admin booking notification", () => {
  it.each(["en", "es"] as const)(
    "uses the admin recipient, owner timezone and authenticated dashboard in %s",
    (locale) => {
      const email = adminBookingEmail(
        {
          ...booking,
          locale,
          timezone: "Asia/Tokyo",
          name: "<Guest & name>",
          topic: '<script>alert("x")</script>\nSecond line',
          managementToken: "private-guest-token",
        },
        { ...settings, timezone: "America/Denver" },
        "https://scheduler.example",
        "admin@example.test",
      );
      expect(email.to).toBe("admin@example.test");
      expect(email.reply_to).toBe(booking.email);
      expect(email.text).toContain("America/Denver");
      expect(email.text).toMatch(/10:00/);
      expect(email.text).not.toContain("Asia/Tokyo");
      expect(email.text).toContain(booking.email);
      expect(email.text).toContain('<script>alert("x")</script>\nSecond line');
      expect(email.html).toContain("&lt;Guest &amp; name&gt;");
      expect(email.html).toContain(
        "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;<br>Second line",
      );
      expect(email.html).not.toContain("<script>");
      expect(email.html).toContain(
        `href="https://scheduler.example${locale === "es" ? "/es" : ""}/admin/"`,
      );
      expect(email.subject).toContain(
        locale === "es" ? "Nueva reserva confirmada" : "New booking confirmed",
      );
      expect(JSON.stringify(email)).not.toMatch(
        /private-guest-token|\/manage\/|token=/,
      );
    },
  );

  it.each(["meet", "zoom", "in-person"] as const)(
    "includes the %s meeting destination and omits an empty guest note",
    (mode) => {
      const joinUrl =
        mode === "in-person"
          ? undefined
          : mode === "meet"
            ? "https://meet.google.com/fixture-room"
            : "https://zoom.us/j/123";
      const email = adminBookingEmail(
        { ...booking, mode, location: "Fixture studio", joinUrl },
        settings,
        "https://scheduler.example",
        "admin@example.test",
      );
      expect(email.text).toContain(joinUrl || "Fixture studio");
      expect(email.html).toContain(joinUrl || "Fixture studio");
      expect(email.text).not.toContain("Guest note");
      expect(email.html).not.toContain("Guest note");
    },
  );
});
it.each([
  ["meet", "https://meet.google.com/abc-defg-hij"],
  ["zoom", "https://us02web.zoom.us/j/123?pwd=sample%2Bvalue&lang=es"],
  ["zoom", "https://studio.zoom.us/my/conversation"],
  ["zoom", "https://zoomgov.com/j/123"],
] as const)(
  "links directly to the original %s destination in each locale",
  (mode, joinUrl) => {
    for (const locale of ["en", "es"] as const) {
      const b = { ...booking, mode, locale, joinUrl };
      const origin = "https://scheduler.example";
      for (const email of [
        adminBookingEmail(b, settings, origin, "owner@example.test"),
        ...(["confirmed", "reminder", "rescheduled"] as const).map((kind) =>
          bookingEmail(b, settings, origin, "fixture", kind),
        ),
      ]) {
        expect(email.text).toContain(joinUrl);
        expect(email.html).toContain(
          `href="${joinUrl.replaceAll("&", "&amp;")}"`,
        );
        expect(email.html).toContain(
          locale === "es" ? "Unirse por " : "Join via ",
        );
      }
    }
  },
);

it.each([
  "",
  "http://zoom.us/j/123",
  "https://zoom.us.example/j/123",
  "https://user@zoom.us/j/123",
  "https://zoom.us:8080/j/123",
  "https://zoom.us/signin",
  "https://meet.google.com/abc-defg-hij",
])(
  "keeps private details available without an unsupported Zoom link",
  (joinUrl) => {
    const email = bookingEmail(
      {
        ...booking,
        mode: "zoom",
        joinUrl,
        changeMessage: "https://notes.example",
      },
      settings,
      "https://scheduler.example",
      "private-token",
      "rescheduled",
    );
    expect(email.html.match(/href=/g)).toHaveLength(1);
    expect(email.html).toContain("/manage/#id=");
    expect(email.html).toContain("private-token");
    if (joinUrl)
      for (const part of [email.html, email.text])
        expect(part).not.toContain(joinUrl);
  },
);

const note =
  'Sorry about the change <script>alert("x")</script>.\nThank you & see you soon!';
const render = (
  kind: Parameters<typeof bookingEmail>[4],
  message?: string,
  locale: Booking["locale"] = "en",
) =>
  bookingEmail(
    { ...booking, locale, changeMessage: message },
    settings,
    "https://scheduler.example",
    "fixture-token",
    kind,
  );

describe("Owner change messages in booking emails", () => {
  it.each(["en", "es"] as const)(
    "includes the original note with escaped markup and preserved lines in %s",
    (locale) => {
      for (const kind of ["cancelled", "rescheduled"] as const) {
        const email = render(kind, note, locale);
        expect(email.text).toContain(note);
        expect(email.text).toContain(
          `${locale === "es" ? "Mensaje de" : "Message from"} ${settings.name}:`,
        );
        expect(email.html).toContain(
          "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;.<br>Thank you &amp; see you soon!",
        );
        expect(email.html).not.toContain("<script>");
        expect(email.subject).toBe(render(kind, undefined, locale).subject);
      }
    },
  );
  it.each(["confirmed", "reminder"] as const)(
    "does not repeat a change message in %s mail",
    (kind) => {
      expect(render(kind, note)).toEqual(render(kind));
    },
  );
  it.each(["cancelled", "rescheduled"] as const)(
    "keeps %s mail unchanged when the note is blank",
    (kind) => {
      expect(render(kind, "  \n  ")).toEqual(render(kind));
    },
  );
});

it.each(["en", "es"] as const)(
  "keeps entry instructions separate and safely rendered in %s booking emails",
  (locale) => {
    const instructions = "Use the side door <do not knock>.\nAsk for A & B.";
    for (const kind of ["confirmed", "rescheduled", "reminder"] as const) {
      const email = bookingEmail(
        {
          ...booking,
          locale,
          topic: "Guest wants to discuss their project",
          locationInstructions: instructions,
        },
        settings,
        "https://scheduler.example",
        "token",
        kind,
      );
      expect(email.text).toContain(instructions);
      expect(email.text).toContain(
        locale === "es" ? "Instrucciones de llegada:" : "Arrival instructions:",
      );
      expect(email.html).toContain(
        "&lt;do not knock&gt;.<br>Ask for A &amp; B.",
      );
      expect(email.html).not.toContain("<do not knock>");
    }
  },
);
