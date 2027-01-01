// Installed-app behaviour over http: offline start, updates, Back button, vibration.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFileSync,existsSync} from 'node:fs'
const types={html:'text/html',js:'text/javascript',css:'text/css',webp:'image/webp',png:'image/png',webmanifest:'application/manifest+json',ttf:'font/ttf'},root=new URL('../dist/',import.meta.url)
const server=createServer((q,r)=>{const f=q.url.split('?')[0].slice(1)||'index.html',u=new URL(f,root);if(!existsSync(u)){r.writeHead(404).end();return}r.writeHead(200,{'content-type':types[f.split('.').pop()]||'text/plain'}).end(readFileSync(u))}).listen(0)
await new Promise(r=>server.once('listening',r))
const browser=await chromium.launch({channel:'chrome'})
try{
 const x=await browser.newContext({viewport:{width:390,height:800},hasTouch:true}),p=await x.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.addInitScript(()=>{localStorage.keburu??=JSON.stringify({tutored:true,quiet:true,level:3});window.buzzed=[];navigator.vibrate=v=>{buzzed.push(v);return true}})
 const url='http://localhost:'+server.address().port+'/'
 // One missing file would stop the whole offline copy.
 for(const f of JSON.parse(readFileSync(new URL('sw.js',root),'utf8').match(/files=(\[.*?\])/)[1]))assert.ok(existsSync(new URL(f,root)),'missing '+f)
 await p.goto(url);await p.waitForFunction(()=>navigator.serviceWorker.controller,null,{timeout:15000})
 const manifest=await p.evaluate(async()=>(await fetch('manifest.webmanifest')).json());for(const i of manifest.icons)assert.ok(existsSync(new URL(i.src,root)))
 // Close the server: everything must still load.
 server.closeAllConnections();await new Promise(r=>server.close(r));await x.setOffline(true)
 const failed=[];p.on('requestfailed',r=>failed.push(r.url()));await p.reload();await p.waitForSelector('#play')
 for(const f of ['assets/warung-malam.webp','assets/kucing.webp','assets/menu.webp'])assert.ok(await p.evaluate(async f=>(await fetch(f)).ok,f))
 const home=()=>p.locator('.title').count()
 // Back: pause, resume, and from a card to the title.
 await p.click('#play');await p.click('#go');await p.waitForFunction(()=>document.querySelector('#tip')?.textContent.includes('Usap'))
 await p.evaluate(()=>history.back());await p.waitForSelector('dialog[open]');await p.evaluate(()=>history.back());await p.waitForSelector('dialog[open]',{state:'detached'});assert.equal(await home(),0)
 const g=await p.locator('#board').boundingBox(),k=await p.evaluate(()=>[...document.querySelectorAll('#board [data-i]')].findIndex(e=>e.classList[1]==='coffee'))
 await p.mouse.move(g.x+(k%3+.5)*g.width/3,g.y+((k/3|0)+.5)*g.height/4);await p.mouse.down();assert.deepEqual(await p.evaluate(()=>buzzed.slice(-1)),[8]);await p.mouse.up()
 await p.click('#pause');await p.click('#home');await p.evaluate(()=>history.back());await p.waitForSelector('.title')
 await p.click('#shop');await p.click('#return');await p.waitForTimeout(150);assert.equal(await home(),1);await p.click('#stories');await p.evaluate(()=>history.back());await p.waitForSelector('.title')
 assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);console.log('OK: offline start, back button, vibration')
}finally{await browser.close();server.close()}
