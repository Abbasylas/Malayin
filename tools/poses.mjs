import {chromium} from 'playwright'
import sharp from 'sharp'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:960,height:800},deviceScaleFactor:1.4})
for(const lang of ['ar','en']){
await page.goto(new URL('../../Malayin-Preview.html',import.meta.url).href+'#/'+lang)
await page.addStyleTag({content:'html,body,.hero,.panorama,.panorama:before{background:transparent!important}.stage{width:820px;height:510px}.panorama{height:620px}.mast,.imprint,.swipe-neighbor,[data-volume] img{display:none!important}[data-volume]>div{opacity:1!important}'})
await page.waitForSelector('[data-volume=ready]')
await page.evaluate(()=>document.fonts.ready)
for(let j=0;j<(lang==='ar'?16:8);j++){
if(j===8||lang==='en'&&j===0){await page.getByTestId('open-book').click();await page.waitForTimeout(2300)}
else if(j!==0){await page.getByTestId('next-book').click();await page.waitForTimeout(780)}
let i=await page.locator('[data-volume]').getAttribute('data-index')
let name='public/pose-'+(lang==='ar'&&j<8?'shut':lang)+'-'+i+'.webp'
await sharp(await page.locator('.stage').screenshot({omitBackground:true})).webp({quality:92}).toFile(name)
console.log(name)
}
}
await browser.close()
