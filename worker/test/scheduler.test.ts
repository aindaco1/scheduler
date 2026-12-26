import { fetchMock } from "./fetch-fixtures";
import { beforeEach, afterEach, describe, it, expect, vi } from "vitest";
import {
  env,
  SELF,
  runInDurableObject,
  runDurableObjectAlarm,
} from "cloudflare:test";
import { defaultSettings, type Booking } from "../src/model";
import { sha256Hex } from "../src/security";
import {
  busyReport,
  calendarUrl,
  credentials,
  mockReport,
  multistatus,
} from "./icloud-fixtures";

type Stub = ReturnType<typeof env.SCHEDULER.getByName>;
const fixtureStubs = new Set<Stub>();

beforeEach(() => {
  fetchMock.activate();
  fetchMock.disableNetConnect();
});
afterEach(async () => {
  // Pending fixture jobs must not wake under another test's global fetch spy.
  // Keep this test's provider mocks installed until all of its work is disarmed.
  for (const stub of fixtureStubs)
    await runInDurableObject(stub, async (_instance, state) => {
      // HTTP tests share the test owner's Durable Object across cases.
      for (const table of ["jobs", "tokens", "bookings", "limits"])
        state.storage.sql.exec(`DELETE FROM ${table}`);
      await state.storage.deleteAlarm();
    });
  fixtureStubs.clear();
  vi.restoreAllMocks();
  fetchMock.deactivate();
});
const expectRpc = (promise: PromiseLike<unknown>) =>
  expect(Promise.resolve(promise));
const origin = "https://scheduler.example";
function startTime() {
  const date = new Date(Date.now() + 3 * 86400_000);
  date.setUTCHours(12, 0, 0, 0);
  return date.getTime();
}
function mockReads(events: object[] = []) {
  fetchMock
    .get("https://oauth2.googleapis.com")
    .intercept({ path: "/token", method: "POST" })
    .reply(200, { access_token: "access" })
    .persist();
  fetchMock
    .get("https://www.googleapis.com")
    .intercept({ path: (p) => p.includes("/events?"), method: "GET" })
    .reply(200, { items: events, timeZone: "UTC" })
    .persist();
}
async function setup(name = crypto.randomUUID()) {
  const stub = env.SCHEDULER.getByName(name);
  fixtureStubs.add(stub);
  await stub.putConnection("google", {
    refreshToken: "refresh",
    email: "owner@example.com",
    accountId: "google-owner",
  });
  await runInDurableObject(stub, (_instance, state) => {
    const s = defaultSettings();
    s.enabled = true;
    s.timezone = "UTC";
    s.requireIcloud = false;
    s.hours = [0, 1, 2, 3, 4, 5, 6].map((day) => ({
      day,
      start: "00:00",
      end: "24:00",
    }));
    state.storage.sql.exec(
      "UPDATE config SET value=? WHERE key='settings'",
      JSON.stringify({ settings: s, revision: 7 }),
    );
  });
  return stub;
}
function input(start = startTime(), requestId = crypto.randomUUID()) {
  return {
    requestId,
    typeId: "conversation",
    locationId: "",
    start: new Date(start).toISOString(),
    name: "Guest",
    email: "guest@example.com",
    topic: "Discuss project",
    locale: "en",
    timezone: "UTC",
    turnstile: "valid",
  };
}

async function enableIcloud(stub: Stub) {
  await stub.putConnection("icloud", credentials);
  await runInDurableObject(stub, (_instance, state) => {
    const row = JSON.parse(
      state.storage.sql
        .exec<{ value: string }>(
          "SELECT value FROM config WHERE key='settings'",
        )
        .one().value,
    );
    row.settings.enabled = true;
    row.settings.requireIcloud = true;
    row.settings.icloudCalendars = [calendarUrl];
    state.storage.sql.exec(
      "UPDATE config SET value=? WHERE key='settings'",
      JSON.stringify(row),
    );
  });
}

describe("private setup diagnostics", () => {
  it("shows missing connections without publishing the checklist", async () => {
    const stub = env.SCHEDULER.getByName(crypto.randomUUID());
    expect(await stub.connections(true)).toMatchObject({
      ready: false,
      issues: expect.arrayContaining([
        "google_not_connected",
        "icloud_not_connected",
      ]),
      lastVerified: null,
      checkStale: false,
      heldMail: 0,
      mailIssues: [],
    });
    const config = await stub.publicConfig();
    expect(config.ready).toBe(false);
    expect(JSON.stringify(config)).not.toMatch(
      /issues|mailIssues|heldMail|lastVerified|checkStale/,
    );
  });
  it("keeps a successful read through a pause, invalidates changed calendars and preserves offline edits", async () => {
    mockReads();
    let status = 200;
    fetchMock
      .get("https://www.googleapis.com")
      .intercept({ path: (p) => p.includes("/calendarList?"), method: "GET" })
      .reply(() => ({ statusCode: status, data: { items: [] } }))
      .persist();
    const stub = await setup();
    expect((await stub.connections()).lastVerified).toBeNull();
    const first = await stub.connections(true);
    expect(first).toMatchObject({
      lastVerified: expect.any(Number),
      ready: true,
      checkStale: false,
    });
    let { settings, revision } = await stub.getSettings();
    settings.enabled = false;
    await stub.updateSettings(settings, revision++);
    expect(await stub.connections()).toMatchObject({
      lastVerified: first.lastVerified,
      ready: true,
    });
    expect((await stub.publicConfig()).ready).toBe(false);
    status = 503;
    settings.googleCalendars.push("travel");
    await stub.updateSettings(settings, revision++);
    expect(await stub.connections(true)).toMatchObject({
      lastVerified: null,
      checkStale: true,
      ready: false,
      issues: ["google_unavailable"],
    });
    expect((await stub.getSettings()).settings.googleCalendars).toEqual([
      "primary",
      "travel",
    ]);
    status = 200;
    expect(await stub.connections(true)).toMatchObject({
      ready: true,
      checkStale: false,
      lastVerified: expect.any(Number),
    });
    await stub.disconnect("google");
    expect(await stub.connections()).toMatchObject({
      ready: false,
      checkStale: true,
      lastVerified: null,
    });
  });
  it("cannot stamp changed settings with an earlier provider response", async () => {
    const stub = await setup();
    await runInDurableObject(stub, async (instance, state) => {
      vi.stubGlobal("fetch", async (url: string) => {
        if (String(url).includes("oauth2.googleapis.com"))
          return Response.json({ access_token: "fixture", expires_in: 3600 });
        if (String(url).includes("/calendarList?"))
          return Response.json({ items: [] });
        const { settings, revision } = instance.getSettings();
        settings.enabled = false;
        settings.googleCalendars.push("other");
        await instance.updateSettings(settings, revision);
        return Response.json({ items: [] });
      });
      await expect(instance.connections(true)).rejects.toThrow(
        "settings_changed",
      );
      expect(
        state.storage.sql
          .exec("SELECT key FROM config WHERE key='lastConflictRead'")
          .toArray(),
      ).toEqual([]);
    });
  });
  it("bounds the private held count and treats historical checks as stale", async () => {
    const stub = env.SCHEDULER.getByName(crypto.randomUUID());
    await runInDurableObject(stub, (_, state) => {
      const { sql } = state.storage;
      sql.exec(
        "INSERT INTO config VALUES('lastVerified',?)",
        JSON.stringify(Date.now()),
      );
      for (let i = 0; i < 101; i++)
        sql.exec(
          "INSERT INTO jobs VALUES(?,0,0,?)",
          "held-" + i,
          JSON.stringify({ kind: "email", terminal: true }),
        );
    });
    expect(await stub.connections()).toMatchObject({
      heldMail: 100,
      mailIssues: [{ audience: "unknown", reason: "unknown", count: 100 }],
      lastVerified: null,
      checkStale: true,
    });
  });
  it("excludes scheduled messages and separates expired, superseded and legacy jobs without exposing recipients", async () => {
    const stub = env.SCHEDULER.getByName(crypto.randomUUID());
    await runInDurableObject(stub, (_, state) => {
      const { sql } = state.storage;
      const add = (id: string, values: object) =>
        sql.exec(
          "INSERT INTO jobs VALUES(?,0,0,?)",
          id,
          JSON.stringify({
            kind: "email",
            terminal: true,
            payload: "private fixture",
            sender: "owner@example.test",
            ...values,
          }),
        );
      add("login:expired", { expires: Date.now() - 1 });
      add("login:consumed", { expires: Date.now() + 60000 });
      add("guest-reminder", {
        mailKind: "reminder",
        terminal: false,
        attempts: 0,
      });
      add("earlier-booking", {
        mailKind: "confirmed",
        bookingId: "missing",
        revision: 1,
      });
      add("owner-mail", {
        mailKind: "admin_confirmed",
        holdReason: "unexpected metadata",
      });
      add("retry", { mailKind: "rescheduled", terminal: false, attempts: 2 });
      add("other", { kind: "booking", attempts: 2 });
    });
    const { heldMail, mailIssues } = await stub.connections();
    expect(heldMail).toBe(4);
    expect(mailIssues).toEqual([
      { audience: "login", reason: "expired", count: 1 },
      { audience: "guest", reason: "obsolete", count: 1 },
      { audience: "login", reason: "obsolete", count: 1 },
      { audience: "guest", reason: "retrying", count: 1 },
      { audience: "owner", reason: "unknown", count: 1 },
    ]);
    expect(await stub.publicConfig()).not.toHaveProperty("mailIssues");
  });
  it("does not certify settings when only calendar discovery succeeds", async () => {
    const stub = await setup();
    fetchMock
      .get("https://oauth2.googleapis.com")
      .intercept({ path: "/token", method: "POST" })
      .reply(200, { access_token: "access", expires_in: 3600 });
    fetchMock
      .get("https://www.googleapis.com")
      .intercept({ path: (p) => p.includes("/calendarList?"), method: "GET" })
      .reply(200, { items: [] });
    fetchMock
      .get("https://www.googleapis.com")
      .intercept({ path: (p) => p.includes("/events?"), method: "GET" })
      .reply(503, {});
    expect(await stub.connections(true)).toMatchObject({
      ready: false,
      lastVerified: null,
      issues: ["google_unavailable"],
    });
    fetchMock.assertConsumed();
  });
});

