import assert from "node:assert/strict";
import { build } from "esbuild";

export async function checkEmails(browser, settings) {
  const bundled = await build({
    entryPoints: ["worker/src/email.ts"],
    bundle: true,
    format: "esm",
    platform: "node",
    write: false,
  });
  const { adminBookingEmail, bookingEmail, loginEmail } = await import(
    "data:text/javascript;base64," +
      Buffer.from(bundled.outputFiles[0].text).toString("base64")
  );
  const origin = "https://scheduler.example";
  const owner = "admin@example.test";
  const config = {
    ...settings,
    timezone: "America/Denver",
    brand: {
      ...settings.brand,
      name: "Fixture Studio",
      logoUrl: origin + "/logo.png",
    },
  };
  const context = await browser.newContext();
  const requests = [];
  await context.route("**/*", (route) => {
    requests.push(route.request().resourceType());
    return route.abort();
  });
  const page = await context.newPage();
  const cases = [
    {
      kind: "login",
      locale: "en",
      mail: loginEmail(
        owner,
        origin + "/admin/#login=fixture",
        config.brand.name + "x".repeat(86),
      ),
    },
  ];
  for (const locale of ["en", "es"])
    for (const mode of ["meet", "zoom", "in-person"]) {
      const studio = mode === "in-person";
      const booking = {
        id: "synthetic-booking",
        name: "Fixture Guest",
        email: "guest-" + "x".repeat(50) + "@example.test",
        typeName: locale === "es" ? "Una conversación" : "A conversation",
        start: Date.parse("2026-10-14T16:30:00Z"),
        end: Date.parse("2026-10-14T17:30:00Z"),
        timezone: "Asia/Tokyo",
        locale,
        mode,
        location: studio ? "123 Example Street" : "",
        locationInstructions: studio ? "Fixture entrance" : "",
        joinUrl: studio
          ? undefined
          : mode === "zoom"
            ? "https://us02web.zoom.us/j/123?pwd=sample&lang=en"
            : "https://meet.google.com/abc-defg-hij",
        topic:
          locale === "es" ? "Nota privada del invitado" : "Private guest note",
        changeMessage: "Message from host",
        managementToken: "must-not-be-shared",
      };
      cases.push({
        locale,
        mode,
        kind: "admin",
        mail: adminBookingEmail(booking, config, origin, owner),
      });
      for (const kind of ["confirmed", "reminder", "rescheduled", "cancelled"])
        cases.push({
          locale,
          mode,
          kind,
          mail: bookingEmail(booking, config, origin, "synthetic-token", kind),
        });
    }
  const fits = async () =>
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  try {
    for (const { kind, locale, mode, mail } of cases) {
      const admin = kind === "admin";
      assert.equal(mail.to === owner, admin || kind === "login");
      assert.ok(!mail.html.includes("must-not-be-shared"));
      assert.equal(
        /Private guest note|Nota privada del invitado/.test(mail.html),
        admin,
      );
      assert.equal(
        mail.html.includes("synthetic-token"),
        ["confirmed", "rescheduled", "reminder"].includes(kind),
      );
      for (const width of [320, 768])
        for (const colorScheme of ["light", "dark"]) {
          await page.setViewportSize({ width, height: 900 });
          await page.emulateMedia({ colorScheme });
          await page.setContent(mail.html);
          const main = page.locator("main");
          assert.equal(await page.locator("html").getAttribute("lang"), locale);
          assert.equal(await main.locator("h1").count(), 1);
          assert.equal(
            await main.evaluate((el) => getComputedStyle(el).backgroundColor),
            colorScheme === "dark" ? "rgb(28, 28, 28)" : "rgb(255, 255, 255)",
          );
          const visible = await main.innerText();
          assert.match(visible, /Fixture Studio/);
          if (admin) {
            assert.match(visible, /America\/Denver/);
            assert.match(visible, /10:30/);
            assert.equal(
              await page.locator(".action").getAttribute("href"),
              origin + (locale === "es" ? "/es" : "") + "/admin/",
            );
          } else if (kind !== "login") assert.match(visible, /Asia\/Tokyo/);
          const links = page.getByRole("link");
          const video = mode === "meet" || mode === "zoom";
          assert.equal(
            await links.count(),
            kind === "cancelled" ? 0 : video ? 2 : 1,
          );
          assert.equal(
            await page.locator(".action").count(),
            kind === "cancelled" ? 0 : 1,
          );
          if (kind !== "cancelled")
            assert.ok(
              (await page.locator(".action").boundingBox()).height >= 44,
            );
          for (const link of await links.all()) {
            assert.ok(mail.text.includes(await link.getAttribute("href")));
            await page.keyboard.press("Tab");
            assert.ok(
              await link.evaluate((el) => document.activeElement === el),
            );
          }
          await fits();
          if (admin && mode === "in-person" && colorScheme === "light")
            await page.screenshot({
              path: `work/frontend/admin-booking-email-${locale}-${width}.png`,
              fullPage: true,
            });
          if (width === 320) {
            await page
              .locator("head style")
              .evaluateAll((styles) => styles.forEach((s) => s.remove()));
            await page.addStyleTag({
              content: "main,main *{font-size:32px!important}",
            });
            await fits();
          }
        }
    }
    assert.deepEqual(requests, []);
  } finally {
    await context.close();
  }
  console.log(
    `Transactional email passed: ${cases.length} synthetic messages in both themes at 320 and 768 px.`,
  );
}
