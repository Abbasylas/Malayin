import { expect, test, type Page } from "@playwright/test";

// Order lifecycle, tracking, simulated notifications and the confirmation animation.
// Everything is the browser-local demo workspace; no email, payment or database is involved.
const password = process.env.DEMO_ADMIN_PASSWORD ?? "malayin123";
const L = {
  en: {
    add: "Add to cart",
    fill: "Fill sample details",
    next: "Continue",
    place: "Place demo order",
    title: "Demo order confirmed",
  },
  ar: {
    add: "أضف إلى السلة",
    fill: "تعبئة بيانات تجريبية",
    next: "متابعة",
    place: "تأكيد الطلب التجريبي",
    title: "تم تأكيد الطلب التجريبي",
  },
} as const;
type Lang = keyof typeof L;

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) =>
    expect.soft(error.message, "Uncaught exception in " + page.url()).toBe(""),
  );
});

async function go(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.ok(), path).toBeTruthy();
  await expect(page.locator("html")).toHaveAttribute(
    "dir",
    path.startsWith("/en") ? "ltr" : "rtl",
  );
  await page.evaluate(() => document.fonts.ready);
}
async function overflow(page: Page) {
  const excess = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(excess, page.url() + " horizontal overflow").toBeLessThanOrEqual(1);
}
async function shot(page: Page, name: string) {
  if (process.env.SHOT_DIR)
    await page.screenshot({ path: `${process.env.SHOT_DIR}/${name}.png`, fullPage: true });
}
/** Guest checkout of book 0; returns the order reference shown on the confirmation. */
async function placeOrder(page: Page, lang: Lang, email = "guest@example.test") {
  const w = L[lang];
  await go(page, `/${lang}/book/0`);
  await page.getByRole("button", { name: w.add, exact: true }).first().click();
  await expect(page.getByText(lang === "en" ? "View cart" : "عرض السلة").first()).toBeVisible();
  await go(page, `/${lang}/checkout`);
  const fill = page.getByRole("button", { name: w.fill });
  // The basket is saved a moment after the click; reload once if checkout opened before that.
  if (!(await fill.waitFor({ timeout: 4_000 }).then(() => true, () => false))) await page.reload();
  await fill.click();
  // Checkout may or may not ask for an email (guests can order without one).
  const field = page.locator('input[name="email"]');
  if (await field.isVisible()) await field.fill(email);
  const place = page.getByRole("button", { name: w.place });
  for (let i = 0; i < 5 && !(await place.isVisible()); i++)
    await page.getByRole("button", { name: w.next, exact: true }).click();
  await page.getByRole("checkbox").check();
  await place.click();
  await expect(page.getByRole("heading", { name: w.title })).toBeVisible();
  return (await page.getByTestId("confirm-ref").innerText()).trim();
}
/** Latin reference, even when the page shows Arabic-Indic digits. */
const latin = (v: string) =>
  v.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
async function adminLogin(page: Page) {
  await go(page, "/en/admin");
  const field = page.getByLabel("Demo admin password");
  const reset = page.getByRole("button", { name: "Reset demo" });
  await expect(field.or(reset)).toBeVisible();
  // The administrator cookie persists in this browser context, so later visits are already signed in.
  if (await field.isVisible({ timeout: 3_000 }).catch(() => false)) {
    await page.getByLabel("Admin username").fill("malayin");
    await field.fill(password);
    await page.getByRole("button", { name: "Admin login" }).click();
  }
  await expect(page.getByRole("button", { name: "Reset demo" })).toBeVisible();
}
const card = (page: Page, ref: string) =>
  page.getByRole("article", { name: new RegExp(ref.replace(/[٠-٩]/g, "\\d")) }).first();
async function stockOfFirstBook(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number | null>((resolve) => {
        const open = indexedDB.open("malayin-demo");
        open.onsuccess = () => {
          const get = open.result
            .transaction("workspace")
            .objectStore("workspace")
            .get("state");
          get.onsuccess = () => resolve(get.result?.products?.[0]?.stock ?? null);
          get.onerror = () => resolve(null);
        };
        open.onerror = () => resolve(null);
      }),
  );
}

