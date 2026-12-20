import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: [
    "--use-gl=angle",
    "--use-angle=swiftshader",
    "--enable-unsafe-swiftshader",
    "--disable-dev-shm-usage",
  ],
});
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  baseURL: process.env.BASE_URL || "http://localhost:3000",
});
await page.goto("/ar");
await page.locator(".stage").focus();
await page.mouse.click(4, 80);
await page.waitForSelector("[data-volume=ready]");
await page.addStyleTag({
  content:
    "html,body,.hero,.panorama,.panorama:before{background:transparent!important}",
});
await page.waitForTimeout(350);
await sharp(await page.locator(".stage").screenshot({ omitBackground: true }))
  .webp({ quality: 84 })
  .toFile("public/first.webp");
await browser.close();
