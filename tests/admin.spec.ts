import { expect, test, type Page } from "@playwright/test";

/**
 * Administration slice. Each test runs in a fresh browser context, so it starts from the
 * seeded sample workspace. Run every flow in English at 1440px and in Arabic at 390px.
 */
const PASSWORD = process.env.DEMO_ADMIN_PASSWORD ?? "review-local";
const modes = [
  { lang: "en", en: true, width: 1440 },
  { lang: "ar", en: false, width: 390 },
] as const;
type Mode = (typeof modes)[number];

const words = {
  password: ["كلمة مرور تجريبية", "Demo admin password"],
  login: ["دخول الإدارة", "Admin login"],
  reset: ["إعادة ضبط العرض", "Reset demo"],
  sections: ["أقسام الإدارة", "Admin sections"],
  add: ["إضافة كتاب", "Add demo book"],
  edit: ["تعديل", "Edit"],
  save: ["حفظ", "Save"],
  price: ["السعر بالدولار", "USD price"],
  stock: ["المخزون", "Stock"],
  def: ["استعادة الافتراضي", "Reset to default"],
  section: ["المجموعة", "Section"],
  search: ["بحث", "Search"],
  tab: {
    orders: ["الطلبات", "Orders"],
    overview: ["نظرة عامة", "Overview"],
    products: ["الكتب", "Books"],
    customers: ["العملاء", "Customers"],
    outbox: ["الإشعارات", "Outbox"],
    shipping: ["التوصيل", "Delivery"],
    content: ["النصوص", "Text"],
    media: ["الصور", "Images"],
    opening: ["الافتتاح", "Opening"],
  },
} as const;
const w = (m: Mode, pair: readonly [string, string]) => pair[+m.en];

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) =>
    expect.soft(error.message, "Uncaught exception in " + page.url()).toBe(""),
  );
});

async function noOverflow(page: Page) {
  const excess = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(excess, page.url() + " horizontal overflow").toBeLessThanOrEqual(1);
}
async function enter(page: Page, m: Mode, path = "admin") {
  await page.setViewportSize({ width: m.width, height: m.width < 500 ? 844 : 900 });
  await page.goto(`/${m.lang}/${path}`);
  await page.getByLabel(m.en ? "Admin username" : "اسم المستخدم").fill("malayin");
  await page.getByLabel(w(m, words.password)).fill(PASSWORD);
  await page.getByRole("button", { name: w(m, words.login) }).click();
  await expect(page.getByRole("button", { name: w(m, words.reset) })).toBeVisible();
}
const openTab = (page: Page, m: Mode, key: keyof typeof words.tab) =>
  page
    .getByRole("navigation", { name: w(m, words.sections) })
    .getByRole("button", { name: w(m, words.tab[key]), exact: true })
    .click();
const editor = (page: Page) => page.getByTestId("product-editor");

