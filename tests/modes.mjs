import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {routes} from '../puzzle.mjs'
const shots=process.argv[2],width=+(process.argv[3]||1280),height=+(process.argv[4]||720)
const browser=await chromium.launch({channel:'chrome'})
// Centre of a tile on a 3 x 4 or 4 x 5 tray.
const spot=(g,i,n=12)=>{const c=n===20?4:3;return [g.x+(i%c+.5)*g.width/c,g.y+((i/c|0)+.5)*g.height/(n/c)]}
const open=async state=>{
 const p=await browser.newPage({viewport:{width,height}})
 p.errors=[];p.on('pageerror',e=>p.errors.push(e.message));p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')p.errors.push(r.url())})
 await p.addInitScript(s=>{localStorage.keburu??=JSON.stringify(s)},{quiet:true,tutored:true,relax:false,top:200,...state})
 await p.goto(new URL(process.env.GAME||'../dist/index.html',import.meta.url).href)
 if(!state.stay)await p.click('#play')
 p.shot=async n=>{if(!shots)return;await p.waitForTimeout(280);await p.screenshot({path:shots+'/mode-'+n+'-'+width+'.png'})}
 p.saved=()=>p.evaluate(()=>JSON.parse(localStorage.keburu))
 p.tip=t=>p.waitForFunction(t=>document.querySelector('#tip')?.textContent.includes(t),t,{timeout:15000})
 p.ready=()=>p.tip('Usap')
 // Solves whatever the screen shows, as a player would.
 // Takes the way across the gold tile, unless told to avoid it.
 p.serve=async(release=true,avoid=false)=>{
  const [board,recipe]=await p.evaluate(()=>['#board [data-i]','.slip.active .tile'].map(q=>[...document.querySelectorAll(q)].map(e=>e.classList[1])))
  const gold=await p.evaluate(()=>+(document.querySelector('#board .bonus')?.dataset.i??-1)),all=routes(board,recipe),route=all.find(r=>r.includes(gold)!==avoid)||all[0];assert.ok(route,'no route on screen')
  const g=await p.locator('#board').boundingBox()
  for(const [k,i] of route.entries()){await p.mouse.move(...spot(g,i,board.length));if(!k)await p.mouse.down()}
  if(release)await p.mouse.up()
  return recipe
 }
 // Everything in the play view must stay on screen and apart.
 p.fits=async()=>{
  await p.waitForSelector('#counter:not(.enter)',{state:'attached'})
  const r=await p.evaluate(()=>['#target','#board','#tip','#hint','.card','.maphead'].flatMap(q=>[...document.querySelectorAll(q)].map(e=>{const b=e.getBoundingClientRect();return [q,b.left,b.top,b.right,b.bottom]})))
  for(const [q,l,t,rt,b] of r)assert.ok(l>=0&&t>=0&&rt<=width+1&&b<=height+1,q+' leaves the screen: '+[l,t,rt,b])
  const t=r.find(x=>x[0]==='#target'),b=r.find(x=>x[0]==='#board');if(t&&b)assert.ok(t[4]<=b[2]+1,'ticket overlaps board')
  // The longest line must fit beside the customer without covering anything.
  const hit=await p.evaluate(()=>{
   const s=document.querySelector('#speech'),old=s.textContent,out=[];s.style.animation='none'
   for(const line of ['Eh, susunya ganti cokelat, ya!','Es kopi ekstra pekat satu, ya!','Tadi aku pesan apa, ya?']){
    s.textContent=line;const a=s.getBoundingClientRect()
    if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)out.push(line+' leaves the screen')
    for(const q of ['#clock','#combo .combo','#target','#board','.card','#tools','#cup:not([hidden])','.logo'])for(const e of document.querySelectorAll(q)){
     if(getComputedStyle(e).visibility==='hidden')continue
     const b=e.getBoundingClientRect();if(a.right>b.left+1&&b.right>a.left+1&&a.bottom+8>b.top&&b.bottom>a.top+1)out.push(line+' covers '+q+' '+[a.left,a.top,a.right,a.bottom,b.left,b.top,b.right,b.bottom].map(Math.round))
    }
   }
   s.textContent=old;s.style.animation='';return out
  })
  assert.deepEqual(hit,[])
 }
 return p
}
const twoCups=async()=>{
 const p=await open({level:42});await p.fits();await p.shot('two-order')
 await p.click('#go');await p.fits();assert.equal(await p.locator('.slip').count(),2);await p.shot('two-play')
 await p.serve();await p.tip('Gelas kedua');const [a,z]=await p.evaluate(async()=>{const a=document.querySelector('#clock').textContent;for(let n=0;n<4;n++)await new Promise(requestAnimationFrame);return [a,document.querySelector('#clock').textContent]})
 assert.equal(a,z);await p.shot('two-fall');assert.equal((await p.saved()).balance??0,0)
 await p.ready();assert.equal(await p.locator('.fall').count(),0);await p.shot('two-second');assert.equal(await p.locator('.slip.finished').count(),1);await p.fits()
 await p.serve();await p.waitForSelector('#retry');await p.shot('two-result')
 const s=await p.saved();assert.equal(s.balance,7);assert.ok(s.best[42]>=180&&s.best[42]<=325,'score '+s.best[42]);assert.deepEqual(p.errors,[])
}
const changes=async()=>{
 const p=await open({level:20,relax:true});await p.fits();await p.click('#go');await p.waitForTimeout(800)
 // The order must not change under the finger.
 const before=await p.serve(false);await p.waitForTimeout(5200)
 assert.equal(await p.locator('.slip.active .tile').count(),before.length);await p.mouse.move(3,3);await p.mouse.up()
 await p.tip('Resep berubah');await p.shot('twist');await p.fits()
 const after=await p.evaluate(()=>[...document.querySelectorAll('.slip.active .tile')].map(e=>e.classList[1]))
 assert.notDeepEqual(after,before)
 await p.click('#pause');await p.waitForSelector('dialog[open]');await p.click('#resume');await p.ready()
 await p.serve();await p.waitForSelector('#retry');assert.equal((await p.saved()).balance,3);assert.deepEqual(p.errors,[])
}
const endless=async()=>{
 const p=await open({level:3,balance:0,relax:true,stay:true});const logo=await p.locator('.logo').boundingBox(),wallet=await p.locator('#wallet').boundingBox();if(wallet&&logo)assert.ok(logo.x+logo.width<=wallet.x,'logo touches the coins')
 await p.click('#endless');await p.fits();await p.shot('endless-card')
 await p.click('#go')
 for(let n=0;n<4;n++){await p.ready();if(n===3){await p.fits();await p.shot('endless-play')}await p.serve();if(n<3)await p.tip('Pesanan baru')}
 await p.tip('Pesanan baru');await p.ready();await p.click('#pause')
 assert.match(await p.innerText('#home'),/Selesai \(combo putus\)/);await p.click('#home')
 await p.fits();await p.shot('endless-result')
 const s=await p.saved();assert.equal(s.record.served,4);assert.ok(s.record.score>4*170+120);assert.equal(s.balance,4+4+5+5);assert.equal(s.combo,0);assert.deepEqual(s.done,[])
 await p.click('#next');assert.equal(await p.locator('.title').count(),1);await p.click('#levels');await p.fits();await p.shot('levels')
 await p.click('[data-level="49"]');assert.match(await p.innerText('#levels'),/50/)
 assert.deepEqual(p.errors,[])
}
const edges=async()=>{
 const p=await open({level:3,balance:0,combo:3,relax:true,stay:true});await p.click('#endless');await p.click('#go')
 // Losing focus during the intro pauses as soon as the clock would start.
 await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await p.waitForSelector('dialog[open]')
 assert.equal(await p.innerText('#clock'),'00:30');await p.click('#resume');await p.ready();await p.serve()
 await p.tip('Pesanan baru');await p.ready()
 await p.evaluate(()=>{const now=performance.now.bind(performance);performance.now=()=>now()+60000})
 await p.waitForSelector('#retry');assert.match(await p.innerText('.inner'),/Rekor baru/)
 const s=await p.saved();assert.deepEqual([s.record.served,s.combo,s.balance],[1,0,5])
 await p.click('#retry');await p.ready();assert.match(await p.innerText('#combo'),/Skor 0/)
 // Leaving for the title keeps the endless record.
 await p.serve();await p.tip('Pesanan baru');await p.ready();await p.click('#pause');await p.shot('pause');await p.click('#quit');assert.equal(await p.locator('.title').count(),1);assert.equal((await p.saved()).record.served,1);assert.deepEqual(p.errors,[])
}
const habits=async()=>{
 const p=await open({level:10,top:20,relax:true}),pick=async n=>{await p.click('#levels');await p.click('[data-level="'+n+'"]')}
 assert.match(await p.innerText('.label'),/Si Pelupa/);await p.fits();await p.shot('habit-order');await p.click('#go')
 assert.equal(await p.locator('.target .covered').count(),0);await p.waitForSelector('.target .covered',{timeout:9000});await p.fits();await p.shot('covered')
 await p.click('#peek');await p.waitForSelector('.target .covered',{state:'detached',timeout:2000})
 await p.waitForSelector('.target .covered',{timeout:9000});await p.click('#peek');await p.serve();await p.waitForSelector('#next')
 const last=(await p.saved()).usual;assert.ok(last)
 await p.click('#logo');await pick(12);assert.match(await p.innerText('.label'),/Perfeksionis/);await p.click('#go')
 const g=await p.locator('#board').boundingBox(),[board,recipe]=await p.evaluate(()=>['#board [data-i]','.slip.active .tile'].map(q=>[...document.querySelectorAll(q)].map(e=>e.classList[1])))
 const row=[0,1,2,5].slice(0,recipe.length),path=row.every((id,k)=>board[id]===recipe[k])?row.slice().reverse():row
 for(const [k,i] of path.entries()){await p.mouse.move(...spot(g,i));if(!k)await p.mouse.down()}
 await p.mouse.up();await p.tip('Urutan salah');await p.waitForSelector('#retry');assert.match(await p.innerText('.inner'),/Belum pas/)
 await p.click('#next');await pick(13);assert.match(await p.innerText('.ticket h1'),/Seperti biasa/);await p.fits();await p.shot('regular-order');await p.click('#go')
 assert.equal(await p.locator('.target .covered').count(),1);await p.click('#peek');await p.serve();await p.waitForSelector('#next');assert.equal((await p.saved()).usual,last)
 await p.click('#next');await p.fits();await p.shot('sultan-order');assert.match(await p.innerText('.label'),/Sultan/);assert.equal(await p.locator('.pair>div').count(),2)
 await p.click('#levels');await p.click('#return');assert.equal(await p.locator('#go').count(),1);assert.deepEqual(p.errors,[])
}
const titleScreen=async()=>{
 const p=await open({level:0,stay:true});await p.waitForTimeout(1300);await p.shot('title')
 const boxes=await p.evaluate(()=>['.wordmark','.tagline','#play','#today','#endless','#levels','#shop','#stories','#how','.mug','.float.coffee','.float.milk','.float.ice','#tools'].map(q=>{const b=document.querySelector(q).getBoundingClientRect();return [q,b.left,b.top,b.right,b.bottom]}))
 for(const [q,l,t,r,b] of boxes)assert.ok(l>=0&&t>=0&&r<=width&&b<=height,q+' leaves the screen: '+[l,t,r,b])
 for(const a of boxes)for(const z of boxes)if(a[0]<z[0]&&![a[0],z[0]].every(q=>/wordmark|tagline/.test(q))&&![a[0],z[0]].every(q=>/mug|float/.test(q)))assert.ok(a[3]<=z[1]+1||z[3]<=a[1]+1||a[4]<=z[2]+1||z[4]<=a[2]+1,a[0]+' overlaps '+z[0])
 await p.click('#endless');await p.click('#return');assert.equal(await p.locator('.title').count(),1)
 await p.click('#levels');await p.click('#return');await p.click('#play');assert.equal(await p.locator('#counter.enter').count(),1,'customer walks in');await p.waitForSelector('#counter:not(.enter)',{timeout:4000});assert.equal(await p.locator('.home').count(),0)
 await p.shot('first-order');await p.click('#logo');assert.equal(await p.locator('.title').count(),1);assert.deepEqual(p.errors,[])
}
const tutorial=async()=>{
 const p=await open({level:0,balance:7,combo:2,tutored:false,relax:undefined}),same=async()=>{const s=await p.saved();assert.deepEqual([s.balance,s.combo,s.done??[],s.best??{},s.usual],[7,2,[],{},undefined])}
 await p.waitForSelector('.coach');await p.fits();await p.shot('guide-recipe');await p.evaluate(()=>window.dispatchEvent(new Event('blur')))
 const apart=await p.evaluate(()=>{const b=document.querySelector('#board').getBoundingClientRect();return ['.coach p','#skip','#got'].every(q=>{const r=document.querySelector(q).getBoundingClientRect();return r.left>=b.left&&r.right<=b.right&&r.top>=b.top&&r.bottom<=b.bottom})});assert.ok(apart,'note leaves the board')
 const [clock,speech]=await p.evaluate(()=>['#clock','#target'].map(q=>{const b=document.querySelector(q).getBoundingClientRect();return [b.left,b.right,b.top,b.bottom]}));assert.ok(clock[0]>=0&&(clock[1]<=speech[0]||clock[3]<=speech[2]),'clock covers the recipe')
 const tools=await p.locator('#tools').boundingBox();assert.equal(await p.innerText('#clock'),'Latihan');assert.ok(clock[1]+4<=tools.x||clock[3]<=tools.y,'clock touches the buttons')
 await p.click('#got');await p.ready();assert.equal(await p.locator('dialog[open]').count(),0);await p.waitForTimeout(900);assert.ok(await p.locator('.ghost').isVisible());await p.fits();await p.shot('guide-swipe')
 // A wrong path costs nothing here.
 const g=await p.locator('#board').boundingBox(),at=i=>p.mouse.move(g.x+(i%3+.5)*g.width/3,g.y+((i/3|0)+.5)*g.height/4)
 await at(0);await p.mouse.down();assert.equal(await p.locator('.ghost').isVisible(),false);await at(3);await at(4);await p.mouse.up();await p.tip('Coba lagi');await same()
 await p.serve();await p.waitForSelector('.rules');await p.fits();await p.shot('guide-end');await same()
 await p.click('#retry');await p.click('#got');await p.ready();await p.click('#pause');assert.equal(await p.innerText('#home'),'Lewati latihan');await p.click('#home')
 assert.match(await p.innerText('#levels'),/Level 1/);await same();assert.equal((await p.saved()).tutored,true)
 // The real first level still pays after the practice.
 await p.click('#logo');await p.click('#play');await p.click('#go');await p.serve();await p.waitForSelector('#next');assert.ok((await p.saved()).balance>7)
 // Next goes straight to the following customer, who replaces the last one at the bar.
 await p.click('#next');assert.equal(await p.locator('#go').count(),0);assert.equal(await p.locator('.leaving').count(),1);await p.ready();assert.match(await p.innerText('#combo'),/Level 2/);assert.ok(await p.locator('#clock').isHidden());await p.fits();await p.shot('straight')
 await p.click('#pause');await p.click('#quit');assert.equal(await p.locator('.title').count(),1);assert.ok(await p.locator('#title').isHidden());await p.click('#play');await p.click('#title');await p.click('#how');await p.click('#skip');assert.match(await p.innerText('#levels'),/Level 2/);assert.deepEqual(p.errors,[])
}
// One thing opens per chapter, without end.
const chapterShop=async()=>{
 const p=await open({level:9,top:9,done:[...Array(9).keys()],seen:9,balance:100,relax:true,stay:true})
 assert.equal(await p.locator('#shop.news').count(),0);await p.click('#shop');assert.equal(await p.locator('[data-item=n10]').count(),0);assert.match(await p.innerText('.inner'),/Level 10 membuka Pandan/);await p.click('#return')
 await p.click('#play');await p.click('#go');await p.ready();await p.serve();await p.waitForSelector('.stars');assert.match(await p.innerText('.inner'),/Baru di toko: Pandan/);await p.fits();await p.shot('gift')
 await p.click('#logo');assert.match(await p.innerText('#play'),/Level 11/);assert.equal(await p.locator('#shop.news').count(),1);await p.shot('news');await p.click('#shop');await p.click('[data-item=n10]');const s=await p.saved();assert.deepEqual([s.worn.nampan,s.seen],['n10',10])
 await p.click('#return');assert.equal(await p.locator('#shop.news').count(),0);await p.evaluate(()=>localStorage.keburu=JSON.stringify({...JSON.parse(localStorage.keburu),top:430,level:90,balance:9999}));await p.reload()
 await p.click('#shop');await p.fits();await p.shot('shop-late');for(const id of ['salju','daun','n370'])await p.click('[data-item='+id+']');await p.shot('shop-trays')
 const wide=await p.evaluate(()=>{const g=document.querySelector('.goods');return g.scrollWidth-g.clientWidth});assert.ok(wide<=0,'shop scrolls sideways')
 await p.click('#return');await p.click('#play');await p.click('#go');await p.fits();await p.shot('painted');assert.ok(await p.evaluate(()=>document.querySelector('#ornament').naturalWidth>0));assert.deepEqual(p.errors,[])
}
// Invented drinks are drawn, stars open rooms and coasters, and progress moves between devices as a code.
const stars=async()=>{
 const done=[...Array(98).keys()],p=await open({level:98,top:98,done,stars:Object.fromEntries(done.slice(0,50).map(i=>[i,2])),balance:100,starSeen:100,relax:true,stay:true})
 const ink=()=>p.evaluate(()=>{const c=document.querySelector('.poured'),s=document.createElement('canvas');s.width=s.height=1;return [c.dataset.mix,c.getContext('2d')&&c.width]}),box=q=>p.locator(q).boundingBox()
 await p.click('#play');await p.fits();assert.equal((await ink())[1],400);await p.shot('drawn-order')
 await p.click('#go');await p.ready();await p.serve();await p.waitForSelector('.stars');await p.fits();assert.match(await p.innerText('.inner'),/150: Tepi laut terbuka/);assert.equal(await p.locator('.served .poured').count(),1)
 const a=await box('.served .drink'),z=await box('.served .stars');assert.ok(a.x+a.width<=z.x+4,'drink covers the stars');await p.shot('drawn-result')
 await p.click('#logo');assert.equal(await p.locator('#shop.news').count(),1);await p.click('#shop');await p.fits()
 assert.equal(await p.locator('[data-item=bersalju]').count(),0);await p.click('[data-item=laut]');await p.click('[data-item=t100]');assert.deepEqual((await p.saved()).worn,{suasana:'laut',tatakan:'t100'});assert.match(await p.evaluate(()=>getComputedStyle(document.querySelector('#cafe')).backgroundImage),/warung-laut/)
 await p.click('#return');assert.equal(await p.locator('#shop.news').count(),0)
 // The code goes to a fresh device. A broken one changes nothing.
 await p.click('#backup');await p.fits();await p.click('#copy');await p.waitForFunction(()=>/^SS/.test(document.querySelector('#code').value));const code=await p.inputValue('#code'),from=await p.saved()
 await p.shot('backup');const q=await open({level:2,balance:5,stay:true});await q.click('#backup');await q.fill('#code',code.slice(0,-25));await q.click('#restore');await q.waitForFunction(()=>/tidak cocok/.test(document.querySelector('#note').textContent));assert.equal((await q.saved()).balance,5)
 await q.fill('#code',code);await q.click('#restore');await q.waitForSelector('#replace');await q.fits();await q.shot('restore');await q.click('#return');assert.equal((await q.saved()).balance,5)
 await q.fill('#code',code);await q.click('#restore');await q.click('#replace');await q.waitForFunction(()=>/Level 100/.test(document.querySelector('#play')?.textContent));const to=await q.saved()
 for(const k of ['top','balance','stars','worn','met','done'])assert.deepEqual(to[k],from[k],k)
 assert.deepEqual([p.errors,q.errors],[[],[]])
}
const extras=async()=>{
 const p=await open({level:60,top:60,balance:100,met:[1,0,0,0,0],stay:true}),box=q=>p.evaluate(q=>[...document.querySelectorAll(q)].map(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]}),q)
 // Shop: pay once, wear, survive a reload.
 await p.click('#shop');await p.fits();for(const id of ['kucing','lampu'])await p.click('[data-item='+id+']')
 let s=await p.saved();assert.equal(s.balance,15);assert.ok(await p.locator('[data-item=malam]').isDisabled());await p.shot('shop')
 await p.click('[data-item=""][data-slot=meja]');assert.equal(await p.locator('#ornament').isVisible(),false);await p.click('[data-item=kucing]');assert.equal((await p.saved()).balance,15)
 await p.reload();await p.click('#shop');assert.ok(await p.locator('#ornament').isVisible());assert.equal(await p.locator('#wall i').count(),13);await p.click('#return')
 // Long recipe with holes; a swipe cannot enter one.
 await p.click('#play');await p.fits();await p.shot('holes-order');await p.click('#go');await p.fits();assert.equal(await p.locator('.tile.hole').count(),2)
 const [hole]=await box('.tile.hole');await p.mouse.move((hole[0]+hole[2])/2,(hole[1]+hole[3])/2);await p.mouse.down();assert.equal(await p.locator('.chosen').count(),0);await p.mouse.up()
 await p.shot('holes-play');await p.serve()
 // The second order from Laras opens the first story.
 await p.waitForSelector('.story');await p.fits();await p.shot('story-result');await p.click('#logo');await p.click('#stories');await p.fits();assert.match(await p.innerText('.tales'),/Aku penulis/);await p.shot('stories');await p.click('#return')
 // Daily order pays once a day and leaves the levels alone.
 const before=await p.saved();await p.click('#today');await p.fits();await p.shot('daily-order');await p.click('#go');await p.fits();await p.serve();await p.waitForSelector('#next');await p.fits();await p.shot('daily-result')
 s=await p.saved();assert.equal(s.daily.streak,1);assert.ok(s.balance>=before.balance+9);assert.deepEqual(s.done,before.done);assert.equal(s.level,before.level)
 await p.click('#next');assert.match(await p.innerText('#today'),/✓/);await p.click('#today');await p.click('#go');await p.serve();await p.waitForSelector('#next');assert.equal((await p.saved()).balance,s.balance)
 await p.click('#next');await p.click('#play');assert.match(await p.innerText('#levels'),/Level 62/);assert.deepEqual(p.errors,[])
}
const ending=async()=>{
 // Hints: free in relaxed mode, one ingredient at a time, and following them serves the drink.
 const p=await open({level:65,relax:true});await p.click('#go');await p.ready()
 for(let n=1;n<=5;n++){await p.click('#hint');assert.equal(await p.locator('.hint').count(),n)}
 assert.deepEqual(await p.evaluate(()=>{const m=document.querySelector('main');m.scrollLeft=m.scrollTop=50;return [m.scrollLeft,m.scrollTop,scrollX,scrollY]}),[0,0,0,0]);await p.fits();await p.shot('hint')
 const way=await p.evaluate(()=>[...document.querySelectorAll('.hint')].map(e=>[+e.style.getPropertyValue('--hint').replace(/"/g,''),+e.dataset.i]).sort((a,b)=>a[0]-b[0]).map(a=>a[1])),g=await p.locator('#board').boundingBox()
 for(const [k,i] of way.entries()){await p.mouse.move(...spot(g,i));if(!k)await p.mouse.down()}
 await p.mouse.up();await p.waitForSelector('#next');assert.equal(await p.locator('#hint').count(),0);assert.deepEqual(p.errors,[])
 // Against the clock a hint costs five seconds, and the last level ends with everyone at the bar.
 const q=await open({level:79,top:79,combo:0,done:[...Array(79).keys()],met:[16,15,16,16,15]});await q.click('#go');await q.ready()
 // Measured inside the page, so a busy computer cannot stretch it.
 const cost=await q.evaluate(async()=>{const s=()=>+document.querySelector('#clock').textContent.slice(3),from=s();document.querySelector('#hint').click();for(let n=0;n<4;n++)await new Promise(requestAnimationFrame);return from-s()});assert.ok(cost>=5&&cost<=7,'cost '+cost)
 await q.serve();await q.waitForSelector('#next');await q.click('#next');await q.waitForSelector('.crowd');assert.equal(await q.locator('.crowd span').count(),5)
 const out=await q.evaluate(()=>[...document.querySelectorAll('.crowd span,.card')].map(e=>{const b=e.getBoundingClientRect();return [e.className,b.left,b.top,b.right,b.bottom,b.height]}));for(const [n,l,t,r,b,h] of out)assert.ok(h>30&&l>=-width*.03&&t>=-1&&r<=width*1.03&&b<=height+1,'ending '+[n,l,t,r,b])
 await q.shot('ending');await q.click('#retry');assert.equal(await q.locator('.party').count(),0);await q.click('.now');assert.match(await q.innerText('#levels'),/Level 81/);assert.deepEqual(q.errors,[])
}
// The map and the levels after 80.
const map=async()=>{
 const done=[...Array(99).keys()],p=await open({level:99,top:99,done,stars:{98:3,97:2},balance:0,relax:true,stay:true})
 await p.click('#levels');await p.waitForSelector('.now');await p.fits();await p.shot('map')
 assert.ok(await p.locator('[data-level="100"]').isDisabled());assert.equal(await p.locator('[data-level="98"] small').innerText(),'★★★')
 const r=await p.evaluate(()=>{const l=document.querySelector('.levels'),n=[...document.querySelectorAll('.trail [data-level]')].map(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom]}),h=document.querySelector('.now').getBoundingClientRect();return {wide:l.scrollWidth-l.clientWidth,n,h:[h.top,h.bottom]}})
 assert.ok(r.wide<=0,'map scrolls sideways');assert.ok(r.h[0]>=0&&r.h[1]<=height,'current level is off screen')
 for(const [i,b] of r.n.entries()){assert.ok(b[0]>=0&&b[2]<=width,'node leaves the map');const a=r.n[i-1];assert.ok(!a||b[3]<=a[1]||b[0]>=a[2]||b[2]<=a[0],'nodes overlap')}
 await p.click('#older');assert.equal(await p.locator('[data-level="0"]').count(),1);await p.shot('map-start');await p.click('#return');await p.click('#levels')
 // Level 100: no mistakes, three stars, and the chapter gift.
 await p.click('.now');await p.click('#go');await p.ready();await p.serve();await p.waitForSelector('.stars');await p.fits();await p.shot('stars')
 assert.equal(await p.locator('.stars i:not(.off)').count(),3);assert.match(await p.innerText('.inner'),/Hadiah bab/)
 let s=await p.saved();assert.deepEqual([s.top,s.stars[99]],[100,3]);assert.ok(s.balance>=18)
 // Coming back pays nothing; a hint costs a star, but the best stays.
 await p.click('#retry');await p.ready();await p.click('#hint');await p.serve();await p.waitForSelector('.stars');assert.equal(await p.locator('.stars i:not(.off)').count(),2)
 const again=await p.saved();assert.deepEqual([again.balance,again.stars[99],again.top],[s.balance,3,100]);assert.deepEqual(p.errors,[])
}
const beyond=levels=>async()=>{
 const p=await open({level:80,top:5000,relax:true})
 for(const level of levels){
  await p.evaluate(l=>localStorage.keburu=JSON.stringify({...JSON.parse(localStorage.keburu),level:l}),level);await p.reload();await p.click('#play')
  await p.fits();await p.shot('far-'+(level+1)+'-order');await p.click('#go');await p.ready();await p.fits();await p.shot('far-'+(level+1))
  const tile=await p.locator('[data-i="0"]').boundingBox();assert.ok(tile.width>=(height<400?38:44)&&tile.height>=(height<400?36:44),'tile '+[level+1,tile.width,tile.height])
  // Recipe icons stay inside the order ticket.
  assert.deepEqual(await p.evaluate(()=>{const t=document.querySelector('#target').getBoundingClientRect();return [...document.querySelectorAll('.target .tile')].filter(e=>{const b=e.getBoundingClientRect();return b.left<t.left-1||b.right>t.right+1||b.width<14}).length}),0,'recipe of level '+(level+1))
  if(level===130){await p.tip('Resep berubah');await p.ready()}
  await p.serve();if(level===101){await p.tip('Gelas kedua');await p.ready();await p.serve()}
  await p.waitForSelector('.stars');assert.ok((await p.saved()).done.includes(level))
 }
 assert.deepEqual(p.errors,[])
}
// The third star, and what the player is told without it.
const gold=async()=>{
 const p=await open({level:7,top:7,relax:true}),lit=()=>p.locator('.stars i:not(.off)').count()
 await p.click('#go');await p.ready();assert.equal(await p.locator('.bonus').count(),0);await p.serve();await p.waitForSelector('#next');await p.click('#next')
 assert.match(await p.innerText('.lesson'),/petak emas/);await p.fits();await p.shot('gold-order');await p.click('#go');await p.ready();await p.fits();await p.shot('gold-play')
 assert.match(await p.getAttribute('.bonus','aria-label'),/petak emas/)
 await p.serve(false,true);await p.tip('cari jalur petak emas');await p.fits();await p.shot('gold-around');await p.mouse.up()
 await p.waitForSelector('.stars');assert.equal(await lit(),2);assert.match(await p.innerText('.inner'),/Lewat petak emas bisa/);await p.fits();await p.shot('gold-missed')
 await p.click('#retry');await p.ready();await p.serve(false);await p.tip('Lewat petak emas');await p.shot('gold-across');await p.mouse.up();await p.waitForSelector('.stars');assert.equal(await lit(),3)
 await p.click('#retry');await p.ready();await p.click('#hint');await p.tip('paling banyak');await p.fits();await p.shot('gold-hint');await p.serve();await p.waitForSelector('.stars');assert.equal(await lit(),2);assert.match(await p.innerText('.inner'),/Tanpa petunjuk/);await p.fits()
 assert.equal((await p.saved()).stars[8],3);assert.deepEqual(p.errors,[])
}
// Kejar waktu must not leave its board behind, and a browser that cannot save has to say so.
const fixes=async()=>{
 const look=()=>p.evaluate(()=>[...document.querySelectorAll('#board [data-i]')].map(e=>e.classList[1]).join()),p=await open({level:90,top:90,relax:true})
 await p.click('#go');await p.ready();const board=await look();assert.equal(board.split(',').length,20);await p.click('#pause');await p.click('#quit')
 await p.click('#endless');await p.click('#go');await p.ready();await p.click('#pause');await p.click('#quit');await p.click('#play');await p.click('#go');await p.ready();assert.equal(await look(),board)
 const q=await open({level:3,relax:true});assert.equal(await q.locator('[role=alert]').count(),0)
 await q.evaluate(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('full')}})})
 await q.click('#go');await q.ready();await q.serve();await q.waitForSelector('#next');assert.match(await q.innerText('.inner'),/tidak bisa disimpan/);await q.fits();await q.shot('unsaved-result')
 await q.click('#logo');assert.match(await q.innerText('.tagline'),/tidak bisa disimpan/);await q.shot('unsaved-title')
 const b=await q.locator('.tagline').boundingBox();assert.ok(b.x>=0&&b.x+b.width<=width,'warning leaves the screen')
 assert.deepEqual([p.errors,q.errors],[[],[]])
}
const newcomers=async()=>{
 const p=await open({level:80,top:80,relax:true,met:[16,16,16,16,16,1,1,1]})
 await p.click('#go')
 for(const [i,name] of ['Tara','Mbah Karto','Kirana'].entries()){
  await p.ready();await p.fits()
  assert.equal(await p.getAttribute('#guest','aria-label'),name)
  await p.shot('new-'+i);await p.serve();await p.waitForSelector('.story')
  assert.equal(await p.innerText('.story cite'),name);assert.equal((await p.saved()).met[i+5],2)
  await p.fits();await p.shot('new-result-'+i)
  if(i<2)await p.click('#next')
 }
 await p.click('#logo');await p.click('#stories')
 assert.equal(await p.locator('.tales article').count(),8)
 await p.locator('.tales article').last().scrollIntoViewIfNeeded()
 await p.shot('new-stories');assert.deepEqual(p.errors,[])
}
const scenes={gold,fixes,newcomers,map,farA:beyond([80,90,101]),farB:beyond([110,120,130]),farC:beyond([140,151,1100]),twoCups,changes,endless,edges,habits,titleScreen,tutorial,extras,chapterShop,stars,ending}
const queue=(process.argv[5]||process.env.SCENES)?.split(',')||Object.keys(scenes)
// Three pages at a time keep the clock honest on slower machines.
try{await Promise.all([1,2,3].map(async()=>{while(queue.length)await scenes[queue.shift()]()}));console.log('OK: two cups, changed order, endless',width)}finally{await browser.close()}
