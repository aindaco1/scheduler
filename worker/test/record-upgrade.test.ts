import { env, runInDurableObject } from "cloudflare:test";
import { it, expect, vi } from "vitest";
import { RecoveryDrill } from "../../scripts/recovery-drill/worker";
import { Scheduler } from "../src/scheduler";
import { seal, unseal } from "../src/security";

it("restores mixed SQLite records under quarantine without scheduling delivery", async () => {
  const stub = env.SCHEDULER.getByName(crypto.randomUUID());
  await runInDurableObject(stub, async (_, state) => {
    // Local copy/restore of the six SQL tables. Cloud bookmarks require a deployed drill.
    const drill = new RecoveryDrill(state, {
      ...env,
      ENCRYPTION_WRITE_VERSION: "legacy",
    });
    await drill.seedFixture();
    const { sql } = state.storage;
    const before = await drill.snapshot();
    expect(before).toMatchObject({
      credentialRecovered: true,
      managementRecovered: true,
      heldEmailRecovered: true,
    });
    const tables = Object.keys(before.counts);
    for (const table of tables)
      sql.exec(`CREATE TABLE copy_${table} AS SELECT * FROM ${table}`);
    await drill.damage();
    state.storage.transactionSync(() => {
      for (const table of tables)
        sql.exec(`INSERT INTO ${table} SELECT * FROM copy_${table}`);
    });
    const restored = await drill.snapshot();
    expect(restored.digest).toBe(before.digest);
    expect(await drill.quarantine()).toEqual({
      paused: true,
      sessions: 0,
      alarm: null,
      runnableJobs: 0,
    });
    expect(await drill.snapshot()).toMatchObject({
      credentialRecovered: true,
      managementRecovered: true,
      heldEmailRecovered: true,
    });
  });
});

it("coalesces refresh of a legacy Zoom credential into one bound write", async () => {
  const stub = env.SCHEDULER.getByName(crypto.randomUUID());
  const legacy = { ENCRYPTION_KEY: env.ENCRYPTION_KEY };
  const previous = await seal(
    {
      accessToken: "expired",
      refreshToken: "old",
      expires: 0,
      accountId: "fixture",
    },
    legacy,
    "connection:zoom",
  );
  await runInDurableObject(stub, async (_, state) => {
    const instance = new Scheduler(state, {
      ...env,
      ENCRYPTION_WRITE_VERSION: "v1",
    });
    const { sql } = state.storage;
    sql.exec(
      "INSERT INTO config VALUES('connection:zoom',?)",
      JSON.stringify(previous),
    );
    const fetch = vi.fn(async () =>
      Response.json({
        access_token: "refreshed",
        refresh_token: "rotated",
        expires_in: 3600,
      }),
    );
    vi.stubGlobal("fetch", fetch);
    try {
      const client = instance as unknown as { zoom(): Promise<unknown> };
      await Promise.all([client.zoom(), client.zoom()]);
      expect(fetch).toHaveBeenCalledTimes(1);
      const stored = JSON.parse(
        sql
          .exec<{ value: string }>(
            "SELECT value FROM config WHERE key='connection:zoom'",
          )
          .one().value,
      );
      expect(stored.startsWith("v1.")).toBe(true);
      expect(await unseal(stored, legacy, "connection:zoom")).toMatchObject({
        refreshToken: "rotated",
      });
      await expect(
        unseal(stored, legacy, "connection:google"),
      ).rejects.toThrow();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
