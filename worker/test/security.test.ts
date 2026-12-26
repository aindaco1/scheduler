import { beforeEach, afterEach, it, expect } from "vitest";
import { checkTurnstile, seal, unseal } from "../src/security";
import { fetchMock } from "./fetch-fixtures";
beforeEach(() => fetchMock.activate());
afterEach(() => {
  try {
    fetchMock.assertConsumed();
  } finally {
    fetchMock.deactivate();
  }
});
const endpoint = () =>
  fetchMock
    .get("https://challenges.cloudflare.com")
    .intercept({ path: "/turnstile/v0/siteverify", method: "POST" });
it.each([
  { success: false, hostname: "scheduler.example", action: "booking" },
  { success: true, hostname: "another.example", action: "booking" },
  { success: true, hostname: "scheduler.example", action: "admin_login" },
  { success: true },
])(
  "rejects unsuccessful or wrong-origin/action Turnstile response %j",
  async (reply) => {
    endpoint().reply(200, reply);
    await expect(
      checkTurnstile(
        "secret",
        "token",
        "booking",
        "https://scheduler.example",
        "127.0.0.1",
      ),
    ).rejects.toMatchObject({ code: "challenge_failed" });
  },
);
it("accepts the matching verified challenge", async () => {
  endpoint().reply(200, {
    success: true,
    hostname: "scheduler.example",
    action: "booking",
  });
  await expect(
    checkTurnstile(
      "secret",
      "token",
      "booking",
      "https://scheduler.example",
      "127.0.0.1",
    ),
  ).resolves.toBeUndefined();
});
it("fails closed when Turnstile cannot be contacted", async () => {
  endpoint().replyWithError(new Error("Fixture outage"));
  await expect(
    checkTurnstile(
      "secret",
      "token",
      "booking",
      "https://scheduler.example",
      "127.0.0.1",
    ),
  ).rejects.toMatchObject({ code: "challenge_unavailable" });
});
it("never accepts the official test secret on a production hostname", async () => {
  endpoint().reply(200, {
    success: true,
    hostname: "scheduler.example",
    action: "booking",
  });
  await expect(
    checkTurnstile(
      "1x0000000000000000000000000000000AA",
      "token",
      "booking",
      "https://scheduler.example",
      "127.0.0.1",
    ),
  ).rejects.toMatchObject({ code: "challenge_failed" });
});
const reader = { ENCRYPTION_KEY: "test-secret-at-least-32-characters-long" };
const writer = { ...reader, ENCRYPTION_WRITE_VERSION: "v1" };
it("reads historical data, writes legacy by default, and reads both formats during rollback", async () => {
  const context = "connection:google";
  const historical =
    "CQkJCQkJCQkJCQkJuuoueH88jcm3cvDw8KzIM+gEe168Wr7OHKAbb954PqYVKE1dKw8=";
  expect(await unseal(historical, writer, context)).toEqual({
    field: "historical",
  });
  const old = await seal("before", reader, context),
    next = await seal("after", writer, context);
  expect(old).not.toContain(".");
  expect(next).toMatch(/^v1\./);
  for (const env of [reader, writer]) {
    expect(await unseal(old, env, context)).toBe("before");
    expect(await unseal(next, env, context)).toBe("after");
  }
  await expect(unseal("v2." + old, reader, context)).rejects.toThrow(
    "invalid_encrypted_record",
  );
  await expect(unseal("v1." + old, reader, context)).rejects.toThrow();
  await expect(unseal(next.slice(3), reader, context)).rejects.toThrow();
  await expect(
    seal("after", { ...reader, ENCRYPTION_WRITE_VERSION: "other" }, context),
  ).rejects.toThrow("setup_required");
});
it("encrypts credentials with unique nonces and rejects tampering or another key", async () => {
  const context = "connection:icloud";
  const a = await seal({ password: "fixture-private-value" }, writer, context),
    b = await seal({ password: "fixture-private-value" }, writer, context);
  expect(a).not.toBe(b);
  expect(a).not.toContain("fixture-private-value");
  expect(await unseal(a, reader, context)).toEqual({
    password: "fixture-private-value",
  });
  const bytes = Uint8Array.from(atob(a.slice(3)), (c) => c.charCodeAt(0));
  bytes[20] ^= 1;
  await expect(
    unseal("v1." + btoa(String.fromCharCode(...bytes)), reader, context),
  ).rejects.toThrow();
  await expect(
    unseal(
      a,
      { ENCRYPTION_KEY: "another-test-key-at-least-32-characters" },
      context,
    ),
  ).rejects.toThrow();
});
it("binds new records to their purpose and exact identity", async () => {
  const contexts = [
    "connection:google",
    "connection:zoom",
    "management:one",
    "management:two",
    "mail:login:one",
    "mail:email:one:1:confirmed",
    "mail:email:one:2:confirmed",
  ] as const;
  for (const from of contexts) {
    const payload = await seal("fixture", writer, from);
    for (const to of contexts)
      if (from !== to)
        await expect(unseal(payload, reader, to)).rejects.toThrow();
  }
});
