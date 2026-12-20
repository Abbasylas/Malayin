import { expect, test, type Page } from "@playwright/test";

const seedBag = (page: Page, bag: Record<number, number>) =>
  page.addInitScript((value) => {
    try {
      if (localStorage.getItem("bag") === null)
        localStorage.setItem("bag", JSON.stringify(value));
    } catch {}
  }, bag);
const noOverflow = async (page: Page) =>
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(1);
// The demo workspace lives in IndexedDB ("malayin-demo" / "workspace" / "state"); writes are asynchronous.
type Saved = {
  orders: { lines: { id: number; quantity: number }[]; total: number; subtotal: number; contact: { phone: string; country: string; email: string } }[];
  products: Record<number, { stock: number }>;
  quotes: unknown[];
};
const demoState = async (page: Page) => {
  await page.waitForTimeout(700);
  return page.evaluate(
    () =>
      new Promise<Saved>((resolve) => {
        const done = () => resolve({} as Saved);
        try {
          const open = indexedDB.open("malayin-demo");
          open.onerror = done;
          open.onsuccess = () => {
            try {
              const get = open.result
                .transaction("workspace")
                .objectStore("workspace")
                .get("state");
              get.onsuccess = () => resolve((get.result ?? {}) as Saved);
              get.onerror = done;
            } catch {
              done();
            }
          };
        } catch {
          done();
        }
      }),
  );
};
const arabicOnly = (text: string) => expect(text).not.toMatch(/[0-9]/);
const label = (en: boolean) => ({
  next: en ? "Continue" : "متابعة",
  fill: en ? "Fill sample details" : "تعبئة بيانات تجريبية",
  place: en ? "Place demo order" : "تأكيد الطلب التجريبي",
});
async function reachReview(page: Page, en: boolean) {
  const l = label(en);
  await page.getByRole("button", { name: l.fill }).click();
  await noOverflow(page);
  await page.getByRole("button", { name: l.next, exact: true }).click();
  await expect(page.getByRole("checkbox")).toBeVisible();
  await noOverflow(page);
  await page.getByRole("checkbox").check();
}

for (const lang of ["ar", "en"] as const) {
  const en = lang === "en";
  test(`${lang}: cart and checkout show covers and localized digits`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedBag(page, { 0: 2, 1: 1 });
    await page.goto(`/${lang}/cart`);
    await expect(page.getByTestId("cart-subtotal")).toBeVisible();
    await expect(page.locator("[data-cover]")).toHaveCount(2);
    const alts = await page.locator("[data-cover] img").evaluateAll((n) =>
      n.map((i) => (i as HTMLImageElement).alt),
    );
    for (const alt of alts) expect(alt.length).toBeGreaterThan(1);
    const subtotal = (await page.getByTestId("cart-subtotal").textContent())!;
    if (en) expect(subtotal).toMatch(/^\$[0-9.,]+$/);
    else {
      arabicOnly(subtotal);
      expect(subtotal).toMatch(/[٠-٩]/);
    }
    await noOverflow(page);
    await page.goto(`/${lang}/checkout`);
    await expect(page.locator("[data-cover]")).toHaveCount(2);
    await page.getByRole("button", { name: label(en).fill }).click();
    for (const id of ["sum-subtotal", "sum-shipping", "sum-total"]) {
      const text = (await page.getByTestId(id).textContent())!;
      if (en) expect(text).toMatch(/\$[0-9]/);
      else {
        arabicOnly(text);
        expect(text).toMatch(/[٠-٩]/);
      }
    }
    await noOverflow(page);
  });

  test(`${lang}: guest checkout at 390px, one order, stock decremented once`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await seedBag(page, { 0: 2 });
    await page.goto(`/${lang}/checkout`);
    const before = await demoState(page);
    await reachReview(page, en);
    await expect(page.locator("[data-cover]").first()).toBeVisible();
    const place = page.getByRole("button", { name: label(en).place });
    await place.dblclick(); // two rapid clicks
    await expect(page.getByTestId("confirm-ref")).toBeVisible();
    const ref = (await page.getByTestId("confirm-ref").textContent())!;
    if (en) expect(ref).toMatch(/^ML-[0-9]{8}$/);
    else expect(ref).toMatch(/^ML-[٠-٩]{8}$/);
    await expect(page.locator("[data-cover]").first()).toBeVisible();
    await noOverflow(page);
    const after = await demoState(page);
    void before;
    const mine = after.orders.filter(
      (o) => o.lines.length === 1 && o.lines[0].id === 0 && o.lines[0].quantity === 2,
    );
    expect(mine).toHaveLength(1); // double click placed exactly one order
    expect(after.orders[0].total).toBe(after.orders[0].subtotal + 300);
    expect(after.products[0].stock).toBe(1); // seeded stock 3 minus 2
    expect(after.orders[0].contact.country).toBe("Lebanon");
    // reload keeps the single order and the empty bag
    await page.reload();
    const again = await demoState(page);
    expect(again.orders.length).toBe(after.orders.length);
  });
}

