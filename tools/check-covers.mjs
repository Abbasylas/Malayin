import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import manifest from "../sources/archive-covers.json" with {type:"json"};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try{
 const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});
 const url=new URL("../../Malayin-Preview.html",import.meta.url).href;
 await page.goto(url+"#/ar/book/13");
 const img=page.locator("main article button img").first();
 await img.waitFor();
 await img.evaluate(e=>e.decode());
 assert(await img.evaluate(e=>e.naturalWidth>0));
 assert(await page.getByText("غلاف من فهرس الدار لعام ٢٠١٨").isVisible());
 await page.getByTestId("locale").click();
 await page.getByText("Cover from the publisher’s 2018 catalogue",{exact:false}).waitFor();
 await page.locator("main article button img").first().evaluate(e=>e.decode());
 await page.goto(url+"#/en/book/0");
 await page.locator("main article button img").first().evaluate(e=>e.decode());
 await page.goto(url+"#/en/book/9");
 await page.getByText("Illustrative binding · original cover unavailable").waitFor();
 const total=await page.evaluate(()=>Object.keys(window.previewArt).filter(k=>k.startsWith("/archive-covers/")).length);
 assert.equal(total,Object.keys(manifest).length);
 console.log("Cover checks passed; "+total+" archive files embedded");
}finally{await browser.close()}
