import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
for(const width of [1440,390]){
 const p=await browser.newPage({viewport:{width,height:width===390?844:940},locale:'en-US'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(9000)
 await p.goto(pathToFileURL('Strata.html').href)
 const click=async s=>p.getByRole('button',{name:s,exact:true}).first().click()
 await click('Verifier ↗')
 await click('Conditions')
 await p.getByLabel('Excavation depth',{exact:true}).fill('2')
 await p.keyboard.press('Tab')
 await click('Decision')
 assert.match(await p.locator('.verdict').innerText(),/Trial pit/)
 await click('Sensitivity')
 assert.equal(await p.locator('.tornado').count(),5)
 await p.keyboard.press('Escape')
 await p.reload()
 await click('▶ 90s guide')
 await click('Ⅱ Pause')
 await p.screenshot({path:'../tour'+width+'.png'})
 await p.locator('.tour input').press('End')
 assert.match(await p.locator('.caption').innerText(),/100%/)
 await click('Take control')
 await p.waitForTimeout(400)
 await p.screenshot({path:'../sim'+width+'.png'})
 console.log({width,overflow:await p.evaluate(()=>document.body.scrollWidth-innerWidth),errors})
 assert.deepEqual(errors,[])
 await p.close()
}
}finally{await browser.close()}
