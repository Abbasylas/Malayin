import { expect, test, type Page } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  page.on("pageerror", (error) =>
    expect.soft(error.message, "Uncaught exception in " + page.url()).toBe(""),
  );
});

async function visit(page: Page, path: string) {
  const response = await page.goto(path);
  expect(response?.ok(), path).toBeTruthy();
  const en = path.startsWith("/en");
  await expect(page.locator("html")).toHaveAttribute("dir", en ? "ltr" : "rtl");
  await expect(page.locator("body")).not.toContainText("Application error");
  await page.waitForFunction(
    (language) => document.cookie.includes("language=" + language),
    en ? "en" : "ar",
  );
  await page.evaluate(() => document.fonts.ready);
}

async function checkWidth(page: Page) {
  const excess = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(excess, page.url() + " horizontal overflow").toBeLessThanOrEqual(1);
}

test("Arabic first visit, English switch and persisted preference", async ({
  page,
}) => {
  await visit(page, "/");
  await page.getByTestId("locale").click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
});

test("Open a volume with keyboard, select the next publication and visit the details", async ({
  page,
}) => {
  await visit(page, "/en");
  await expect(page.locator("[data-volume=ready]")).toBeVisible({
    timeout: 20000,
  });
  const open = page.getByTestId("open-book");
  await open.focus();
  await page.keyboard.press("Enter");
  const details = page.getByTestId("hero-detail");
  await expect(details).toBeVisible();
  const first = await details.getAttribute("href");
  expect(first).toMatch(/^\/en\/book\/\d+/);
  await page.getByTestId("next-book").click();
  await expect(details).not.toHaveAttribute("href", first!);
  const target = await details.getAttribute("href");
  await details.click();
  await expect(page).toHaveURL(target!);
  await expect(page.locator("h1").first()).toBeVisible();
});

test("Reduced-motion and no-WebGL access, mobile menu and keyboard dismissal", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (
        this: HTMLCanvasElement,
        kind: string,
        options?: unknown,
      ) {
        return /webgl/i.test(kind)
          ? null
          : Reflect.apply(get, this, [kind, options]);
      },
    });
  });
  await visit(page, "/ar");
  await expect(page.locator("[data-volume=fallback]")).toBeVisible();
  await page.getByTestId("menu").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.getByTestId("open-book").click();
  await expect(page.getByTestId("hero-detail")).toBeVisible();
  await page.getByTestId("close-book").click();
  await expect(page.getByTestId("open-book")).toBeVisible();
  await checkWidth(page);
});

test("Search dialog, ISBN lookup, saved title across locales and reload", async ({
  page,
}) => {
  await visit(page, "/en/browse");
  await page.getByTestId("search").click();
  const field = page.getByRole("dialog").locator("input").first();
  await field.fill("5281006066064");
  await field.press("Enter");
  await expect(page).toHaveURL(/\/en\/search\?.*q=5281006066064/);
  await page.getByTestId("wish-0").first().click();
  await page.getByTestId("locale").click();
  await expect(page).toHaveURL(/\/ar\/search\?.*q=5281006066064/);
  await visit(page, "/ar/wishlist");
  await expect(page.locator('a[href="/ar/book/0"]').first()).toBeVisible();
  await page.reload();
  await expect(page.locator('a[href="/ar/book/0"]').first()).toBeVisible();
});

test("Arabic vocalization, alternate alef and English author query", async ({
  page,
}) => {
  for (const query of ["الْبَدَائِع", "Gibran", "ألبدائع والطرائف"]) {
    await visit(page, "/en/search?q=" + encodeURIComponent(query));
    await expect(page.locator('a[href="/en/book/0"]').first()).toBeVisible();
  }
});

