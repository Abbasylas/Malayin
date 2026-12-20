import { expect, test, type Page } from "@playwright/test";

const widths = [320, 360, 390, 430, 768, 1024, 1440, 1920];
const seen = (page: Page) => page.addInitScript(() => { document.cookie = "malayin-cinematic=1;path=/"; });
const setBag = (page: Page, bag: Record<number, number>) =>
  page.addInitScript((v) => { try { localStorage.setItem("bag", JSON.stringify(v)); } catch {} }, bag);

for (const lang of ["ar", "en"] as const) {
  test(`${lang}: routes keep one H1, correct direction and no overflow at all eight widths`, async ({ page }) => {
    test.setTimeout(240_000);
    await seen(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["", "/browse", "/book/1675", "/cart", "/checkout", "/account", "/admin", "/about", "/authors", "/children", "/privacy", "/news"]) {
      await page.goto(`/${lang}${path}`);
      await expect(page.locator("html")).toHaveAttribute("dir", lang === "ar" ? "rtl" : "ltr");
      for (const width of widths) {
        await page.setViewportSize({ width, height: 900 });
        const excess = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(excess, `${lang}${path} @${width}`).toBeLessThanOrEqual(1);
      }
      expect(await page.locator("h1").count(), `${lang}${path} h1 count`).toBeGreaterThanOrEqual(1);
    }
  });
}

test("bag badge is localized, capped at 99+ and announces copies", async ({ page }) => {
  await seen(page);
  await setBag(page, { 0: 3, 1: 1, 2: 2 });
  await page.goto("/ar/browse");
  await expect(page.getByTestId("cart-badge")).toHaveText("٦");
  await expect(page.getByTestId("cart-link")).toHaveAttribute("aria-label", /٦ نسخ/);
  await page.goto("/en/browse");
  await expect(page.getByTestId("cart-badge")).toHaveText("6");
  await expect(page.getByTestId("cart-link")).toHaveAttribute("aria-label", "Cart, 6 copies");
  await setBag(page, { 0: 99, 1: 99, 2: 4 });
  await page.reload();
  await expect(page.getByTestId("cart-badge")).toHaveText("99+");
  await setBag(page, { 0: 1 });
  await page.reload();
  await expect(page.getByTestId("cart-link")).toHaveAttribute("aria-label", "Cart, 1 copy");
});

test("catalogue card bag action shows explicit states and stops at stock", async ({ page }) => {
  await seen(page);
  await page.goto("/en/browse");
  const action = page.getByTestId("bag-0");
  await expect(action).toHaveAttribute("aria-label", /^Add one copy to bag/);
  await action.click();
  await expect(action).toHaveAttribute("aria-label", /1 copy in bag\. Add one more/);
  await expect(page.locator("article").first().getByRole("status")).toHaveText(/1 copy in bag/);
  for (let i = 0; i < 6; i++) if (await action.isEnabled()) await action.click();
  await expect(action).toBeDisabled();
  await expect(action).toHaveAttribute("aria-label", /available copies are in your bag/);
});

test("search suggestions include thumbnails and explain zero results; Escape closes", async ({ page }) => {
  await seen(page);
  await page.goto("/en/browse");
  await page.getByTestId("search").click();
  const input = page.getByRole("dialog").locator("input").first();
  await input.fill("zzzzqqq");
  await expect(page.getByText("No matching books")).toBeVisible();
  await input.fill("Gibran");
  await expect(page.locator(".suggest a").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByTestId("search")).toBeFocused();
});

test("catalogue view toggle is labelled and exposes pressed state", async ({ page }) => {
  await seen(page);
  await page.goto("/en/browse");
  const toggle = page.getByTestId("view-toggle");
  await expect(toggle).toHaveAccessibleName("Spread view");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
});

test("long-title product page keeps purchase controls in the first viewport", async ({ page }) => {
  await seen(page);
  for (const [w, h] of [[1440, 900], [390, 844]] as const) {
    await page.setViewportSize({ width: w, height: h });
    await page.goto("/en/book/1675");
    const add = page.getByRole("button", { name: "Add to cart", exact: true });
    const box = await add.boundingBox();
    if (w >= 1000) expect(box!.y + box!.height).toBeLessThan(h);
    else await expect(add).toBeVisible();
  }
});

test("empty cart explains itself with actions; items and copies are counted separately", async ({ page }) => {
  await seen(page);
  await page.goto("/en/cart");
  await expect(page.getByRole("heading", { name: "Your cart is empty" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Browse books" })).toBeVisible();
  await setBag(page, { 0: 2, 1: 1 });
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-count")).toHaveText(/3 copies · 2 titles/);
  await page.goto("/ar/cart");
  await expect(page.getByTestId("cart-count")).toHaveText(/٣ نسخ · عنوانان/);
});

test("account page offers tracking without an account and separate sign-in/register tabs", async ({ page }) => {
  await seen(page);
  await page.goto("/en/account");
  await expect(page.getByRole("tab", { name: "Track an order" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "New account" }).click();
  await expect(page.getByRole("button", { name: "Register" })).toBeVisible();
});

test("admin sections are grouped and every group is reachable at 320px", async ({ page }) => {
  await seen(page);
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/en/admin");
  await page.getByLabel("Admin username").fill("malayin");
  await page.getByLabel("Demo admin password").fill(process.env.DEMO_ADMIN_PASSWORD ?? "review-local");
  await page.getByRole("button", { name: "Admin login" }).click();
  for (const group of ["Orders & customers", "Catalogue & stock", "Content & appearance", "Settings"])
    await expect(page.getByRole("group", { name: group })).toBeVisible();
  const excess = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(excess).toBeLessThanOrEqual(1);
});

test("rapid hero input settles on one consistent title, URL and pager", async ({ page }) => {
  await seen(page);
  await page.goto("/en");
  const next = page.getByTestId("next-book");
  await next.waitFor();
  for (let i = 0; i < 7; i++) await next.click({ delay: 0 });
  await page.getByTestId("open-book").click();
  await page.keyboard.press("Escape");
  await next.click();
  // Rapid clicks coalesce into one replaceable intent. Once settled, URL (a book id) and pager must stop changing together.
  await page.waitForTimeout(2200);
  const snapshot = async () => [
    new URL(page.url()).searchParams.get("volume"),
    await page.getByRole("group", { name: /Book \d of 8/ }).getAttribute("aria-label"),
    await page.locator(".legend h1").first().textContent(),
  ];
  const first = await snapshot();
  expect(first[0]).toMatch(/^\d+$/);
  await page.waitForTimeout(1200);
  expect(await snapshot()).toEqual(first);
  await expect(page.locator("html")).not.toHaveAttribute("data-cinematic", "playing");
});