test("Arabic-Indic phone digits are normalised before storage", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedBag(page, { 0: 1 });
  await page.goto("/ar/checkout");
  await page.getByRole("button", { name: label(false).fill }).click();
  await page.locator('input[name="phone"]').fill("٠١٢٣٤٥٦٧");
  await page
    .getByRole("button", { name: label(false).next, exact: true })
    .click();
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: label(false).place }).click();
  await expect(page.getByTestId("confirm-ref")).toBeVisible();
  const saved = await demoState(page);
  expect(saved.orders[0].contact.phone).toBe("01234567");
  expect(saved.orders[0].contact.email).toBe("");
});

test("Checkout never asks for an email, has two screens and remembers details", async ({
  page,
}) => {
  await seedBag(page, { 0: 1 });
  let dialogs = 0;
  page.on("dialog", (d) => {
    dialogs++;
    void d.dismiss();
  });
  await page.goto("/en/checkout");
  await expect(page.locator('#content input[type="email"], #content input[name="email"]')).toHaveCount(0);
  await expect(page.locator("#content").getByText(/e-?mail/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Fill sample details" }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("checkbox")).toHaveCount(1);
  await page.reload();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("Demo Reader").first()).toBeVisible(); // remembered
  expect(dialogs).toBe(0);
});

test("Invalid details block the details step with localized errors", async ({
  page,
}) => {
  await seedBag(page, { 0: 1 });
  await page.goto("/en/checkout");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  await expect(page.getByText("Details & delivery").first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue" })).toBeVisible();
});

test("Out-of-stock, unknown and over-limit items are blocked with a quotation path", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await seedBag(page, { 19: 1, 99999: 1, 0: 1 });
  await page.goto("/en/cart");
  await expect(page.getByTestId("cart-line-19")).toContainText("Out of stock");
  await expect(page.getByTestId("cart-line-99999")).toContainText(
    "No longer available",
  );
  await expect(page.getByRole("button", { name: "Checkout" })).toBeDisabled();
  await page.goto("/en/checkout");
  await expect(page.getByRole("alert").first()).toContainText("blocked");
  await page.goto("/en/cart");
  await page
    .getByTestId("cart-line-19")
    .getByRole("button", { name: "Request quotation" })
    .click();
  await page.getByLabel("Name").fill("Demo Reader");
  await page.getByLabel("Fictional phone").fill("70123456");
  await page.getByRole("button", { name: /Record quotation request/ }).click();
  await expect(page.getByText(/quotation request recorded/i)).toBeVisible();
  expect((await demoState(page)).quotes.length).toBe(1);
  await page.getByTestId("cart-line-19").getByText("Remove").click();
  await page.getByTestId("cart-line-99999").getByText("Remove").click();
  await expect(page.getByRole("link", { name: "Checkout" })).toBeVisible();
  await noOverflow(page);
});

test("Server recomputes totals, enforces stock and ignores duplicate order ids", async ({
  request,
}) => {
  const state = {
    version: 0,
    products: {},
    orders: [],
    customers: [],
    quotes: [],
    settings: { beirut: 300, elsewhere: 500, opening: 1 },
    content: {},
    media: {},
  };
  const contact = {
    name: "Demo Reader",
    email: "reader@example.test",
    phone: "٠٠٠٠٠٠٠٠",
    country: "Lebanon",
    city: "Tripoli",
    address: "Example street",
    notes: "",
  };
  const post = (command: unknown, s: unknown = state) =>
    request.post("/api/demo/command", { data: { state: s, command } });
  const id = "order-test-0000-0001";
  expect((await post({ type: "place", id, contact, bag: { 0: 50 } })).status()).toBe(400);
  expect((await post({ type: "place", id, contact, bag: { 999999: 1 } })).status()).toBe(400);
  const ok = await post({ type: "place", id, contact, bag: { 0: 1 }, total: 1 });
  expect(ok.status()).toBe(200);
  const next = (await ok.json()).state;
  expect(next.orders).toHaveLength(1);
  expect(next.orders[0].shipping).toBe(500);
  expect(next.orders[0].total).toBe(next.orders[0].subtotal + 500);
  expect(next.orders[0].contact.phone).toBe("00000000");
  const again = await post({ type: "place", id, contact, bag: { 0: 1 } }, next);
  const twice = (await again.json()).state;
  expect(twice.orders).toHaveLength(1);
  expect(twice.products[0].stock).toBe(next.products[0].stock);
});