test("Catalog filters, sorting and query state survive reload and locale switch", async ({
  page,
}) => {
  await visit(page, "/en/browse");
  await page.getByTestId("sort").selectOption("low");
  await page.getByTestId("filters").click();
  const [topic] = await page.getByTestId("topic").selectOption({ index: 1 });
  await page.getByTestId("apply").click();
  const selections = () =>
    ["topic", "sort"].map((key) => new URL(page.url()).searchParams.get(key));
  await expect.poll(selections).toEqual([topic, "low"]);
  await page.reload();
  await expect(page.getByTestId("sort")).toHaveValue("low");
  await page.getByTestId("locale").click();
  await expect(page).toHaveURL(/\/ar\/browse\?/);
  expect(selections()).toEqual([topic, "low"]);
  await page.getByTestId("filters").click();
  await expect(page.getByTestId("topic")).toHaveValue(topic);
});

test("Author directory search opens bibliography", async ({ page }) => {
  await visit(page, "/en/authors");
  await page.getByTestId("author-search").fill("Gibran");
  const author = page
    .locator('a[href*="/en/author/"]')
    .filter({ hasText: /Gibran/i })
    .first();
  await author.click();
  await expect(page).toHaveURL(/\/en\/author\//);
  await expect(page.locator('a[href="/en/book/0"]').first()).toBeVisible();
});

test("All target widths and both reading directions, including long titles", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const lang of ["ar", "en"]) {
    for (const suffix of ["", "/book/1493", "/browse"]) {
      await visit(page, "/" + lang + suffix);
      for (const width of [320, 360, 390, 430, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        await checkWidth(page);
      }
    }
  }
});

test("Mobile demo checkout, PDF, inventory and admin order progression", async ({page}) => {
  await page.setViewportSize({width:390,height:844});
  await visit(page,"/en/book/0");
  await page.getByRole("button",{name:"Add to cart",exact:true}).first().click();
  await page.getByText("View cart",{exact:true}).first().click();
  await page.getByTestId("cart-plus").click();
  await page.reload();
  await page.getByText("Checkout",{exact:true}).first().click();
  await page.getByRole("button",{name:"Fill sample details"}).click();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button",{name:"Place demo order"}).click();
  await expect(page.getByRole("heading",{name:"Demo order confirmed"})).toBeVisible();
  const download=page.waitForEvent("download");
  await page.getByRole("button",{name:"Download invoice PDF"}).click();
  expect((await download).suggestedFilename()).toMatch(/\.pdf$/);
  await checkWidth(page);
  await visit(page,"/en/admin");
  await page.getByLabel("Admin username").fill("malayin");
  await page.getByLabel("Demo admin password").fill(process.env.DEMO_ADMIN_PASSWORD??"malayin123");
  await page.getByRole("button",{name:"Admin login"}).click();
  await expect(page.getByRole("button",{name:"Reset demo"})).toBeVisible();
  await expect(page.getByText("Demo value")).toBeVisible();
  const placed=page.getByTestId("order").filter({has:page.locator('option[value="advance:confirmed"]')}).first();
  const picker=placed.getByLabel("Order status");
  await picker.selectOption({label:"Confirmed"});
  await expect(page.getByText("Status: Confirmed").first()).toBeVisible();
  await checkWidth(page);
});

test("Server rejects invalid contact details and impossible quantities", async ({
  request,
}) => {
  const base = {
    kind: "inquiry",
    name: "Test Reader",
    city: "Beirut",
    locale: "ar",
    email: "reader@example.com",
  };
  for (const bag of [{ 0: 0 }, { 0: 1.25 }, { 0: 100 }, { 999999: 1 }, {}]) {
    const response = await request.post("/api/inquiries", {
      data: { ...base, bag },
    });
    expect(response.status()).toBe(400);
  }
  const reply = await request.post("/api/inquiries", {
    data: { kind: "newsletter", locale: "en", email: "invalid" },
  });
  expect(reply.status()).toBe(400);
});