for (const m of modes) {
  test.describe(`${m.lang} ${m.width}px`, () => {
    test("login gates the administration and shows the local-data label", async ({ page }) => {
      await page.setViewportSize({ width: m.width, height: 844 });
      await page.goto(`/${m.lang}/admin`);
      await expect(page.getByLabel(w(m, words.password))).toBeVisible();
      await expect(page.getByRole("button", { name: w(m, words.reset) })).toHaveCount(0);
      await expect(page.getByRole("navigation", { name: w(m, words.sections) })).toHaveCount(0);
      await page.getByLabel(w(m, words.password)).fill("wrong-password");
      await page.getByRole("button", { name: w(m, words.login) }).click();
      await expect(page.locator("main").getByRole("alert")).toBeVisible();
      await expect(page.getByRole("button", { name: w(m, words.reset) })).toHaveCount(0);
      // A stateless validator refuses writes without a session.
      const refused = await page.request.post("/api/demo/command", {
        data: {
          state: { version: 0, products: {}, orders: [], customers: [], settings: { beirut: 300, elsewhere: 500, opening: 1 }, content: {}, media: {} },
          command: { type: "settings", settings: { beirut: 1, elsewhere: 1, opening: 1 } },
        },
      });
      expect(refused.status()).toBe(400);
      await noOverflow(page);
      await enter(page, m);
      await expect(page.getByRole("button", { name: w(m, words.reset) })).toBeVisible();
      await expect(page.locator("main")).toContainText(m.en ? "Demo value" : "قيمة تجريبية");
    });

    test("overview figures are labelled as local demo data", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "overview");
      const overview = page.getByTestId("admin-overview");
      await expect(overview).toContainText(m.en ? "Orders by status" : "الطلبات حسب الحالة");
      await expect(overview).toContainText(m.en ? "Top purchased titles" : "الأكثر شراءً");
      await expect(overview).toContainText(m.en ? "Sold out" : "نافد");
      const tags = overview.getByText(m.en ? "Local demo data" : "بيانات تجريبية محلية");
      expect(await tags.count()).toBeGreaterThanOrEqual(3);
      await noOverflow(page);
    });

    test("every section fits the viewport", async ({ page }) => {
      await enter(page, m);
      for (const key of Object.keys(words.tab) as (keyof typeof words.tab)[]) {
        await openTab(page, m, key);
        await page.waitForTimeout(150);
        await noOverflow(page);
      }
    });

    test("price and stock edits reach the storefront and survive a refresh", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "products");
      const row = page.getByTestId("admin-product-2");
      await row.getByRole("button", { name: w(m, words.edit) }).click();
      // Source titles keep their identity: text fields are read-only, price and stock are editable.
      await expect(editor(page).locator("input[dir=ltr]").first()).toBeDisabled();
      await editor(page).getByLabel(w(m, words.price)).fill("7.77");
      await editor(page).getByLabel(w(m, words.stock)).fill("4");
      await editor(page).getByRole("button", { name: w(m, words.save), exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Book saved." : "تم حفظ الكتاب." })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("button", { name: w(m, words.reset) })).toBeVisible();
      await openTab(page, m, "products");
      await expect(page.getByTestId("admin-product-2")).toContainText(m.en ? "$7.77" : "٧٫٧٧");
      await expect(page.getByTestId("admin-product-2")).toContainText(m.en ? "Stock 4" : "المخزون ٤");
      await page.goto(`/${m.lang}/book/2`);
      await expect(page.locator("main")).toContainText(m.en ? "$7.77" : "٧٫٧٧");
      await noOverflow(page);
    });

    test("search finds a book by title, stable ID or code and can add a demo book", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "products");
      const search = page.getByRole("textbox", { name: w(m, words.search) });
      await search.fill("08515");
      expect(await page.locator('[data-testid^="admin-product-"]').count()).toBeGreaterThanOrEqual(2);
      await search.fill("");
      await page.getByRole("button", { name: w(m, words.add) }).click();
      await editor(page).getByLabel(m.en ? "Title AR" : "العنوان AR").fill("كتاب المراجعة");
      await editor(page).getByLabel(m.en ? "Title EN" : "العنوان EN").fill("Review Test Book");
      await editor(page).getByLabel(w(m, words.price)).fill("5.50");
      await editor(page).getByLabel(w(m, words.stock)).fill("3");
      await editor(page).getByRole("button", { name: w(m, words.save), exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Book saved." : "تم حفظ الكتاب." })).toBeVisible();
      await search.fill("1730");
      await expect(page.getByTestId("admin-product-1730")).toContainText("DEMO-1730");
      await page.goto(`/${m.lang}/browse`);
      await expect(page.locator("main")).toContainText(m.en ? "Review Test Book" : "كتاب المراجعة");
      await page.reload();
      await expect(page.locator("main")).toContainText(m.en ? "Review Test Book" : "كتاب المراجعة");
      await noOverflow(page);
    });

    test("editing storefront text renders at once, persists and resets", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "content");
      const field = page.getByTestId("field-home-story-title");
      await field.locator("summary").click();
      await field.locator('input[lang="ar"], textarea[lang="ar"]').fill("رحلتنا المعدّلة");
      await field.locator('input[lang="en"], textarea[lang="en"]').fill("Our edited journey");
      // Side-by-side preview shows both languages before saving.
      await expect(field.locator('p[lang="en"]')).toHaveText("Our edited journey");
      await expect(field.locator('p[lang="ar"]')).toHaveText("رحلتنا المعدّلة");
      await field.getByRole("button", { name: w(m, words.save), exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Text saved." : "تم حفظ النص." })).toBeVisible();
      await page.goto(`/${m.lang}`);
      const heading = page.getByRole("heading", { name: m.en ? "Our edited journey" : "رحلتنا المعدّلة" });
      await expect(heading).toBeVisible();
      await page.reload();
      await expect(heading).toBeVisible();
      // The footer and policy pages read the same registry.
      await page.goto(`/${m.lang}/admin`);
      await openTab(page, m, "content");
      await page.getByLabel(w(m, words.section), { exact: true }).selectOption("footer");
      const footer = page.getByTestId("field-footer-about");
      await footer.locator("summary").click();
      await footer.locator('input[lang="en"], textarea[lang="en"]').fill("About us (edited)");
      await footer.locator('input[lang="ar"], textarea[lang="ar"]').fill("عنّا (معدّل)");
      await footer.getByRole("button", { name: w(m, words.save), exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Text saved." : "تم حفظ النص." })).toBeVisible();
      await page.goto(`/${m.lang}/contact`);
      await expect(page.locator("footer")).toContainText(m.en ? "About us (edited)" : "عنّا (معدّل)");
      // Reset to default.
      await page.goto(`/${m.lang}/admin`);
      await openTab(page, m, "content");
      const again = page.getByTestId("field-home-story-title");
      await again.locator("summary").click();
      await again.getByRole("button", { name: w(m, words.def) }).click();
      await page.goto(`/${m.lang}`);
      await expect(page.getByRole("heading", { name: m.en ? "Our story" : "مسيرتنا" })).toBeVisible();
      await noOverflow(page);
    });

    test("a policy edit renders while the draft notice stays protected", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "content");
      await page.getByLabel(w(m, words.section), { exact: true }).selectOption("policies");
      const field = page.getByTestId("field-policy-returns-1");
      await field.locator("summary").click();
      await field.locator('input[lang="en"], textarea[lang="en"]').fill("Edited returns paragraph.");
      await field.locator('input[lang="ar"], textarea[lang="ar"]').fill("فقرة إرجاع معدّلة.");
      await field.getByRole("button", { name: w(m, words.save), exact: true }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Text saved." : "تم حفظ النص." })).toBeVisible();
      await page.goto(`/${m.lang}/returns`);
      await expect(page.locator("article")).toContainText(m.en ? "Edited returns paragraph." : "فقرة إرجاع معدّلة.");
      await expect(page.locator("article")).toContainText(m.en ? "review draft" : "مسودة");
      await expect(page.locator("article")).toContainText(m.en ? "awaits publisher approval" : "المسودة تنتظر موافقة الدار");
    });

    test("images: choose artwork, upload a demo image, validate and reset", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "media");
      const hero = page.getByTestId("media-hero");
      await hero.locator('[data-art="/harbour.webp"]').click();
      await expect(hero.locator('[data-art="/harbour.webp"]')).toHaveAttribute("aria-pressed", "true");
      // Upload for the login artwork: a generated PNG.
      const png = await page.evaluate(async () => {
        const c = document.createElement("canvas");
        c.width = 240;
        c.height = 160;
        const x = c.getContext("2d")!;
        x.fillStyle = "#335577";
        x.fillRect(0, 0, 240, 160);
        const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/png"));
        return Array.from(new Uint8Array(await blob.arrayBuffer()));
      });
      const login = page.getByTestId("media-login");
      const input = login.locator('input[type="file"]');
      await input.setInputFiles({ name: "x.txt", mimeType: "text/plain", buffer: Buffer.from("not an image") });
      await expect(login.getByRole("alert")).toContainText(m.en ? "PNG, JPEG or WebP" : "PNG أو JPEG أو WebP");
      await input.setInputFiles({ name: "tiny.png", mimeType: "image/png", buffer: Buffer.from(await tiny(page)) });
      await expect(login.getByRole("alert")).toContainText(m.en ? "smaller than 64 px" : "٦٤ بكسل");
      await input.setInputFiles({ name: "login.png", mimeType: "image/png", buffer: Buffer.from(png) });
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Image saved." : "تم حفظ الصورة." })).toBeVisible();
      await page.reload();
      await expect(page.getByRole("button", { name: w(m, words.reset) })).toBeVisible();
      await openTab(page, m, "media");
      await expect(page.getByTestId("media-hero").locator('[data-art="/harbour.webp"]')).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByTestId("media-login")).toContainText(m.en ? "Uploaded image" : "صورة مرفوعة");
      // The uploaded image is the account login background; the hero uses the chosen artwork.
      await page.goto(`/${m.lang}/account`);
      await page.getByRole("tab", { name: m.en ? "Sign in" : "تسجيل الدخول" }).click();
      await expect
        .poll(() => page.locator('main [style*="blob:"]').count(), { timeout: 8000 })
        .toBeGreaterThan(0);
      await page.goto(`/${m.lang}`);
      await expect(page.locator('[style*="harbour.webp"]').first()).toBeAttached();
      // Reset restores defaults.
      await page.goto(`/${m.lang}/admin`);
      await openTab(page, m, "media");
      await page.getByTestId("media-login").getByRole("button", { name: w(m, words.def) }).click();
      await page.getByTestId("media-hero").getByRole("button", { name: w(m, words.def) }).click();
      await expect(page.getByTestId("media-hero")).toContainText(m.en ? "Default (built-in)" : "الافتراضي (الأصلي)");
      await noOverflow(page);
    });

    test("the opening book and its hero text can be edited", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "opening");
      await page
        .getByLabel(m.en ? "Book that opens the home page" : "الكتاب الذي تفتتح به الصفحة الرئيسية")
        .selectOption("2");
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Opening book changed." : "تم تغيير كتاب الافتتاح." })).toBeVisible();
      await page.getByLabel(m.en ? "Title EN" : "العنوان EN").fill("Opening Title EN");
      await page.getByLabel(m.en ? "Title AR" : "العنوان AR").fill("عنوان الافتتاح");
      await page.getByLabel(m.en ? "Caption EN" : "وصف قصير EN").fill("A short opening caption");
      await page.getByLabel(m.en ? "Caption AR" : "وصف قصير AR").fill("وصف افتتاحي قصير");
      await page.getByRole("button", { name: m.en ? "Save hero text" : "حفظ نص الواجهة" }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Hero text saved." : "تم حفظ نص الواجهة." })).toBeVisible();
      await page.goto(`/${m.lang}`);
      await expect(page.locator(".legend h1")).toContainText(m.en ? "Opening Title EN" : "عنوان الافتتاح");
      await expect(page.locator(".legend")).toContainText(m.en ? "A short opening caption" : "وصف افتتاحي قصير");
      await page.reload();
      await expect(page.locator(".legend h1")).toContainText(m.en ? "Opening Title EN" : "عنوان الافتتاح");
      await noOverflow(page);
      // Reset the text; the opening book setting remains.
      await page.goto(`/${m.lang}/admin`);
      await openTab(page, m, "opening");
      await page.getByRole("button", { name: w(m, words.def) }).click();
      await page.goto(`/${m.lang}`);
      await expect(page.locator(".legend h1")).not.toContainText(m.en ? "Opening Title EN" : "عنوان الافتتاح");
      await expect(page.locator(".legend")).not.toContainText(m.en ? "A short opening caption" : "وصف افتتاحي قصير");
    });

    test("delivery fees are editable and persist", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "shipping");
      const beirut = page.getByLabel(m.en ? "Beirut (USD)" : "بيروت (USD)", { exact: true });
      await expect(beirut).toHaveValue("3.00");
      await beirut.fill("4.25");
      await page.getByRole("button", { name: m.en ? "Save fees" : "حفظ الرسوم" }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Delivery fees saved." : "تم حفظ رسوم التوصيل." })).toBeVisible();
      await page.reload();
      await openTab(page, m, "shipping");
      await expect(page.getByLabel(m.en ? "Beirut (USD)" : "بيروت (USD)", { exact: true })).toHaveValue("4.25");
      await page.getByLabel(m.en ? "Beirut (USD)" : "بيروت (USD)", { exact: true }).fill("-1");
      await page.getByRole("button", { name: m.en ? "Save fees" : "حفظ الرسوم" }).click();
      await expect(page.locator("main").getByRole("alert")).toBeVisible();
    });

    test("restoring the sample seed asks first and undoes every edit", async ({ page }) => {
      await enter(page, m);
      await openTab(page, m, "shipping");
      await page.getByLabel(m.en ? "Beirut (USD)" : "بيروت (USD)", { exact: true }).fill("9.00");
      await page.getByRole("button", { name: m.en ? "Save fees" : "حفظ الرسوم" }).click();
      await openTab(page, m, "media");
      await page.getByTestId("media-hero").locator('[data-art="/beirut.webp"]').click();
      await openTab(page, m, "products");
      await page.getByRole("button", { name: w(m, words.add) }).click();
      await editor(page).getByLabel(m.en ? "Title EN" : "العنوان EN").fill("Temporary demo");
      await editor(page).getByRole("button", { name: w(m, words.save), exact: true }).click();
      await expect(page.getByTestId("admin-product-1730")).toBeVisible({ timeout: 2000 }).catch(() => {});
      // Dismissing the dialog changes nothing.
      let seen = "";
      page.once("dialog", (d) => {
        seen = d.message();
        void d.dismiss();
      });
      await page.getByRole("button", { name: w(m, words.reset) }).click();
      expect(seen).toContain(m.en ? "complete sample seed" : "النسخة التجريبية الكاملة");
      await openTab(page, m, "shipping");
      await expect(page.getByLabel(m.en ? "Beirut (USD)" : "بيروت (USD)", { exact: true })).toHaveValue("9.00");
      // Accepting restores it.
      page.once("dialog", (d) => void d.accept());
      await page.getByRole("button", { name: w(m, words.reset) }).click();
      await expect(page.getByRole("status").filter({ hasText: m.en ? "Sample seed restored." : "أُعيدت البيانات التجريبية." })).toBeVisible();
      await openTab(page, m, "shipping");
      await expect(page.getByLabel(m.en ? "Beirut (USD)" : "بيروت (USD)", { exact: true })).toHaveValue("3.00");
      await openTab(page, m, "media");
      await expect(page.getByTestId("media-hero")).toContainText(m.en ? "Default (built-in)" : "الافتراضي (الأصلي)");
      await openTab(page, m, "orders");
      await expect(page.locator('[data-testid="order"]').first()).toBeVisible();
      // Still signed in: the administrator credential is untouched.
      await expect(page.getByRole("button", { name: w(m, words.reset) })).toBeVisible();
    });
  });
}

/** A 10×10 PNG made in the page (smaller than the 64 px minimum). */
async function tiny(page: Page) {
  return page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 10;
    c.height = 10;
    c.getContext("2d")!.fillRect(0, 0, 10, 10);
    const blob: Blob = await new Promise((r) => c.toBlob((b) => r(b!), "image/png"));
    return Array.from(new Uint8Array(await blob.arrayBuffer()));
  });
}
