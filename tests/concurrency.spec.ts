import { expect, test, type Page } from "@playwright/test";

const bag = (page: Page) =>
  page.addInitScript(() => {
    try {
      if (localStorage.getItem("bag") === null) localStorage.setItem("bag", JSON.stringify({ 0: 2 }));
    } catch {}
  });
async function toReview(page: Page) {
  await page.goto("/en/checkout");
  await page.getByRole("button", { name: "Fill sample details" }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox").check();
}
const saved = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ orders: unknown[]; products: Record<number, { stock: number }> }>((resolve) => {
        const open = indexedDB.open("malayin-demo");
        open.onsuccess = () => {
          const get = open.result.transaction("workspace").objectStore("workspace").get("state");
          get.onsuccess = () => resolve(get.result);
        };
      }),
  );

// Regression: two tabs each ordering 2 copies of a title with 3 in stock used to both confirm.
test("two tabs cannot oversell the same title", async ({ context }) => {
  const a = await context.newPage();
  const b = await context.newPage();
  await bag(a);
  await toReview(a);
  await toReview(b);
  // The losing tab may already show "blocked" (live sync) or fail inside the atomic commit; both are correct.
  await Promise.all(
    [a, b].map((p) => p.getByRole("button", { name: "Place demo order" }).click({ timeout: 4000 }).catch(() => {})),
  );
  await a.waitForTimeout(2500);
  const heads = await Promise.all(
    [a, b].map((p) => p.getByRole("heading", { name: "Demo order confirmed" }).count()),
  );
  expect(heads.reduce((x, y) => x + y, 0)).toBe(1);
  const state = await saved(a);
  expect(state.orders.length).toBe(9); // 8 seeded sample orders + exactly one new order
  expect(state.products[0].stock).toBeGreaterThanOrEqual(0);
});

test("demo endpoints accept loopback aliases and reject foreign origins", async ({ request, baseURL }) => {
  const url = new URL(baseURL!);
  const post = (origin: string) =>
    request.post("/api/demo/session", {
      headers: { origin },
      data: { username: "x", password: "y" },
    });
  expect((await post(url.origin)).status()).toBe(401);
  expect((await post("https://evil.example")).status()).toBe(403);
  if (url.hostname === "localhost") expect((await post(`http://127.0.0.1:${url.port}`)).status()).toBe(401);
  if (url.hostname === "localhost") expect((await post(`http://127.0.0.1:${Number(url.port) + 1}`)).status()).toBe(403);
});