test("Bilingual editorial routes, category, collection and missing book", async ({
  request,
}) => {
  test.setTimeout(90000);
  for (const locale of ["ar", "en"]) {
    for (const path of [
      "about",
      "history",
      "contact",
      "news",
      "article/catalogue-2025",
      "article/riyadh-2021",
      "privacy",
      "terms",
      "shipping",
      "returns",
      "collections",
      "categories",
      "children",
      "dictionaries",
      "new",
      "bestsellers",
      "category/" + encodeURIComponent("ادب و نقد"),
    ]) {
      const url = "/" + locale + "/" + path;
      const response = await request.get(url);
      expect(response.ok(), url).toBeTruthy();
      expect(await response.text(), url).toContain('id="content"');
      await response.dispose();
    }
    const missing = await request.get("/" + locale + "/book/999999");
    expect(await missing.text()).toContain("404");
  }
});

test("A leftward swipe on the English volume preserves selection and open state across locales", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page, "/en");
  const volume = page.locator("[data-volume]");
  const initial = await volume.getAttribute("data-index");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  const rect = await volume.boundingBox();
  expect(rect).toBeTruthy();
  const start = rect!.x + rect!.width * 0.72;
  const y = rect!.y + rect!.height * 0.5;
  for (const dx of [0, -15, -50, -95, -130]) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: dx ? "touchMove" : "touchStart",
      touchPoints: [{ x: start + dx, y }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await cdp.detach();
  await expect(volume).not.toHaveAttribute("data-index", initial!);
  const selected = await volume.getAttribute("data-index");
  await page.getByTestId("open-book").click();
  await expect(page.getByTestId("hero-detail")).toHaveAttribute(
    "href",
    "/en/book/" + selected,
  );
  await page.getByTestId("locale").click();
  await expect(page.getByTestId("hero-detail")).toHaveAttribute(
    "href",
    "/ar/book/" + selected,
  );
});

test("Cinematic entrance starts before hero, then skips repeat visits and honors reduced motion", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    const sequence: string[] = [];
    Object.assign(window, { cinematicSequence: sequence });
    new MutationObserver(() => {
      const root = document.documentElement;
      if (root?.hasAttribute("data-cinematic") && !sequence.includes("intro")) sequence.push("intro");
      if (document.querySelector(".hero") && !sequence.includes("hero")) sequence.push("hero");
    }).observe(document, { subtree: true, childList: true, attributes: true });
  });
  await page.goto("/ar");
  await expect(page.locator(".hero")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { cinematicSequence: string[] }).cinematicSequence)).toEqual(["intro", "hero"]);
  // One cover only, and the header behind it already has its final look (no colour change when it opens).
  await expect(page.locator(".cover")).toHaveCount(1);
  const header = () => page.locator(".mast").evaluate((e) => { const c = getComputedStyle(e); return c.backgroundImage + "|" + c.backgroundColor; });
  const before = await header();
  await expect(page.locator("html")).not.toHaveAttribute("data-cinematic", /.+/, { timeout: 6000 });
  expect(await header()).toBe(before);
  await page.reload();
  await expect(page.locator(".hero")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { cinematicSequence: string[] }).cinematicSequence)).toEqual(["hero"]);
  const second = await page.context().newPage();
  await second.goto("/en?volume=2&spread=1");
  await expect(second.locator("[data-volume]")).toHaveAttribute("data-index", "2");
  await expect(second.getByTestId("hero-detail")).toHaveAttribute("href", "/en/book/2");
  await expect(second.locator("html")).not.toHaveAttribute("data-cinematic", /.+/);
  await second.close();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/en?loading=1");
  await expect(page.locator(".hero")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-cinematic", /.+/);
  await checkWidth(page);
});

test("header icon opens the admin login form", async ({ page }) => {
  await page.goto("/ar/browse");
  await page.getByTestId("admin-login").click();
  await expect(page).toHaveURL(/\/ar\/admin/);
  await expect(page.locator('input[type="password"]')).toBeVisible();
});
