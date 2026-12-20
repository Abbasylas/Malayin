// Usage: start the production server, then run node tests/capture.mjs from the project root.
import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
const out = resolve(process.env.SCREENSHOT_DIR || "../proof");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ??
    (existsSync("/usr/lib/chromium/chromium")
      ? "/usr/bin/chromium"
      : undefined),
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const page = await browser.newPage({
  baseURL: process.env.BASE_URL || "http://localhost:3000",
  viewport: { width: 1440, height: 960 },
});
page.on("pageerror", (error) => console.error(error));
const byId = (id) => page.getByTestId(id);
async function load(path, hero = false) {
  const response = await page.goto(path);
  if (!response.ok()) throw Error(path + " returned " + response.status());
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.race([Promise.all(
      Array.from(document.images)
        .filter((img) => img.getBoundingClientRect().top < innerHeight)
        .map((i) => {
          i.loading = "eager";
          return i.decode().catch(() => null);
        }),
    ), new Promise((resolve) => setTimeout(resolve, 5000))]);
  });
  if (hero && page.viewportSize().width > 760) {
    await page
      .locator("[data-volume=ready]")
      .first()
      .waitFor({ timeout: 12000 })
      .catch(() => console.warn("Check WebGL rendering for " + path));
  }
  await page.waitForTimeout(hero ? 700 : 350);
}
async function snap(name, fullPage = false) {
  const path = resolve(out, name + ".jpg");
  if (fullPage) {
    await page.evaluate(async () => {
      const images = Array.from(document.images);
      for (const image of images) image.loading = "eager";
      await Promise.race([Promise.all(
        images.map((image) => image.decode().catch(() => null)),
      ), new Promise((resolve) => setTimeout(resolve, 5000))]);
      await document.fonts.ready;
    });
  }
  await page.screenshot({
    path,
    fullPage,
    type: "jpeg",
    quality: 93,
    animations: "disabled",
  });
  console.log(path);
}

try {
  await load("/ar", true);
  await snap("Arabic-Desktop");
  await snap("Arabic-Desktop-Full", true);
  await byId("open-book").click();
  await page.waitForTimeout(630);
  await snap("Book-Opening");
  await page.waitForTimeout(2900);
  await snap("Book-Open");
  await load("/en", true);
  await snap("English-Desktop");
  await snap("English-Desktop-Full", true);
  await page.setViewportSize({ width: 390, height: 844 });
  await load("/en", true);
  await snap("English-Mobile");
  await snap("English-Mobile-Full", true);
  await load("/ar", true);
  await snap("Arabic-Mobile");
  await snap("Arabic-Mobile-Full", true);
  await byId("menu").click();
  await page.waitForTimeout(350);
  await snap("Arabic-Menu");
  await page.setViewportSize({ width: 768, height: 1024 });
  await load("/ar", true);
  await snap("Arabic-Tablet");
  await page.setViewportSize({ width: 1440, height: 960 });
  for (const [path, title] of [
    ["/ar/browse", "Arabic-Catalog"],
    ["/en/browse", "English-Catalog"],
    ["/ar/book/0", "Arabic-Book"],
    ["/ar/authors", "Arabic-Authors"],
    ["/en/author/" + encodeURIComponent("جبران خليل جبران"), "English-Author"],
    ["/en/search?q=Gibran", "English-Search"],
    ["/en/book/0", "English-Book"],
  ]) {
    await load(path);
    await snap(title);
  }
  await page
    .getByRole("button", { name: /^Add to cart$/i })
    .first()
    .click();
  await page
    .getByText(/^View cart$/i)
    .first()
    .click();
  await byId("cart-plus").waitFor();
  await page.waitForTimeout(330);
  await snap("English-Cart");
} finally {
  await browser.close();
}
