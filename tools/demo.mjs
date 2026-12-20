import { chromium } from "playwright";
import { writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
const dir = await mkdtemp(tmpdir() + "/dar-");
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
  viewport: { width: 1280, height: 800 },
  baseURL: process.env.BASE_URL || "http://localhost:3000",
});
const frames = [];
const id = (n) => page.getByTestId(n);
async function shot(n = 1) {
  const path = dir + "/" + frames.length + ".jpg";
  await page.screenshot({ path, quality: 93, type: "jpeg" });
  frames.push(...Array(n).fill(path));
}
async function settle() {
  await page.waitForLoadState("load");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}
try {
  await page.goto("/ar");
  await page.waitForSelector("[data-volume=ready]");
  await settle();
  await shot(42);
  // Advance the book's animation clock by one frame per real WebGL capture.
  await page.evaluate(() => {
    window.elapsed = performance.now();
    performance.now = () => window.elapsed;
  });
  await id("open-book").evaluate((b) => b.click());
  await id("hero-detail").waitFor();
  for (let i = 0; i < 41; i++) {
    await page.evaluate(
      () =>
        new Promise((res) => {
          window.elapsed += 1000 / 24;
          requestAnimationFrame(() => requestAnimationFrame(() => res()));
        }),
    );
    await shot(i === 40 ? 48 : 1);
  }
  console.log("Opening recorded");
  await id("next-book").evaluate((b) => b.click());
  await page.waitForTimeout(950);
  await shot(46);
  await id("hero-detail").click();
  await settle();
  await shot(56);
  await id("locale").click();
  await page.waitForURL("**/en/book/0");
  await settle();
  await shot(48);
  await page
    .getByRole("button", { name: /^Add to cart$/i })
    .first()
    .click();
  await page.waitForTimeout(500);
  await shot(28);
  await page
    .getByText(/^View cart$/i)
    .first()
    .click();
  await id("cart-plus").waitFor();
  await settle();
  await shot(40);
  await id("cart-plus").click();
  await page.waitForTimeout(400);
  await shot(34);
  await page.goto("/en/browse");
  await settle();
  await shot(52);
  await page.goto("/en?volume=2");
  await page.waitForSelector("[data-volume=ready]");
  await settle();
  await shot(48);
} finally {
  await browser.close();
}
await writeFile(
  dir + "/list",
  frames.map((f) => "file '" + f + "'\nduration 0.041667").join("\n"),
);
execFileSync("ffmpeg", [
  "-loglevel",
  "error",
  "-y",
  "-f",
  "concat",
  "-safe",
  "0",
  "-i",
  dir + "/list",
  "-vf",
  "fps=24,format=yuv420p",
  "-c:v",
  "libx264",
  "-preset",
  "fast",
  "-crf",
  "17",
  "-movflags",
  "+faststart",
  "../Malayin-Demo.mp4",
]);
await rm(dir, { recursive: true });