describe("iCloud recovery across scheduling operations", () => {
  it.each(["availability", "booking", "reschedule"])(
    "%s respects conflicts discovered by the retry",
    async (operation) => {
      mockReads();
      const stub = await setup();
      const original =
        operation === "reschedule"
          ? await stub.createBooking(input())
          : undefined;
      if (original)
        await runInDurableObject(stub, (_instance, state) => {
          const b = JSON.parse(
            state.storage.sql
              .exec<{ data: string }>(
                "SELECT data FROM bookings WHERE id=?",
                original.booking.id,
              )
              .one().data,
          );
          b.status = "confirmed";
          state.storage.sql.exec(
            "UPDATE bookings SET status='confirmed',data=? WHERE id=?",
            JSON.stringify(b),
            b.id,
          );
          state.storage.sql.exec("DELETE FROM jobs");
          return state.storage.deleteAlarm();
        });
      await enableIcloud(stub);
      const start = startTime() + 3 * 3_600_000;
      mockReport("unavailable", 503);
      mockReport(busyReport(start, start + 3_600_000));
      if (operation === "availability") {
        expect(
          (
            await stub.availability(
              "conversation",
              "",
              start,
              start + 3_600_000,
            )
          ).slots,
        ).toEqual([]);
      } else {
        const result = original
          ? stub.reschedule(
              original.booking.id,
              original.token,
              new Date(start).toISOString(),
              crypto.randomUUID(),
            )
          : stub.createBooking(input(start));
        await expectRpc(result).rejects.toMatchObject({
          code: "slot_unavailable",
        });
      }
      const bookings = (await stub.listBookings()).bookings;
      expect(bookings).toHaveLength(original ? 1 : 0);
      if (original)
        expect(bookings[0]).toMatchObject({
          status: "confirmed",
          start: original.booking.start,
        });
    },
  );

  it("keeps a persistent iCloud outage from reserving a booking", async () => {
    mockReads();
    const stub = await setup();
    await enableIcloud(stub);
    mockReport("unavailable", 503);
    mockReport("unavailable", 503);
    await expectRpc(stub.createBooking(input())).rejects.toMatchObject({
      code: "icloud_unavailable",
    });
    expect((await stub.listBookings()).bookings).toHaveLength(0);
    await runInDurableObject(stub, (_instance, state) => {
      expect(
        state.storage.sql
          .exec<{ count: number }>("SELECT count(*) AS count FROM jobs")
          .one().count,
      ).toBe(0);
    });
  });

  it("reserves only once when a competing booking recovers from an iCloud failure", async () => {
    mockReads();
    const stub = await setup();
    await enableIcloud(stub);
    const start = startTime();
    mockReport(multistatus());
    await stub.availability("conversation", "", start, start + 3_600_000);
    mockReport("unavailable", 503);
    mockReport(multistatus());
    mockReport(multistatus());
    const results = await Promise.allSettled([
      stub.createBooking(input()),
      stub.createBooking(input()),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
    expect(
      (results.find((r) => r.status === "rejected") as PromiseRejectedResult)
        .reason,
    ).toMatchObject({ code: "slot_unavailable" });
    expect((await stub.listBookings()).bookings).toHaveLength(1);
  });
});

it("rejects out-of-policy reschedule targets before any provider reads", async () => {
  mockReads();
  const stub = await setup();
  const created = await stub.createBooking(input());
  await runInDurableObject(stub, (_instance, state) => {
    const b: Booking = JSON.parse(
      state.storage.sql
        .exec<{ data: string }>(
          "SELECT data FROM bookings WHERE id=?",
          created.booking.id,
        )
        .one().data,
    );
    b.status = "confirmed";
    state.storage.sql.exec(
      "UPDATE bookings SET status=?,data=? WHERE id=?",
      b.status,
      JSON.stringify(b),
      b.id,
    );
  });
  const fetch = vi.spyOn(globalThis, "fetch");
  for (const target of [
    "1900-01-01T12:00:00Z",
    new Date(Date.now() + 365 * 86_400_000).toISOString(),
  ]) {
    await expectRpc(
      stub.reschedule(
        created.booking.id,
        created.token,
        target,
        crypto.randomUUID(),
      ),
    ).rejects.toThrow("slot_unavailable");
  }
  expect(fetch).not.toHaveBeenCalled();
});
describe("Durable booking coordinator", () => {
  it("preserves an explicitly empty brand and shares postal addresses without losing legacy data", async () => {
    const stub = await setup();
    const config = await stub.getSettings();
    config.settings.brand.name = "";
    config.settings.locations = [
      {
        id: "studio",
        name: { en: "Studio", es: "Estudio" },
        address: { en: "123 Example St, Town, NM 87102", es: "Legacy address" },
        instructions: { en: "Side door", es: "Puerta lateral" },
        enabled: true,
        hours: config.settings.hours,
      },
    ];
    await stub.updateSettings(config.settings, config.revision);
    const saved = await stub.getSettings();
    expect(saved.settings.brand.name).toBe("");
    expect((await stub.presentation()).brand.name).toBe("");
    expect(saved.settings.locations[0].address.es).toBe("Legacy address");
    const publicLocation = (await stub.publicConfig()).settings.locations[0];
    expect(publicLocation.address).toEqual({
      en: "123 Example St, Town, NM 87102",
      es: "123 Example St, Town, NM 87102",
    });
    expect(publicLocation).not.toHaveProperty("instructions");
    Reflect.deleteProperty(saved.settings.brand, "name");
    expect(
      (await stub.updateSettings(saved.settings, saved.revision)).settings.brand
        .name,
    ).toBe("");
  });

  it.each(["cancel", "reschedule"])(
    "pauses new appointments while allowing authorized existing booking %s",
    async (action) => {
      const stub = await setup();
      mockReads();
      const created = await stub.createBooking(input());
      await runInDurableObject(stub, (_instance, state) => {
        const row = state.storage.sql
          .exec<{ data: string }>(
            "SELECT data FROM bookings WHERE id=?",
            created.booking.id,
          )
          .one();
        const b: Booking = JSON.parse(row.data);
        b.status = "confirmed";
        state.storage.sql.exec(
          "UPDATE bookings SET data=?,status=? WHERE id=?",
          JSON.stringify(b),
          b.status,
          b.id,
        );
        state.storage.sql.exec("DELETE FROM jobs");
      });
      const current = await stub.getSettings();
      current.settings.enabled = false;
      await stub.updateSettings(current.settings, current.revision);
      const next = startTime() + 3 * 3600_000;
      await expectRpc(
        stub.availability("conversation", "", next, next + 3600_000),
      ).rejects.toMatchObject({ code: "booking_paused" });
      await expectRpc(stub.createBooking(input(next))).rejects.toMatchObject({
        code: "booking_paused",
      });
      await expectRpc(
        stub.availability(
          "conversation",
          "",
          next,
          next + 3600_000,
          created.booking.id,
          "wrong-token",
        ),
      ).rejects.toThrow();
      const slots = await stub.availability(
        "conversation",
        "",
        next,
        next + 3600_000,
        created.booking.id,
        created.token,
      );
      expect(slots.slots.length).toBeGreaterThan(0);
      expect(
        (await stub.getBooking(created.booking.id, created.token)).booking
          .status,
      ).toBe("confirmed");
      const changed =
        action === "cancel"
          ? await stub.cancel(created.booking.id, created.token)
          : await stub.reschedule(
              created.booking.id,
              created.token,
              new Date(next).toISOString(),
              crypto.randomUUID(),
            );
      expect(changed.booking.status).toBe(
        action === "cancel" ? "cancelling" : "rescheduling",
      );
      await runInDurableObject(stub, (_instance, state) =>
        state.storage.deleteAlarm(),
      );
    },
  );

  it("snapshots location instructions without publishing them or overwriting guest notes", async () => {
    const stub = await setup();
    mockReads();
    const current = await stub.getSettings();
    current.settings.brand.name = "Fixture brand";
    current.settings.locations = [
      {
        id: "studio",
        name: { en: "Studio", es: "Estudio" },
        address: {
          en: "123 Example St, Town, NM 87102",
          es: "123 Example St, Town, NM 87102",
        },
        instructions: { en: "Use the side door", es: "Usa la puerta lateral" },
        enabled: true,
        hours: current.settings.hours,
      },
    ];
    current.settings.types[2].enabled = true;
    current.settings.types[2].locationIds = ["studio"];
    const saved = await stub.updateSettings(current.settings, current.revision);
    expect(
      (await stub.publicConfig()).settings.locations[0],
    ).not.toHaveProperty("instructions");
    const result = await stub.createBooking({
      ...input(),
      typeId: "in-person",
      locationId: "studio",
      topic: "I have a project to discuss",
    });
    expect(result.booking.locationInstructions).toBe("Use the side door");
    expect(result.booking.topic).toBe("I have a project to discuss");
    const olderDashboard = structuredClone(saved.settings);
    Reflect.deleteProperty(olderDashboard.locations[0], "instructions");
    Reflect.deleteProperty(olderDashboard.brand, "name");
    const upgraded = await stub.updateSettings(olderDashboard, saved.revision);
    expect(upgraded.settings.locations[0].instructions?.en).toBe(
      "Use the side door",
    );
    expect(upgraded.settings.brand.name).toBe("Fixture brand");
    await runInDurableObject(stub, (_instance, state) =>
      state.storage.deleteAlarm(),
    );
  });

  it("persists preferences, preserves omitted upgrade fields, and snapshots resolved gaps and booking language", async () => {
    const stub = await setup();
    mockReads();
    const current = await stub.getSettings();
    current.settings.defaultGaps.video = 45;
    current.settings.spanishEnabled = false;
    const saved = await stub.updateSettings(current.settings, current.revision);
    expect((await stub.publicConfig()).settings.types[0].gap).toBe(45);
    expect((await stub.publicConfig()).settings.spanishEnabled).toBe(false);
    const legacyPayload = structuredClone(saved.settings);
    Reflect.deleteProperty(legacyPayload, "defaultGaps");
    Reflect.deleteProperty(legacyPayload, "spanishEnabled");
    const upgraded = await stub.updateSettings(legacyPayload, saved.revision);
    expect(upgraded.settings.defaultGaps.video).toBe(45);
    expect(upgraded.settings.spanishEnabled).toBe(false);
    const result = await stub.createBooking({ ...input(), locale: "es" });
    expect(result.booking.locale).toBe("en");
    const changed = await stub.getSettings();
    changed.settings.defaultGaps.video = 0;
    await stub.updateSettings(changed.settings, changed.revision);
    await runInDurableObject(stub, (_instance, state) => {
      const row = state.storage.sql
        .exec<{ data: string }>(
          "SELECT data FROM bookings WHERE id=?",
          result.booking.id,
        )
        .one();
      expect(JSON.parse(row.data).gap).toBe(45);
      return state.storage.deleteAlarm();
    });
  });

  it("reuses browsing snapshots but rejects a new provider conflict at booking", async () => {
    const stub = await setup();
    let reads = 0;
    fetchMock
      .get("https://oauth2.googleapis.com")
      .intercept({ path: "/token", method: "POST" })
      .reply(200, { access_token: "access", expires_in: 3600 })
      .persist();
    const start = startTime();
    fetchMock
      .get("https://www.googleapis.com")
      .intercept({ path: (p) => p.includes("/events?"), method: "GET" })
      .reply(() => ({
        statusCode: 200,
        data: {
          items:
            ++reads === 1
              ? []
              : [
                  {
                    id: "new-conflict",
                    start: { dateTime: new Date(start).toISOString() },
                    end: { dateTime: new Date(start + 3600000).toISOString() },
                  },
                ],
        },
      }))
      .persist();
    const slots = await Promise.all(
      Array.from({ length: 10 }, () =>
        stub.availability("conversation", "", start, start + 86400000),
      ),
    );
    expect(reads).toBe(1);
    expect(slots[0].slots).toContain(new Date(start).toISOString());
    await expectRpc(stub.createBooking(input(start))).rejects.toMatchObject({
      code: "slot_unavailable",
    });
    expect(reads).toBe(2);
    const refreshed = await stub.availability(
      "conversation",
      "",
      start,
      start + 86400000,
    );
    expect(reads).toBe(3);
    expect(refreshed.slots).not.toContain(new Date(start).toISOString());
  });
  it("invalidates browsing after settings edits and avoids out-of-window provider reads", async () => {
    const stub = await setup();
    mockReads();
    const spy = vi.spyOn(globalThis, "fetch");
    const start = startTime();
    await stub.availability("conversation", "", start, start + 86400000);
    const before = spy.mock.calls.length;
    await stub.availability("conversation", "", start, start + 86400000);
    expect(spy.mock.calls.length).toBe(before);
    const config = await stub.getSettings();
    config.settings.blackouts.push({
      id: "trip",
      start: new Date(start).toISOString(),
      end: new Date(start + 86400000).toISOString(),
      label: "Trip",
      scope: "all",
    });
    await stub.updateSettings(config.settings, config.revision);
    expect(
      (await stub.availability("conversation", "", start, start + 86400000))
        .slots,
    ).toEqual([]);
    expect(spy.mock.calls.length).toBeGreaterThan(before);
    spy.mockClear();
    expect(
      (
        await stub.availability(
          "conversation",
          "",
          start + 200 * 86400000,
          start + 201 * 86400000,
        )
      ).slots,
    ).toEqual([]);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it("defaults legacy settings off, saves the holiday preference offline, and preserves it for older clients", async () => {
    const stub = await setup();
    await runInDurableObject(stub, (_instance, state) => {
      const row = state.storage.sql
        .exec<{ value: string }>(
          "SELECT value FROM config WHERE key='settings'",
        )
        .one();
      const config = JSON.parse(row.value);
      delete config.settings.blockUsFederalHolidays;
      state.storage.sql.exec(
        "UPDATE config SET value=? WHERE key='settings'",
        JSON.stringify(config),
      );
    });
    let config = await stub.getSettings();
    expect(config.settings.blockUsFederalHolidays).toBe(false);
    const calls = vi.spyOn(globalThis, "fetch");
    config.settings.blockUsFederalHolidays = true;
    config = await stub.updateSettings(config.settings, config.revision);
    expect(config.settings.blockUsFederalHolidays).toBe(true);
    const older = structuredClone(config.settings);
    delete older.blockUsFederalHolidays;
    older.name = "Older client edit";
    config = await stub.updateSettings(older, config.revision);
    expect(config.settings.blockUsFederalHolidays).toBe(true);
    config = await stub.updateSettings(
      { ...config.settings, blockUsFederalHolidays: false },
      config.revision,
    );
    expect(config.settings.blockUsFederalHolidays).toBe(false);
    expect(calls).not.toHaveBeenCalled();
  });
  it("accepts a 169-hour calendar week without losing its last hour", async () => {
    const clock = vi
      .spyOn(Date, "now")
      .mockReturnValue(Date.parse("2026-10-20T12:00:00Z"));
    try {
      mockReads();
      const stub = await setup();
      const config = await stub.getSettings();
      config.settings.timezone = "America/Denver";
      await stub.updateSettings(config.settings, config.revision);
      const from = Date.parse("2026-10-26T06:00:00Z"),
        to = Date.parse("2026-11-02T07:00:00Z");
      const { slots } = await stub.availability("conversation", "", from, to);
      expect(slots).toContain("2026-11-02T06:30:00.000Z");
      expect(slots).not.toContain("2026-11-02T07:00:00.000Z");
      await expectRpc(
        stub.availability("conversation", "", from, from + 8 * 86400000 + 1),
      ).rejects.toMatchObject({ code: "invalid_date_range" });
    } finally {
      clock.mockRestore();
    }
  });
  it.each(
    (
      [
        ["America/Denver", "2026-11-01T06:00:00Z", 25],
        ["America/Denver", "2026-11-08T07:00:00Z", 24],
        ["America/Denver", "2026-03-08T07:00:00Z", 23],
        ["Australia/Lord_Howe", "2026-04-04T13:00:00Z", 24.5],
      ] as const
    ).flatMap(([zone, midnight, hours]) =>
      ["first", "last"].map((edge) => ({
        zone,
        from: Date.parse(midnight),
        hours,
        edge,
      })),
    ),
  )(
    "enforces the daily cap at the $edge slot of a $hours-hour day in $zone",
    async ({ zone, from, hours, edge }) => {
      const to = from + hours * 3_600_000;
      const quarter = 15 * 60_000;
      const occupied = edge === "first" ? to - quarter : from;
      const target = edge === "first" ? from : to - quarter;
      const iso = new Date(target).toISOString();
      vi.spyOn(Date, "now").mockReturnValue(from - 7 * 86_400_000);
      mockReads();
      const stub = await setup();
      const config = await stub.getSettings();
      const s = config.settings;
      s.timezone = zone;
      s.dailyLimit = 1;
      s.types[0].duration = 15;
      await stub.updateSettings(s, config.revision);

      const type = s.types[0].id;
      const open = await stub.availability(type, "", target, target + quarter);
      expect(open.slots).toContain(iso);
      const original = await stub.createBooking(input(from - 2 * 86_400_000));
      await stub.createBooking(input(occupied));
      await runInDurableObject(stub, async (_instance, state) => {
        state.storage.sql.exec(
          "UPDATE bookings SET status='confirmed',data=json_set(data,'$.status','confirmed')",
        );
        state.storage.sql.exec("DELETE FROM jobs");
        await state.storage.deleteAlarm();
      });
      const { booking, token } = original;
      const day = await stub.availability(type, "", from, to);
      const narrow = await stub.availability(
        type,
        "",
        target,
        target + quarter,
      );
      const move = await stub.availability(
        type,
        "",
        target,
        target + quarter,
        booking.id,
        token,
      );
      expect(day.slots).toEqual([]);
      expect.soft(narrow.slots).toEqual([]);
      expect.soft(move.slots).toEqual([]);
      await expectRpc(
        stub.reschedule(booking.id, token, iso, crypto.randomUUID()),
      ).rejects.toMatchObject({ code: "slot_unavailable" });
      await expectRpc(stub.createBooking(input(target))).rejects.toMatchObject({
        code: "slot_unavailable",
      });
      expect((await stub.listBookings()).bookings).toHaveLength(2);
      expect((await stub.getBooking(booking.id, token)).booking.status).toBe(
        "confirmed",
      );
    },
  );

  it.each(["all", "in-person"] as const)(
    "saves a whole-day %s blackout without provider calls, but still rejects bookings during an outage",
    async (scope) => {
      const stub = await setup();
      const calls = vi
        .spyOn(globalThis, "fetch")
        .mockImplementation(async () =>
          Response.json({ error: "Fixture outage" }, { status: 503 }),
        );
      const config = await stub.getSettings();
      const start = startTime();
      const midnight = new Date(start + 86400_000).setUTCHours(0, 0, 0, 0);
      config.settings.blackouts = [
        {
          id: "offline-day",
          label: "Unavailable",
          scope,
          start: new Date(midnight).toISOString(),
          end: new Date(midnight + 86400_000).toISOString(),
        },
      ];
      const saved = await stub.updateSettings(config.settings, config.revision);
      expect(saved.revision).toBe(config.revision + 1);
      expect(saved.settings.blackouts).toEqual(config.settings.blackouts);
      expect(calls).not.toHaveBeenCalled();

      // This interval is outside the blackout: provider failure, rather than
      // the new local rule, must prevent displaying or reserving free time.
      await expectRpc(
        stub.availability("conversation", "", start, start + 3600_000),
      ).rejects.toMatchObject({ status: 503 });
      await expectRpc(stub.createBooking(input(start))).rejects.toMatchObject({
        status: 503,
      });
      expect((await stub.listBookings()).bookings).toHaveLength(0);
      expect(await stub.getSettings()).toEqual(saved);
    },
  );

  it("saves hours and can pause bookings without calling providers", async () => {
    const stub = await setup();
    const calls = vi.spyOn(globalThis, "fetch");
    let config = await stub.getSettings();
    config.settings.hours[0].end = "16:00";
    config = await stub.updateSettings(config.settings, config.revision);
    expect(config.settings.hours[0].end).toBe("16:00");
    config.settings.enabled = false;
    config = await stub.updateSettings(config.settings, config.revision);
    expect(config.settings.enabled).toBe(false);
    expect(calls).not.toHaveBeenCalled();
  });

  it.each(["opening", "google", "icloud", "requireIcloud", "zoom"])(
    "still verifies %s connection changes and preserves settings on failure",
    async (change) => {
      const stub = await setup();
      vi.spyOn(globalThis, "fetch").mockImplementation(async () =>
        Response.json({ error: "Fixture outage" }, { status: 503 }),
      );
      let config = await stub.getSettings();
      if (change === "opening")
        config = await stub.updateSettings(
          { ...config.settings, enabled: false },
          config.revision,
        );
      const next = structuredClone(config.settings);
      if (change === "opening") next.enabled = true;
      if (change === "google") next.googleCalendars.push("work");
      if (change === "icloud")
        next.icloudCalendars.push("https://caldav.icloud.com/fixture/family/");
      if (change === "requireIcloud") next.requireIcloud = true;
      if (change === "zoom")
        next.types.find((t) => t.mode === "zoom")!.enabled = true;
      await expectRpc(
        stub.updateSettings(next, config.revision),
      ).rejects.toMatchObject({ status: 503 });
      expect(await stub.getSettings()).toEqual(config);
    },
  );

  it("does not overwrite a newer settings save while opening bookings verifies providers", async () => {
    const stub = await setup();
    await runInDurableObject(stub, async (instance) => {
      let config = instance.getSettings();
      config = await instance.updateSettings(
        { ...config.settings, enabled: false },
        config.revision,
      );
      let release!: () => void, started!: () => void;
      const gate = new Promise<void>((resolve) => {
        release = resolve;
      });
      const fetching = new Promise<void>((resolve) => {
        started = resolve;
      });
      vi.stubGlobal(
        "fetch",
        vi.fn(async (url: string) => {
          if (url.includes("/token")) {
            started();
            await gate;
            return Response.json({ access_token: "fixture" });
          }
          return Response.json({ items: [], timeZone: "UTC" });
        }),
      );
      const opening = Promise.resolve(
        instance.updateSettings(
          { ...config.settings, enabled: true },
          config.revision,
        ),
      ).catch((error) => error);
      await fetching;
      let saved;
      try {
        saved = await instance.updateSettings(
          { ...config.settings, name: "Updated while paused" },
          config.revision,
        );
      } finally {
        release();
      }
      expect(await opening).toMatchObject({
        code: "settings_changed",
        status: 409,
      });
      expect(instance.getSettings()).toEqual(saved);
      expect(saved!.settings.enabled).toBe(false);
    });
  });

  it.each(
    (["meet", "zoom", "in-person"] as const).flatMap((mode) =>
      ["travel", "holiday"].map((rule) => ({ mode, rule })),
    ),
  )(
    "enforces $rule blackouts across $mode availability, booking and rescheduling",
    async ({ mode, rule }) => {
      const clock = vi
        .spyOn(Date, "now")
        .mockReturnValue(
          rule === "holiday" ? Date.parse("2026-06-30T12:00:00Z") : Date.now(),
        );
      try {
        mockReads();
        const stub = await setup();
        await stub.putConnection("zoom", {
          accountId: "fixture",
          refreshToken: "fixture",
          accessToken: "fixture",
          expires: Date.now() + 3600_000,
        });
        let config = await stub.getSettings();
        config.settings.enabled = true;
        const type = config.settings.types.find((t) => t.mode === mode)!;
        config.settings.types.forEach((t) => {
          t.enabled = t.mode === mode;
          t.locationIds = t.mode === "in-person" ? ["studio"] : [];
        });
        config.settings.locations = [
          {
            id: "studio",
            name: { en: "Studio", es: "Estudio" },
            address: { en: "Address", es: "Dirección" },
            enabled: true,
            hours: config.settings.hours,
          },
        ];
        config = await stub.updateSettings(config.settings, config.revision);
        const locationId = mode === "in-person" ? "studio" : "";
        const original = startTime(),
          target = original + 86400_000;
        const created = await stub.createBooking({
          ...input(original),
          typeId: type.id,
          locationId,
        });
        await runInDurableObject(stub, (_instance, state) => {
          const row = state.storage.sql
            .exec<{ data: string }>(
              "SELECT data FROM bookings WHERE id=?",
              created.booking.id,
            )
            .one();
          const b = JSON.parse(row.data);
          b.status = "confirmed";
          state.storage.sql.exec(
            "UPDATE bookings SET data=?,status='confirmed' WHERE id=?",
            JSON.stringify(b),
            b.id,
          );
          state.storage.sql.exec("DELETE FROM jobs");
        });
        const day = new Date(target).toISOString().slice(0, 10);
        if (rule === "holiday") config.settings.blockUsFederalHolidays = true;
        else
          config.settings.blackouts = [
            {
              id: "travel",
              label: "Travel",
              scope: "in-person",
              start: day + "T00:00:00Z",
              end: new Date(
                Date.parse(day + "T00:00:00Z") + 86400_000,
              ).toISOString(),
            },
          ];
        await stub.updateSettings(config.settings, config.revision);
        if (rule === "travel")
          expect((await stub.getSettings()).settings.blackouts[0].scope).toBe(
            "in-person",
          );
        else
          expect(
            (await stub.getSettings()).settings.blockUsFederalHolidays,
          ).toBe(true);
        expect(
          (await stub.getBooking(created.booking.id, created.token)).booking
            .status,
        ).toBe("confirmed");
        const allowed = rule === "travel" && mode !== "in-person";
        const slots = (
          await stub.availability(
            type.id,
            locationId,
            target,
            target + 3600_000,
          )
        ).slots;
        expect(slots.includes(new Date(target).toISOString())).toBe(allowed);
        const moveSlots = (
          await stub.availability(
            type.id,
            locationId,
            target,
            target + 3600_000,
            created.booking.id,
            created.token,
          )
        ).slots;
        expect(moveSlots).toEqual(slots);
        const move = stub.reschedule(
          created.booking.id,
          created.token,
          new Date(target).toISOString(),
          crypto.randomUUID(),
        );
        if (allowed) expect((await move).booking.status).toBe("rescheduling");
        else
          await expectRpc(move).rejects.toMatchObject({
            code: "slot_unavailable",
          });
        const reserve = stub.createBooking({
          ...input(target + 3 * 3600_000),
          typeId: type.id,
          locationId,
        });
        if (allowed) expect((await reserve).booking.status).toBe("pending");
        else
          await expectRpc(reserve).rejects.toMatchObject({
            code: "slot_unavailable",
          });
      } finally {
        clock.mockRestore();
      }
    },
  );

  it("serializes non-overlapping requests for the last daily opening on a long day", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-10-25T12:00:00Z"));
    mockReads();
    const stub = await setup();
    const { settings, revision } = await stub.getSettings();
    settings.timezone = "America/Denver";
    settings.types[0].duration = 15;
    settings.dailyLimit = 1;
    const capped = await stub.updateSettings(settings, revision);
    const starts = ["2026-11-01T06:00:00Z", "2026-11-02T06:45:00Z"].map(
      Date.parse,
    );
    const results = await Promise.allSettled(
      starts.map((start) => stub.createBooking(input(start))),
    );
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const other = starts[results.findIndex((r) => r.status === "rejected")];
    expect(
      (await stub.availability("conversation", "", other, other + 900000))
        .slots,
    ).toEqual([]);
    expect(
      await runInDurableObject(
        stub,
        (_, state) =>
          state.storage.sql.exec("SELECT count(*) AS n FROM jobs").one().n,
      ),
    ).toBe(1);
    settings.dailyLimit = 0;
    await stub.updateSettings(settings, capped.revision);
    expect(
      (await stub.availability("conversation", "", other, other + 900000))
        .slots,
    ).toEqual([new Date(other).toISOString()]);
  });
  it("atomically reserves once for simultaneous overlapping requests", async () => {
    mockReads();
    const stub = await setup();
    const results = await Promise.allSettled([
      stub.createBooking(input()),
      stub.createBooking(input()),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((await stub.listBookings()).bookings).toHaveLength(1);
  });
  it("returns the same booking for a repeated identical operation and rejects changed input", async () => {
    mockReads();
    const stub = await setup(),
      data = input();
    const [a, b] = await Promise.all([
      stub.createBooking(data),
      stub.createBooking(data),
    ]);
    expect(a.booking.id).toBe(b.booking.id);
    expect(a.token).toBe(b.token);
    await expectRpc(
      stub.createBooking({ ...data, name: "Another guest" }),
    ).rejects.toMatchObject({ code: "request_changed" });
  });
  it("does not reserve when a selected external calendar cannot be read", async () => {
    const stub = await setup();
    await expectRpc(stub.createBooking(input())).rejects.toThrow();
    expect((await stub.listBookings()).bookings).toHaveLength(0);
  });
  it("protects management links and enforces cutoff in the coordinator", async () => {
    mockReads();
    const stub = await setup(),
      created = await stub.createBooking(input());
    await expectRpc(
      stub.getBooking(created.booking.id, "wrong"),
    ).rejects.toMatchObject({ code: "booking_not_found" });
    await runInDurableObject(stub, (_instance, state) => {
      const row = state.storage.sql
        .exec<{ data: string }>(
          "SELECT data FROM bookings WHERE id=?",
          created.booking.id,
        )
        .one();
      const b: Booking = JSON.parse(row.data);
      b.status = "confirmed";
      b.start = Date.now() + 3_600_000;
      b.end = b.start + 30 * 60_000;
      state.storage.sql.exec(
        "UPDATE bookings SET data=?,status=?,start=?,end=? WHERE id=?",
        JSON.stringify(b),
        b.status,
        b.start,
        b.end,
        b.id,
      );
    });
    await expectRpc(
      stub.cancel(created.booking.id, created.token),
    ).rejects.toMatchObject({ code: "management_closed" });
  });
  it("rejects a different Google identity when bookings are active even after disconnect", async () => {
    mockReads();
    const stub = await setup();
    await stub.createBooking(input());
    await runInDurableObject(stub, (_instance, state) => {
      state.storage.sql.exec(
        "DELETE FROM config WHERE key='connection:google'",
      );
    });
    await expectRpc(
      stub.putConnection("google", {
        refreshToken: "other",
        email: "other@example.com",
        accountId: "other",
      }),
    ).rejects.toMatchObject({ code: "account_switch_has_bookings" });
  });
  it("reconciles an event already created after a lost response rather than creating another", async () => {
    mockReads();
    const stub = await setup(),
      created = await stub.createBooking(input());
    fetchMock
      .get("https://www.googleapis.com")
      .intercept({
        path:
          "/calendar/v3/calendars/primary/events/s" +
          created.booking.id.replaceAll("-", ""),
        method: "GET",
      })
      .reply(200, {
        id: "s" + created.booking.id.replaceAll("-", ""),
        extendedProperties: {
          private: {
            schedulerBooking: created.booking.id,
            schedulerOwner: "alonso",
          },
        },
        hangoutLink: "https://meet.google.com/test-room",
      })
      .persist();
    await runDurableObjectAlarm(stub);
    const read = await stub.getBooking(created.booking.id, created.token);
    expect(read.booking.status).toBe("confirmed");
    expect(read.booking.joinUrl).toBe("https://meet.google.com/test-room");
  });
  it("allows pending cancellation before the provider job starts", async () => {
    mockReads();
    const stub = await setup(),
      created = await stub.createBooking(input());
    expect(
      (await stub.cancel(created.booking.id, created.token)).booking.status,
    ).toBe("cancelling");
    fetchMock
      .get("https://www.googleapis.com")
      .intercept({
        path:
          "/calendar/v3/calendars/primary/events/s" +
          created.booking.id.replaceAll("-", "") +
          "?sendUpdates=all",
        method: "DELETE",
      })
      .reply(404, {});
    await runDurableObjectAlarm(stub);
    expect(
      (await stub.getBooking(created.booking.id, created.token)).booking.status,
    ).toBe("cancelled");
  });
  it("reschedule fails closed during an outage, then reserves both intervals after recovery", async () => {
    mockReads();
    const stub = await setup(),
      created = await stub.createBooking(input());
    await runInDurableObject(stub, (_instance, state) => {
      const row = state.storage.sql
        .exec<{ data: string }>(
          "SELECT data FROM bookings WHERE id=?",
          created.booking.id,
        )
        .one();
      const b: Booking = JSON.parse(row.data);
      b.status = "confirmed";
      state.storage.sql.exec(
        "UPDATE bookings SET data=?,status=? WHERE id=?",
        JSON.stringify(b),
        "confirmed",
        b.id,
      );
      state.storage.sql.exec("DELETE FROM jobs");
    });
    const next = startTime() + 3 * 3600_000;
    const unavailable = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () =>
        Response.json({ error: "Fixture outage" }, { status: 503 }),
      );
    const config = await stub.getSettings();
    await stub.updateSettings(
      { ...config.settings, noticeHours: 30 },
      config.revision,
    );
    expect(unavailable).not.toHaveBeenCalled();
    await expectRpc(
      stub.reschedule(
        created.booking.id,
        created.token,
        new Date(next).toISOString(),
        crypto.randomUUID(),
      ),
    ).rejects.toThrow();
    expect(
      (await stub.getBooking(created.booking.id, created.token)).booking,
    ).toMatchObject({
      status: "confirmed",
      start: startTime(),
    });
    unavailable.mockRestore();
    expect(
      (
        await stub.reschedule(
          created.booking.id,
          created.token,
          new Date(next).toISOString(),
          crypto.randomUUID(),
        )
      ).booking.status,
    ).toBe("rescheduling");
    await expectRpc(stub.createBooking(input(next))).rejects.toMatchObject({
      code: "slot_unavailable",
    });
    await expectRpc(
      stub.createBooking(input(startTime())),
    ).rejects.toMatchObject({ code: "slot_unavailable" });
  });
});
describe("HTTP authentication and error boundary", () => {
  it("offers the same snapshot to the owner and guest while paused, with fresh checks for moves", async () => {
    mockReads();
    const stub = await setup("alonso");
    const session = "fixture-owner-slots";
    const { booking, token } = await stub.createBooking(input());
    await runInDurableObject(stub, async (_, state) => {
      state.storage.sql.exec(
        "INSERT INTO tokens VALUES(?,?,?,?)",
        await sha256Hex(session),
        "session",
        Date.now() + 60000,
        "",
      );
      state.storage.sql.exec(
        "UPDATE bookings SET status='confirmed',data=json_set(data,'$.status','confirmed')",
      );
      state.storage.sql.exec("DELETE FROM jobs");
    });
    const config = await stub.getSettings();
    config.settings.enabled = false;
    config.settings.types[0].duration = 240;
    config.settings.cancelHours = 240;
    await stub.updateSettings(config.settings, config.revision);
    const from = new Date(booking.start).setUTCHours(23, 30, 0, 0),
      to = from + 900000;
    const query = new URLSearchParams({
      from: new Date(from).toISOString(),
      to: new Date(to).toISOString(),
    });
    const url =
      origin + "/api/admin/bookings/" + booking.id + "/availability?" + query;
    const read = (suffix = "") =>
      SELF.fetch(url + suffix, {
        headers: { Cookie: "scheduler_session=" + session },
      });
    expect((await read("&type=zoom")).status).toBe(400);
    const response = await read();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      slots: [new Date(from).toISOString()],
    });
    expect(
      (await stub.availability(booking.typeId, "", from, to, booking.id, token))
        .slots,
    ).toEqual([new Date(from).toISOString()]);
    await expectRpc(
      stub.reschedule(
        booking.id,
        token,
        new Date(from).toISOString(),
        crypto.randomUUID(),
      ),
    ).rejects.toThrow("management_closed");
    const failed = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async () => Response.json({}, { status: 503 }));
    await expectRpc(
      stub.reschedule(
        booking.id,
        "",
        new Date(from).toISOString(),
        crypto.randomUUID(),
        true,
      ),
    ).rejects.toThrow();
    expect((await read()).status).toBe(503);
    expect((await stub.getBooking(booking.id, token)).booking.status).toBe(
      "confirmed",
    );
    failed.mockRestore();
    const key = crypto.randomUUID();
    const move = () =>
      stub.reschedule(
        booking.id,
        "",
        new Date(from).toISOString(),
        key,
        true,
        "note",
      );
    expect((await move()).booking.status).toBe("rescheduling");
    expect((await move()).booking.status).toBe("rescheduling");
    expect((await read()).status).toBe(409);
  });

  it("accepts bounded owner messages only through authenticated admin actions", async () => {
    mockReads();
    const stub = await setup("alonso");
    const session = "fixture-owner-message-session";
    await runInDurableObject(stub, async (_instance, state) => {
      state.storage.sql.exec(
        "INSERT INTO tokens(hash,purpose,expires,value) VALUES(?,?,?,?)",
        await sha256Hex(session),
        "session",
        Date.now() + 60_000,
        "",
      );
    });
    for (const [index, action] of ["cancel", "reschedule"].entries()) {
      const start = startTime() + (index + 5) * 2 * 3_600_000;
      const created = await stub.createBooking(input(start));
      await runInDurableObject(stub, (_instance, state) => {
        const row = state.storage.sql
          .exec<{ data: string }>(
            "SELECT data FROM bookings WHERE id=?",
            created.booking.id,
          )
          .one();
        const b = JSON.parse(row.data);
        b.status = "confirmed";
        state.storage.sql.exec(
          "UPDATE bookings SET data=?,status='confirmed' WHERE id=?",
          JSON.stringify(b),
          b.id,
        );
      });
      const path =
        origin + `/api/admin/bookings/${created.booking.id}/${action}`;
      const body = {
        message: "  An owner note.\nThanks!  ",
        start: new Date(start + 3_600_000).toISOString(),
        requestId: crypto.randomUUID(),
      };
      const send = (payload: object, signedIn: boolean) =>
        SELF.fetch(path, {
          method: "POST",
          headers: {
            Origin: origin,
            "Content-Type": "application/json",
            ...(signedIn ? { Cookie: `scheduler_session=${session}` } : {}),
          },
          body: JSON.stringify(payload),
        });
      expect((await send(body, false)).status).toBe(401);
      expect(
        (await send({ ...body, message: "x".repeat(2001) }, true)).status,
      ).toBe(400);
      expect(
        (await send({ ...body, message: { html: "no" } }, true)).status,
      ).toBe(400);
      expect((await send(body, true)).status).toBe(200);
      await runInDurableObject(stub, (_instance, state) => {
        const row = state.storage.sql
          .exec<{ data: string }>(
            "SELECT data FROM bookings WHERE id=?",
            created.booking.id,
          )
          .one();
        expect(JSON.parse(row.data).changeMessage).toBe(
          "An owner note.\nThanks!",
        );
      });
    }
  });

  it("returns a structured 403 for cross-origin mutations", async () => {
    const response = await SELF.fetch(origin + "/api/admin/login", {
      method: "POST",
      headers: {
        Origin: "https://attacker.example",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "owner@example.com", turnstile: "x" }),
    });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "untrusted_origin" });
  });
  it("preserves RPC 409/404 status and never returns private config publicly", async () => {
    const response = await SELF.fetch(
      origin + "/api/bookings/" + crypto.randomUUID(),
    );
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "booking_not_found" });
    const config = (await (
      await SELF.fetch(origin + "/api/config")
    ).json()) as { settings: Record<string, unknown> };
    for (const key of [
      "googleCalendars",
      "icloudCalendars",
      "blackouts",
      "recurringBlackouts",
    ])
      expect(config.settings).not.toHaveProperty(key);
  });
  it("limits deliveries to the owner across IPs without invalidating earlier links", async () => {
    const stub = env.SCHEDULER.getByName("alonso");
    fixtureStubs.add(stub);
    const clock = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 3600000);
    const mailCount = () =>
      runInDurableObject(
        stub,
        (_, state) =>
          state.storage.sql
            .exec("SELECT count(*) AS n FROM jobs WHERE id LIKE 'login:%'")
            .one().n,
      );
    const { default: worker } = await import("../src/index");
    vi.stubGlobal("fetch", async () =>
      Response.json({
        success: true,
        hostname: "scheduler.example",
        action: "admin_login",
      }),
    );
    const request = async (i: number, email = "OWNER@example.com") => {
      const res = await worker.fetch(
        new Request(origin + "/api/admin/login", {
          method: "POST",
          headers: {
            Origin: origin,
            "CF-Connecting-IP": "192.0.2." + i,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, turnstile: "fixture" }),
        }),
        env,
      );
      expect(res.status).toBe(200);
      expect(await res.json()).toEqual({ ok: true });
    };
    await request(1, "another@example.com");
    expect(await mailCount()).toBe(0);
    await Promise.all(Array.from({ length: 7 }, (_, i) => request(i + 2)));
    expect(await mailCount()).toBe(3);
    await runInDurableObject(stub, (_, state) => {
      expect(
        state.storage.sql
          .exec("SELECT count(*) AS n FROM tokens WHERE purpose='login'")
          .one().n,
      ).toBe(3);
      expect(
        JSON.stringify(
          state.storage.sql.exec("SELECT * FROM limits").toArray(),
        ),
      ).not.toContain("@");
    });
    clock.mockReturnValue(Date.now() + 15 * 60000);
    await request(10);
    expect(await mailCount()).toBe(4);
  });

  it("discards expired sign-in mail before dispatch", async () => {
    const stub = env.SCHEDULER.getByName(crypto.randomUUID());
    fixtureStubs.add(stub);
    await stub.createLogin(env.ADMIN_EMAIL);
    await runInDurableObject(stub, async (_, state) => {
      state.storage.sql.exec(
        "UPDATE jobs SET due=0,data=json_set(data,'$.expires',?)",
        Date.now(),
      );
      await state.storage.setAlarm(Date.now() + 500);
    });
    const send = vi.spyOn(globalThis, "fetch");
    await runDurableObjectAlarm(stub);
    expect(send).not.toHaveBeenCalled();
    await runInDurableObject(stub, (_, state) => {
      expect(state.storage.sql.exec("SELECT id FROM jobs").toArray()).toEqual(
        [],
      );
    });
  });

  it("retries a sign-in delivery with its original link and keeps it usable once at the limit", async () => {
    const stub = env.SCHEDULER.getByName(crypto.randomUUID());
    fixtureStubs.add(stub);
    const sent: string[] = [];
    fetchMock
      .get("https://api.resend.com")
      .intercept({ path: "/emails", method: "POST" })
      .reply(({ body }) => {
        sent.push(body);
        return {
          statusCode: sent.length === 1 ? 503 : 200,
          data: { id: "fixture" },
        };
      })
      .persist();
    await stub.createLogin(env.ADMIN_EMAIL);
    await runDurableObjectAlarm(stub);
    await runInDurableObject(stub, async (_, state) => {
      state.storage.sql.exec("UPDATE jobs SET due=0,lease=0");
      await state.storage.setAlarm(Date.now() + 500);
    });
    await runDurableObjectAlarm(stub);
    expect(sent.length).toBe(2);
    expect(sent[0] === sent[1]).toBe(true);
    for (let i = 0; i < 3; i++) await stub.createLogin(env.ADMIN_EMAIL);
    await runInDurableObject(stub, (_, state) => {
      expect(
        state.storage.sql.exec("SELECT count(*) AS n FROM jobs").one().n,
      ).toBe(2);
    });
    const link = JSON.parse(sent[0]).text.split("#login=")[1].split("\n")[0];
    expect(await stub.session(await stub.consumeLogin(link))).toBe(true);
    await expectRpc(stub.consumeLogin(link)).rejects.toThrow("login_expired");
  });

  it("signs out all devices and discards pending login and OAuth without touching bookings", async () => {
    mockReads();
    const stub = await setup("alonso");
    const saved = await stub.createBooking(input());
    await stub.createLogin("owner@example.com");
    const devices = ["one", "two"];
    await runInDurableObject(stub, async (_, state) => {
      for (const device of devices)
        state.storage.sql.exec(
          "INSERT INTO tokens VALUES(?,?,?,?)",
          await sha256Hex(device),
          "session",
          Date.now() + 60000,
          "",
        );
    });
    const callback = await stub.oauthState("google", "two", "verifier");
    const response = await SELF.fetch(origin + "/api/admin/logout-all", {
      method: "POST",
      headers: { Origin: origin, Cookie: "scheduler_session=one" },
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("Set-Cookie")).toContain("Max-Age=0");
    for (const device of devices)
      expect(await stub.session(device)).toBe(false);
    await expectRpc(
      stub.consumeOauth(callback, "google", "two"),
    ).rejects.toThrow();
    await expectRpc(stub.oauthState("google", "two", "stale")).rejects.toThrow(
      "sign_in_required",
    );
    await expectRpc(
      stub.putConnection(
        "google",
        {
          refreshToken: "fixture",
          email: "owner@example.com",
          accountId: "google-owner",
        },
        { session: "two" },
      ),
    ).rejects.toThrow("sign_in_required");
    await runInDurableObject(stub, (_, state) => {
      expect(
        state.storage.sql.exec("SELECT count(*) AS n FROM tokens").one().n,
      ).toBe(0);
      expect(state.storage.sql.exec("SELECT id FROM jobs").toArray()).toEqual([
        { id: "booking:" + saved.booking.id + ":1" },
      ]);
      expect(
        state.storage.sql
          .exec(
            "SELECT count(*) AS n FROM config WHERE key='connection:google'",
          )
          .one().n,
      ).toBe(1);
    });
  });

  it("consumes login tokens once and stores only session hashes", async () => {
    const stub = env.SCHEDULER.getByName("alonso"),
      token = "single-use-login-token";
    await runInDurableObject(stub, async (_instance, state) =>
      state.storage.sql.exec(
        "INSERT INTO tokens(hash,purpose,expires,value) VALUES(?,?,?,?)",
        await sha256Hex(token),
        "login",
        Date.now() + 60_000,
        "",
      ),
    );
    const response = await SELF.fetch(origin + "/api/admin/consume", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    expect(response.status).toBe(200);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    expect(response.headers.get("set-cookie")).toContain("Secure");
    const duplicate = await SELF.fetch(origin + "/api/admin/consume", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    expect(duplicate.status).toBe(401);
  });
});