test("Guest order is advanced by the administrator and tracked by the customer, then returned", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const started = Date.now();
  const ref = await placeOrder(page, "en");

  // Confirmation: focus, one polite announcement, parcel then mark with a separate check.
  await expect(page.getByRole("heading", { name: L.en.title })).toBeFocused();
  await expect(page.locator('[aria-live="polite"]').first()).toContainText(ref);
  await expect(page.getByTestId("confirm-cod")).toContainText("Cash on delivery");
  await expect(page.getByTestId("parcel")).toBeAttached();
  await expect(page.getByTestId("mark").locator('img[src="/logo.jpg.webp"]')).toBeAttached();
  await expect(page.getByTestId("check")).toBeAttached();
  await expect(page.getByTestId("confirmation")).toHaveAttribute("data-phase", "done", {
    timeout: 8_000,
  });
  expect(Date.now() - started).toBeGreaterThan(0);

  // Tracking by reference.
  await page.getByTestId("track-link").click();
  await expect(page).toHaveURL(new RegExp("/en/account\\?order=" + ref));
  await expect(page.getByTestId("order-status")).toHaveText("Placed");
  await expect(page.getByTestId("timeline").locator('[aria-current="step"]')).toContainText("Placed");
  await expect(page.getByTestId("notice")).toHaveCount(1);
  await expect(page.getByTestId("notice").first()).toContainText("Demonstration · not sent");
  await expect(page.getByTestId("cod-status")).toContainText("Pending");

  // Administrator advances through the lifecycle in the same browser.
  await adminLogin(page);
  const admin = card(page, ref);
  for (const step of ["Confirmed", "Preparing", "Out for delivery", "Delivered"]) {
    await admin.getByLabel("Order status").selectOption({ label: step });
    await expect(admin.getByTestId("order-status")).toHaveText(step);
  }
  await expect(admin.getByTestId("cod-status")).toContainText("Collected");

  // Outbox lists demo-labelled notices.
  await page.getByRole("button", { name: /^outbox$/i }).click();
  await expect(page.getByTestId("outbox")).toContainText("No email or WhatsApp message was sent");
  expect(await page.getByTestId("notice").count()).toBeGreaterThanOrEqual(5);
  for (const text of await page.getByTestId("notice").allInnerTexts())
    expect(text).toMatch(/demonstration · not sent/i);
  await expect(page.getByTestId("outbox")).toContainText("Order " + ref + " delivered");

  // The customer sees the changes after switching roles; return window is open.
  await go(page, `/en/account?order=${ref}`);
  await expect(page.getByTestId("order-status")).toHaveText("Delivered");
  await expect(page.getByTestId("cod-status")).toContainText("Collected");
  await expect(page.getByTestId("notice")).toHaveCount(5);
  await page.getByTestId("request-return").click();
  await expect(page.getByRole("alertdialog")).toContainText("whole order");
  await expect(page.getByTestId("confirm-request")).toBeFocused();
  await page.getByTestId("confirm-request").click();
  await expect(page.getByTestId("order-status")).toHaveText("Return requested");
  await expect(page.getByTestId("request-return")).toHaveCount(0);

  // Administrator rejects once (back to Delivered), the customer asks again, then approval and receipt.
  await adminLogin(page);
  await card(page, ref).getByLabel("Order status").selectOption({ label: "Decline request" });
  await expect(card(page, ref).getByTestId("order-status")).toHaveText("Delivered");
  await go(page, `/en/account?order=${ref}`);
  await page.getByTestId("request-return").click();
  await page.getByTestId("confirm-request").click();
  await expect(page.getByTestId("order-status")).toHaveText("Return requested");
  await adminLogin(page);
  await card(page, ref).getByLabel("Order status").selectOption({ label: "Approve return" });
  await card(page, ref).getByLabel("Order status").selectOption({ label: "Mark return received" });
  await expect(card(page, ref).getByTestId("order-status")).toHaveText("Returned");
  await expect(card(page, ref).getByTestId("refund-status")).toContainText("Refunded (simulated)");
});

test("The administrator can pick any status, including jumping ahead and stepping back", async ({ page }) => {
  const ref = await placeOrder(page, "en");
  await adminLogin(page);
  const admin = card(page, ref);
  await admin.getByLabel("Order status").selectOption({ label: "Delivered" });
  await expect(admin.getByTestId("order-status")).toHaveText("Delivered");
  await admin.getByLabel("Order status").selectOption({ label: "Preparing" });
  await expect(admin.getByTestId("order-status")).toHaveText("Preparing");
  await expect(admin.getByLabel("Order status").locator("option")).toHaveCount(10); // placeholder + the nine other statuses
});

