import {chromium} from "playwright";
import {strict as assert} from "node:assert";
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const url=new URL("../../Malayin-Preview.html",import.meta.url).href;
try{
 for(const en of [true,false]){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const cdp=await page.context().newCDPSession(page);
  await page.goto(url+"#/"+(en?"en":"ar"));
  const track=page.getByTestId("hero-track");
  await track.waitFor();
  const box=await track.boundingBox(), x=box.x+box.width/2,y=box.y+box.height/2;
  const sign=en?-1:1;
  await cdp.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x,y}]});
  for(const dx of [18,40,85,128]){
   await cdp.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x+dx*sign,y}]});
   await page.waitForTimeout(30);
  }
  assert.equal(await track.getAttribute("data-moving"),"true");
  assert((await track.evaluate(e=>new DOMMatrix(getComputedStyle(e).transform).m41))*sign>70);
  await cdp.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]});
  await page.waitForFunction(()=>document.querySelector("[data-volume]").getAttribute("data-index")==="0");
  await page.getByTestId("open-book").click();
  await page.getByTestId("hero-detail").waitFor();
  await page.getByTestId("next-book").click();
  await page.waitForFunction(()=>document.querySelector("[data-volume]").getAttribute("data-index")==="2");
  assert.equal(await page.getByTestId("hero-detail").getAttribute("href"),"#/"+(en?"en":"ar")+"/book/2");
  await page.close();
  console.log((en?"English":"Arabic")+" animated mobile swipe and opened-book selection passed");
 }
 const page=await browser.newPage({viewport:{width:1280,height:800},reducedMotion:"reduce"});
 await page.goto(url+"#/en");let track=page.getByTestId("hero-track");
 await track.waitFor();let box=await track.boundingBox();let x=box.x+box.width/2,y=box.y+box.height/2;
 await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x-130,y,{steps:8});await page.mouse.up();
 await page.waitForFunction(()=>document.querySelector("[data-volume]").getAttribute("data-index")==="0");
 assert(await page.getByTestId("open-book").isVisible());
 console.log("Mouse drag and reduced-motion direct selection passed")
}finally{await browser.close()}
