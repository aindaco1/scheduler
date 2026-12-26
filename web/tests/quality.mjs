import { auditPage } from "./accessibility.mjs";
import assert from "node:assert/strict";

async function checkSelectFocus(page, base, bookingPath) {
  async function expectRing(control, visible) {
    const state = await control.evaluate((el) => {
      const css = getComputedStyle(el);
      return {
        focused: document.activeElement === el,
        outlined:
          css.outlineStyle !== "none" && parseFloat(css.outlineWidth) > 0,
      };
    });
    assert.deepEqual(
      state,
      { focused: true, outlined: visible },
      String(control),
    );
  }
  async function choose(control, value, label) {
    if (label) await label.tap();
    else await control.click();
    await expectRing(control, false);
    // selectOption changes the value without dismissing the native popup.
    // Close it by pointer so the next key goes to the page on every platform.
    if (await control.evaluate((el) => el.matches(":open"))) {
      await control.click();
    }
    await control.selectOption(value);
  }

  await page.goto(base + bookingPath);
  await page.getByRole("button", { name: /Meet in person/ }).click();
  const location = page.locator("[data-location]");
  const zone = page.locator("[data-zone]");
  await choose(location, "studio");
  await page.locator("[data-slot]").first().waitFor();
  await expectRing(location, false);
  await page.keyboard.press("Tab");
  await expectRing(zone, true);
  await choose(zone, "Asia/Tokyo");
  await page.locator("[data-slot]").first().waitFor();
  await expectRing(zone, false);
  await page.keyboard.press("Shift+Tab");
  await expectRing(location, true);
  await choose(location, "studio");
  await expectRing(location, false);
  await page.keyboard.press("ArrowUp");
  await expectRing(location, true);

  await page.goto(base + "/es/admin/");
  await page.locator("#tab-settings").click();
  const history = page.locator("#past-window");
  await choose(history, "30", page.locator('label[for="past-window"]'));
  await expectRing(history, false);
  await page.emulateMedia({ forcedColors: "active" });
  await expectRing(history, true);
  await page.emulateMedia({ forcedColors: "none" });
  await expectRing(history, false);
  await page.keyboard.press("ArrowUp");
  await expectRing(history, true);
  await page.locator("#tab-availability").click();
  const schedule = page.locator('[data-setting="timezone"]');
  await choose(schedule, "Asia/Tokyo");
  await expectRing(schedule, false);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expectRing(schedule, true);
}

export async function checkQuality(browser, base, apiFixture, bookingPath) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    hasTouch: true,
    reducedMotion: "reduce",
  });
  await context.route("**/api/**", apiFixture);
  const page = await context.newPage();
  try {
    await page.goto(base + bookingPath);
    await page.locator("[data-type]").first().waitFor();
    await page.keyboard.press("Tab");
    assert.equal(
      await page
        .locator(".skip-link")
        .evaluate((el) => el === document.activeElement),
      true,
      "Skip link is the first keyboard stop",
    );
    await page.keyboard.press("Enter");
    assert.equal(
      await page
        .locator("#main")
        .evaluate((el) => el === document.activeElement),
      true,
    );
    await page.locator("[data-type]").first().focus();
    await page.keyboard.press("Enter");
    await page.locator("[data-slot]").first().waitFor();
    await page.locator("[data-next]").focus();
    await page.keyboard.press("Enter");
    await page.locator("[data-slot-status] .sr-only").waitFor();
    assert.equal(
      await page
        .locator("[data-next]")
        .evaluate((el) => el === document.activeElement),
      true,
      "Available-date navigation retains keyboard focus",
    );
    assert.match(
      await page.locator("[data-slot-status]").textContent(),
      /available times|No openings/,
    );
    await page.locator("[data-prev]").focus();
    await page.keyboard.press("Enter");
    await page.locator("[data-slot-status] .sr-only").waitFor();
    assert.equal(
      await page
        .locator("[data-next]")
        .evaluate((el) => el === document.activeElement),
      true,
      "Disabled previous control moves focus to next",
    );
    await checkSelectFocus(page, base, bookingPath);
    for (const path of [
      bookingPath,
      "/es" + bookingPath,
      "/admin/",
      "/es/admin/",
      "/privacy/",
      "/es/privacy/",
    ]) {
      await page.goto(base + path);
      await page.waitForFunction(
        () =>
          document.querySelector("#app")?.getAttribute("aria-busy") !== "true",
      );
      await page.evaluate(
        () => (document.documentElement.style.fontSize = "200%"),
      );
      await page.setViewportSize({ width: 320, height: 850 });
      if (
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth + 1,
        )
      ) {
        await page.screenshot({
          path: "work/frontend/audit-overflow.png",
          fullPage: true,
        });
        console.log(
          await page.evaluate(() =>
            [...document.querySelectorAll("body *")]
              .filter((el) => el.getBoundingClientRect().right > innerWidth + 1)
              .slice(0, 15)
              .map((el) => ({
                tag: el.tagName,
                class: el.className,
                width: el.getBoundingClientRect().width,
              })),
          ),
        );
      }
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        `${path}: 200% text at 320px overflows`,
      );
      const violations = await auditPage(page);
      assert.deepEqual(
        violations,
        [],
        `${path}: reduced motion / high zoom accessibility`,
      );
    }
    await page.screenshot({
      path: "work/frontend/audit-spanish-privacy-200-percent.png",
      fullPage: true,
    });
    console.log(
      "Quality browser checks passed: skip link, date and dropdown focus, live announcements, 200% text, reduced motion, English/Spanish and WCAG scans.",
    );
  } finally {
    await context.close();
  }
}