test("Approved cancellation restores stock exactly once and a rejection keeps it held", async ({
  page,
}) => {
  test.setTimeout(120_000);
  const ref = await placeOrder(page, "en");
  const held = await stockOfFirstBook(page);
  expect(held).not.toBeNull();

  await page.getByTestId("track-link").click();
  await page.getByTestId("request-cancel").click();
  await page.getByRole("button", { name: "Keep the order as it is" }).click();
  await expect(page.getByTestId("order-status")).toHaveText("Placed");
  await page.getByTestId("request-cancel").click();
  await page.getByTestId("confirm-request").click();
  await expect(page.getByTestId("order-status")).toHaveText("Cancellation requested");
  expect(await stockOfFirstBook(page)).toBe(held);

  // Reject: order returns to Placed, stock unchanged.
  await adminLogin(page);
  await card(page, ref).getByLabel("Order status").selectOption({ label: "Decline request" });
  await expect(card(page, ref).getByTestId("order-status")).toHaveText("Placed");
  expect(await stockOfFirstBook(page)).toBe(held);

  // Ask again and approve: stock comes back once.
  await go(page, `/en/account?order=${ref}`);
  await page.getByTestId("request-cancel").click();
  await page.getByTestId("confirm-request").click();
  await expect(page.getByTestId("order-status")).toHaveText("Cancellation requested");
  await adminLogin(page);
  await card(page, ref).getByLabel("Order status").selectOption({ label: "Approve cancellation" });
  await expect(card(page, ref).getByTestId("order-status")).toHaveText("Cancelled");
  expect(await stockOfFirstBook(page)).toBe(held! + 1);
  await expect(card(page, ref).getByLabel("Order status").locator("option", { hasText: "Approve cancellation" })).toHaveCount(0);
  await page.reload();
  await expect(card(page, ref).getByTestId("order-status")).toHaveText("Cancelled");
  expect(await stockOfFirstBook(page)).toBe(held! + 1);
  await expect(card(page, ref).getByTestId("cod-status")).toContainText("Not collected");
});

test("Customers see only their own orders and can sign out", async ({ page }) => {
  const ref = await placeOrder(page, "en");
  await go(page, "/en/account");
  // The demo account (a different customer) does not list this guest order.
  await page.getByRole("tab", { name: "Sign in" }).click();
  await page.getByRole("button", { name: "Use the ready-made demo account" }).click();
  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByTestId("order").first()).toBeVisible();
  await expect(page.getByTestId("order").filter({ hasText: ref })).toHaveCount(0);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByRole("tab", { name: "Track an order" }).click();
  await page.getByLabel("Order reference (e.g. ML-00000000)").fill("ML-00000000");
  await page.getByRole("button", { name: "Track order", exact: true }).click();
  await expect(page.getByRole("alert").first()).toContainText("No order with this reference");
  await page.getByRole("button", { name: "My account and orders" }).click();
  await page.getByLabel("Order reference (e.g. ML-00000000)").fill(ref.toLowerCase());
  await page.getByRole("button", { name: "Track order", exact: true }).click();
  await expect(page.getByTestId("order-ref")).toHaveText(ref);
  await expect(page.getByTestId("notice-list")).toBeVisible();
});

for (const lang of ["ar", "en"] as const) {
  for (const width of [390, 1440]) {
    test(`Confirmation, tracking and outbox fit ${width}px in ${lang}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      const ref = await placeOrder(page, lang);
      await expect(page.getByTestId("parcel")).toBeAttached();
      await expect(page.getByTestId("confirmation")).toHaveAttribute("data-phase", "done", {
        timeout: 8_000,
      });
      if (lang === "ar") expect(ref).toMatch(/[٠-٩]/);
      await overflow(page);
      await shot(page, `confirm-${lang}-${width}`);

      await page.getByTestId("track-link").click();
      await expect(page.getByTestId("order-status")).toBeVisible();
      await overflow(page);
      await shot(page, `track-${lang}-${width}`);

      await adminLogin(page);
      await card(page, latin(ref)).getByLabel("Order status").selectOption({ label: "Confirmed" });
      await page.getByRole("button", { name: /^outbox$/i }).click();
      await expect(page.getByTestId("outbox")).toBeVisible();
      await overflow(page);
      await shot(page, `outbox-${lang}-${width}`);
      await go(page, `/${lang}/account?order=${latin(ref)}`);
      await expect(page.getByTestId("timeline")).toBeVisible();
      await shot(page, `track2-${lang}-${width}`);
      await overflow(page);
    });
  }
}

test("Confirmation animation is skipped under reduced motion but the receipt is immediate", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await placeOrder(page, "en");
  await expect(page.getByTestId("confirmation")).toHaveAttribute("data-phase", "done");
  await expect(page.getByTestId("parcel")).toHaveCount(0);
  await expect(page.getByTestId("mark").locator("img")).toBeVisible();
  await expect(page.getByTestId("check")).toBeVisible();
  await expect(page.getByTestId("confirm-ref")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF" })).toBeVisible();
  const animations = await page
    .getByTestId("confirmation")
    .evaluate((el) => el.getAnimations({ subtree: true }).filter((a) => a.playState === "running").length);
  expect(animations).toBe(0);
});
