import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const shots=process.argv[2],width=+(process.argv[3]||1280),height=+(process.argv[4]||720)
const browser=await chromium.launch({channel:'chrome'})
try{
const p=await browser.newPage({viewport:{width,height}}),errors=[]
p.on('pageerror',e=>errors.push(e.message));p.on('requestfailed',r=>errors.push(r.url()))
await p.addInitScript(()=>{localStorage.keburu??=JSON.stringify({level:0,tutored:true,relax:false,combo:2,top:3,balance:5,quiet:true})})
await p.goto(new URL('../dist/index.html',import.meta.url).href)
await p.click('#play')
const state=()=>p.evaluate(()=>{const s=JSON.parse(localStorage.keburu);return [s.combo,s.balance]})
const shot=n=>shots&&p.screenshot({path:shots+'/combo-'+n+'-'+width+'.png'})
const swipe=async ids=>{
 const g=await p.locator('#board').boundingBox()
 for(const [k,i] of ids.entries()){await p.mouse.move(g.x+(i%3+.5)*g.width/3,g.y+((i/3|0)+.5)*g.height/4);if(!k)await p.mouse.down()}
}
await shot('order');await p.click('#go')
await swipe([0,1,4]);assert.equal(await p.locator('.hand b').textContent(),'COMBO ×3!')
await p.waitForTimeout(250);await shot('match')
await p.mouse.up()
// Read everything at once: the result card replaces this view after 1.3 seconds.
const [points,chip,a,z]=await p.evaluate(()=>{const e=q=>document.querySelector(q),box=q=>{const {x,y,width,height}=e(q).getBoundingClientRect();return {x,y,width,height}};return [e('.points').innerText,e('#combo').innerText,box('#clock'),box('#combo .combo')]})
assert.match(points,/COMBO ×3/);await shot('points')
assert.deepEqual(await state(),[3,10]);assert.match(chip,/×3/)

assert.ok(z.x>=a.x+a.width||z.y>=a.y+a.height,'combo badge covers the clock')
await p.waitForSelector('#retry');assert.match(await p.innerText('.inner'),/Bonus \+40/);assert.equal(await p.locator('.hand.over').count(),0);await shot('result')
await p.click('#retry');await swipe([0,1,4]);await p.mouse.up();await p.waitForSelector('#retry')
assert.match(await p.innerText('.inner'),/hanya menghitung rekor/);assert.deepEqual(await state(),[3,10])
await p.click('#logo');await p.click('#levels');await p.click('[data-level="3"]');await p.click('#go')
// A path of the right length that is surely wrong.
const wrong=await p.evaluate(()=>{const [b,r]=['#board [data-i]','.slip.active .tile'].map(q=>[...document.querySelectorAll(q)].map(e=>e.classList[1])),w=[0,1,2,5,4].slice(0,r.length);return w.every((i,k)=>b[i]===r[k])?w.reverse():w})
await shot('play');await swipe(wrong);await p.mouse.up()
assert.match(await p.innerText('#tip'),/Combo putus/);assert.equal((await state())[0],0)
assert.equal(await p.locator('.combo').count(),0)
await p.mouse.move(width-5,height/2);assert.equal(await p.locator('.edge').count(),1);assert.ok(await p.locator('.hand img').isVisible())
await p.mouse.move(width/2,height/2);assert.equal(await p.locator('.hand img').isVisible(),false)
assert.match(await p.evaluate(()=>getComputedStyle(document.body).cursor),/sarung-diam/)
assert.deepEqual(errors,[])
console.log('OK: combo bonus, replay, break, edge cursor',width)
}finally{await browser.close()}
