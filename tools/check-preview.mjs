import { chromium } from "playwright";
import { strict as assert } from "node:assert";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: width === 390 ? "reduce" : "no-preference",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (/^https?:/.test(r.url()))
        errors.push("External request " + r.url().slice(0, 100));
    });
    page.setDefaultTimeout(15000);
    const id = (key) => page.getByTestId(key);
    const click = (key) => id(key).click();
    await page.goto(
      new URL("../../Malayin-Preview.html", import.meta.url).href,
    );
    await id("open-book").waitFor();
    assert.equal(await page.locator("html").getAttribute("lang"), "ar");
    await page
      .locator(
        width === 1440 ? '[data-volume="ready"]' : '[data-volume="fallback"]',
      )
      .waitFor();
    await click("open-book");
    await click("next-book");
    await click("locale");
    await page.waitForSelector("html[lang=en]");
    await id("hero-detail").waitFor();
    assert.equal(await id("hero-detail").getAttribute("href"), "#/en/book/0");
    await click("hero-detail");
    await page
      .getByRole("button", { name: "Add to cart", exact: true })
      .click();
    await page
      .getByText(/View cart/)
      .first()
      .click();
    await page.getByText("Checkout", { exact: true }).first().click();
    await page.getByRole("button", { name: "Fill sample details" }).click();
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Place demo order" }).click();
    await page
      .getByRole("heading", { name: "Demo order confirmed" })
      .waitFor();
    // Reload: the order must persist in the browser-local workspace.
    await page.reload();
    await page.getByTestId("search").waitFor();
    await click("search");
    await page.locator("dialog[open] input").fill("Gibran");
    await page.locator("dialog[open] input").press("Enter");
    await page.waitForURL(/\/en\/search\?q=Gibran/);
    await id("wish-0").first().click();
    await page.locator("main input[type=search]").fill("Odyssey");
    await page.waitForURL(/q=Odyssey/);
    await click("locale");
    await page.waitForURL(/\/ar\/search\?q=Odyssey/);
    await page.locator("main input[type=search]").waitFor();
    assert.equal(
      await page.locator("main input[type=search]").inputValue(),
      "Odyssey",
    );
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    );
    assert.deepEqual(errors, []);
    console.log("Preview OK at " + width + "px");
    await page.close();
  }
} finally {
  await browser.close();
}
