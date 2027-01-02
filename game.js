import {createLevel,createEndless,createDaily,nextCup,twistState,applyTwist,covered,startRound,tick,submit,reward,extend,matches,solve,columns,recipes,recipeOf,seeded,themes,routes,goldFrom} from './puzzle.mjs'
import {createGlass,setCoaster,showGuest,snapshot,pose as portrait} from './customer.mjs'
import {pour} from './minuman.mjs'
import {pack,unpack} from './cadangan.mjs'
import {play,renderMusic} from './sound.mjs'
import {glove,raiseGlove} from './cursor.mjs'
import {createSparks} from './sparks.mjs'
import {guests,customerAt,shop,stories,milestones,thanks,tray,coaster,gift,opening,stock} from './kedai.mjs'
const $=id=>document.getElementById(id)
const screenEl=$('screen'),main=document.querySelector('main'),modal=document.querySelector('dialog')
const ingredients={coffee:'Kopi',milk:'Susu',ice:'Es',berry:'Stroberi',chocolate:'Cokelat',palm:'Gula aren',hole:'Petak kosong'}
const names={esKopiSusu:'Es kopi susu',kopiSusu:'Kopi susu',esKopi:'Es kopi',moka:'Es moka',aren:'Es kopi gula aren',pekat:'Es kopi ekstra pekat',arenMoka:'Es moka gula aren',stroberiMoka:'Es moka stroberi',pekatAren:'Es kopi aren pekat'}
// Names after a customer changes their mind.
const changed={
 ice:{esKopiSusu:'Kopi susu',moka:'Moka tanpa es',aren:'Kopi gula aren tanpa es',pekat:'Kopi ekstra pekat tanpa es'},
 milk:{esKopiSusu:'Es kopi cokelat',aren:'Es kopi aren cokelat',pekat:'Es kopi cokelat ekstra pekat'}
}
const chapters=[[1,'Kenalan'],[6,'Menu lengkap'],[11,'Kenali pelanggan'],[21,'Berubah pikiran'],[31,'Dua gelas'],[41,'Jam ramai'],[51,'Resep panjang'],[61,'Petak kosong'],[71,'Barista andal']]
const personas={
 pelupa:['Si Pelupa','Resepnya tertutup setelah 3 detik. Ketuk untuk mengintip.','Tadi aku pesan apa, ya?'],
 buru:['Si Buru-buru','Waktunya lebih singkat 5 detik.','Cepat ya, aku telat!'],
 perfeksionis:['Si Perfeksionis','Sekali salah urutan, langsung gagal.','Harus pas, ya.'],
 langganan:['Si Langganan','Mau racikan terakhir yang kamu sajikan. Lupa? Ketuk resep saat bermain.','Seperti biasa, Mas!'],
 sultan:['Si Sultan','Dua gelas sekaligus, tip dua kali lipat.','Dua gelas. Tip aman!'],
 labil:['Si Labil','Pesanan bisa berubah di tengah jalan.','Hmm, ini dulu deh.']
}
// Levels never end. The first 80 teach everything, then the themes take turns.
function chapter(l){
 if(l>=80){const [name,lesson]=themes[Math.floor((l-80)/10)%themes.length];return {name,lesson,start:l%10===0}}
 const [from,name]=chapters.filter(c=>c[0]<=l+1).at(-1)
 return {name,start:from===l+1}
}
// Invented drinks carry their name in the key.
const nameOf=key=>names[key]||(recipeOf(key).includes('ice')?'Es kopi ':'Kopi ')+key.slice(1).split(':')[0].toLowerCase()
const regulars=()=>top>=80?guests.length:5
let saved={}
try{saved=JSON.parse(localStorage.keburu||'{}')}catch{}
let level=saved.level??0,muted=!!saved.muted,quiet=saved.quiet??muted,relax=saved.relax??true,guide=false,tutored=!!saved.tutored,reduced=saved.reduced??matchMedia('(prefers-reduced-motion: reduce)').matches
let balance=saved.balance||0,combo=saved.combo||0,record=saved.record||{score:0,served:0},done=new Set(saved.done),best=saved.best||{}
// The shop, the customers' stories and the daily order.
let owned=new Set(saved.owned),worn=saved.worn||{},met=guests.map((_,i)=>saved.met?.[i]??0),seen=saved.seen||0,starSeen=saved.starSeen||0,daily=saved.daily||{},today=false,here=null,hints=0,helped=false,C=3,R=4
// The map: how far the player has come, and up to three stars per level.
let top=Math.max(saved.top||0,level,...[...done].map(n=>n+1)),stars=saved.stars||{}
let waitingSince=0,pausedAt=0,context,scene,paintGlass,pose='order',round,initial,active=null,endless=null,usual=saved.usual,shut=false,back,hold,wantPause=false,lastPoint,bounds,emit,path=[],solved=[],music,timer,delay,feedback,guestId
const starsOf=i=>stars[i]||(done.has(i)?1:0),total=()=>Array.from(done,starsOf).reduce((a,n)=>a+n,0)
const state=()=>JSON.stringify({level,top,stars,tutored,muted,quiet,relax,reduced,balance,combo,record,usual,done:[...done],best,owned:[...owned],worn,met,seen,starSeen,daily})
// Private windows and full disks refuse to save. The player has to know before leaving.
let unsaved=false
function save(){
 try{localStorage.keburu=state();unsaved=false}catch{unsaved=true}
}
const buzz={coffee:8,milk:8,ice:8,berry:8,chocolate:8,palm:8,ready:[14,40,22],wrong:60}
function sfx(name){
 if(muted)return
 if(buzz[name])navigator.vibrate?.(buzz[name])
 if(!window.AudioContext)return
 context??=new AudioContext()
 if(context.state==='suspended')context.resume()
 play(name,context)
}
// Music starts on the first click, because browsers block audio before that.
async function tune(){
 if(document.hidden||(muted&&quiet)){context?.suspend();return}
 if(!window.AudioContext)return
 context??=new AudioContext()
 if(context.state!=='running')context.resume()
 if(!music&&!quiet){
  music=context.createGain();music.connect(context.destination)
  const loop=context.createBufferSource()
  loop.buffer=await renderMusic();loop.loop=true;loop.connect(music);loop.start()
 }
 music?.gain.setTargetAtTime(quiet?0:round.phase==='paused'?.35:1,context.currentTime,.12)
}
function sound(){
 $('sound').innerHTML='<svg viewBox="0 0 24 24"><path d="M2 9h4l6-5v16l-6-5H2z"/><path d="'+(muted?'M16 9l6 6m0-6-6 6':'M15 8q4 4 0 8m3-11q7 7 0 14')+'" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>'
 $('sound').setAttribute('aria-pressed',!muted)
 $('sound').title=muted?'Nyalakan efek suara':'Matikan efek suara'
 $('music').innerHTML='<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round" fill="none"/><ellipse cx="6" cy="18" rx="3.5" ry="2.9"/><ellipse cx="17" cy="16" rx="3.5" ry="2.9"/>'+(quiet?'<path d="M3 3l18 18" stroke="#fff0d4" stroke-width="5.5"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>':'')+'</svg>'
 $('music').setAttribute('aria-pressed',!quiet)
 $('music').title=quiet?'Nyalakan musik':'Matikan musik'
}
$('sound').onclick=()=>{muted=!muted;sound();save()}
$('music').onclick=()=>{quiet=!quiet;sound();save()}
document.addEventListener('click',e=>{if(e.target.closest('button'))sfx('tap');tune()})
new Phaser.Game({
 type:Phaser.CANVAS,parent:'cup',width:240,height:320,transparent:true,banner:false,
 fps:{limit:30},audio:{noAudio:true},input:{mouse:false,touch:false,keyboard:false},
 scene:{
  create(){
   scene=this;paintGlass=createGlass(this)
   if(round.phase==='playing')draw()
   if(round.phase==='paused')scene.scene.pause()
  }
 }
})
// The callout pops again whenever the customer says something new.
function say(line){
 const bubble=$('speech')
 if(bubble.textContent===line)return
 bubble.textContent=line
 bubble.classList.remove('pop');void bubble.offsetWidth;bubble.classList.add('pop')
}
const request=()=>habit()?.[2]||(initial.second?'Dua gelas, ya!':nameOf(initial.key)+[' satu, ya!',' ya, Kak!',', tolong!'][(endless?endless.turn:level)%3])
function expression(state){
 pose=state
 $('counter').classList.remove('pleased')
 if(state!=='wait'&&state!=='impatient')$('counter').classList.remove('ready','watching')
 showGuest(guestId,pose,guests[guestId])
 const line={order:request(),wait:request(),impatient:'Sebentar lagi?',timeout:'Waktunya habis!',happy:thanks[guestId][met[guestId]%3]}[state]
 say(line)
}
function motion(){
 main.classList.toggle('reduced',reduced)
 $('motion').setAttribute('aria-pressed',String(reduced))
 $('motion').title=reduced?'Aktifkan gerakan':'Kurangi gerakan'
 showGuest(guestId,pose,guests[guestId])
}
$('motion').onclick=()=>{reduced=!reduced;motion();save()}
const clock=ms=>'00:'+String(Math.ceil(ms/1000)).padStart(2,'0')
const recipe=(list=initial.recipe,shut=false)=>'<div class="recipe'+(shut?' covered':'')+'">'+list.map((k,i)=>`<span class="tile ${k}" data-name="${ingredients[k]}" data-number="${i+1}" role="img" aria-label="${i+1}. ${shut?'Tertutup':ingredients[k]}"></span>`).join('<span>›</span>')+'</div>'
const habit=()=>personas[initial.trait||(initial.twist?'labil':'')]
const rule=()=>initial.trait==='langganan'&&!initial.hide?'Belum ada riwayat, jadi resepnya ditampilkan.':habit()[1]
const title=()=>shut&&round.hide==='usual'?'Seperti biasa':round.changed?changed[round.changed][round.key]:nameOf(round.key)
const teaching=()=>guide||!endless&&!today&&level===0
// Kejar waktu always runs against the clock.
const calm=()=>guide||relax&&!endless
const timeLeft=()=>guide?'Latihan':calm()?'∞':clock(round.ms)
function drink(key=initial.key,mix=recipeOf(key),label=nameOf(key)){
 const n=mix.join()===recipeOf(key).join()?Object.keys(names).indexOf(key):-1
 // Invented and changed drinks are put together from their ingredients.
 if(n<0)return '<canvas class="drink poured" width="400" height="400" role="img" aria-label="'+label+'" data-mix="'+mix+'" data-tint="'+[...key].reduce((a,c)=>a+c.charCodeAt(),0)+'"></canvas>'
 // The three long drinks are the third row of the picture.
 return '<div class="drink" role="img" aria-label="'+label+'" style="--x:'+n%3*50+'%;--y:'+Math.floor(n/3)*50+'%"></div>'
}
function order(fresh=true){
 cancelAnimationFrame(timer);clearTimeout(delay);clearTimeout(feedback)
 // The last board of Kejar waktu must not become the level.
 if(endless)fresh=true
 endless=null;shut=false;back=()=>order(false)
 // Every way out of the tutorial comes through here. Its board is for practice only.
 if(guide){guide=false;tutored=fresh=true;save()}
 leaveHome()
 if(fresh||!!initial.daily!==today){
  initial=today?createDaily(dateKey()):createLevel(level,seeded('level '+level),usual)
  initial.paid=today?daily.date===initial.daily:done.has(level)
 }
 round={phase:'order'}
 main.classList.remove('active','paused')
 $('pause').hidden=true
 guestId=today?+initial.daily.slice(-2)%regulars():customerAt(level)
 $('cup').hidden=true
 $('coins').textContent=balance
 arrive((today?'hari':level)+'-'+guestId);expression('order')
 const seat=`Pesanan ${guests[guestId]}${habit()?` <span class="trait">${habit()[0]}</span>`:''}${comboChip()}`,secret=initial.hide==='usual'
 screenEl.innerHTML=`<section class="card ticket">
 <div class="meta">${today?'<button id="return">‹ Kembali</button>':`<button id="levels" title="Pilih level" aria-label="Pilih level"><svg viewBox="0 0 20 20" fill="currentColor"><rect width="8" height="8" rx="2"/><rect x="11" width="8" height="8" rx="2"/><rect y="11" width="8" height="8" rx="2"/><rect x="11" y="11" width="8" height="8" rx="2"/></svg>Level ${level+1}</button>`}${modeButton(initial.seconds+' detik')}</div>
 ${initial.second?`<div class="label both">${seat}</div><div class="pair">${[initial,initial.second].map(o=>`<div>${drink(o.key)}<h1>${nameOf(o.key)}</h1>${recipe(o.recipe)}</div>`).join('')}</div>`:
 `<div class="order${secret?' secret':''}">${drink()}<div><div class="label">${seat}</div><h1>${secret?'Seperti biasa':nameOf(initial.key)}</h1></div></div>
 <div class="sequence">${recipe(initial.recipe,secret)}</div>`}
 <p class="lesson">${today?(initial.paid?'Sudah disajikan. Main lagi untuk bersenang-senang.':'Satu pesanan istimewa setiap hari. Hadiah +5 koin.'):habit()?rule():level===goldFrom?'Ada <b>petak emas</b>. Jalur biasa dapat ★★, jalur lewat petak emas dapat ★★★.':chapter(level).start&&chapter(level).lesson?chapter(level).lesson:initial.board.includes('hole')?'Petak kosong tidak bisa dilewati.':initial.second?'Dua gelas, satu waktu. Selesaikan dari kiri.':'Usap bahan sesuai urutan tanpa mengangkat jari.'}</p>
 <button id="go" class="primary">Mulai <span>➜</span></button></section>`
 document.querySelectorAll('.poured').forEach(pour)
 if(today)$('return').onclick=home
 else $('levels').onclick=menu
 $('mode').onclick=()=>{relax=!relax;save();order(false)}
 $('go').onclick=()=>begin()
}
function modeButton(time){
 return `<button id="mode" aria-label="Ganti batas waktu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><circle cx="12" cy="13" r="9"/><path d="M12 13V7m-4-6h8"/></svg>${relax?'Santai':time+' <b>+1🪙</b>'}</button>`
}
function leaveHome(){
 main.classList.remove('home','shopping','party','mapping')
 if(!homing&&!deep){deep=true;history.pushState(1,'')}
}
// The phone's Back button pauses a round, and leads from any other screen to the title.
let deep=false,homing=false
window.addEventListener('popstate',()=>{
 if(!deep)return
 deep=false
 if(modal.open)resume()
 else if(!guide&&(round.phase==='playing'||round.phase==='between'))pause()
 else{home();return}
 deep=true;history.pushState(1,'')
})
function home(){
 // Lanjut always means the next level that is not finished yet.
 const jump=done.has(level);if(jump){level=top;save()}
 homing=true;today=false;order(!initial||jump);back=home;here=null;homing=false
 if(deep){deep=false;history.back()}
 main.classList.add('home')
 screenEl.innerHTML=`<section class="title">
 <div class="sun" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
 ${garland('lampu')}
 <div class="table" aria-hidden="true"></div>
 <div class="brew" aria-hidden="true">
  <div class="steam"><i></i><i></i><i></i></div><img class="mug" src="assets/mug.webp" alt="">
  <svg class="thread" viewBox="0 0 100 94"><path d="M-7 30C-9 6 2-9 20-9S62-20 82-7S82 17 68 21"/><path class="tip" d="M72 15l-5.500 6.200 8 2"/></svg>
  <span class="tile float coffee"></span><span class="tile float milk"></span><span class="tile float ice"></span>
  <span class="tile crumb coffee"></span><span class="tile crumb chocolate"></span>
 </div>
 <div class="side"><h1 class="wordmark"><img src="assets/logo.webp" alt="Sambung Seduh"></h1><p class="tagline"${unsaved?' role="alert">Progres tidak bisa disimpan di browser ini':'>Puzzle racik kopi'}</p>
 <button id="play" class="primary">${done.size||level?'Lanjut · Level '+(level+1):'Mulai'}</button>
 <div class="more"><button id="today">${daily.date===dateKey()?'✓':'☀'} Hari ini</button><button id="endless">Kejar waktu</button><button id="levels">Peta</button>
 <button id="shop"${opening(top-top%10)?.[3]>seen||total()-total()%50>starSeen?' class="news"':''}>Hias kedai</button><button id="stories">Cerita</button><button id="how">Cara main</button></div></div></section>`
 $('play').onclick=()=>tutored||done.size||level?order(false):tutorial()
 $('how').onclick=tutorial
 $('today').onclick=()=>{today=true;order()}
 $('shop').onclick=shopCard
 $('stories').onclick=storyCard
 $('endless').onclick=endlessCard
 $('levels').onclick=menu
 $('backup').onclick=backupCard
}
$('logo').onclick=$('title').onclick=home
// The customer walks over from the door, unless this one is already at the bar.
function arrive(who){
 if(here===who)return
 // The next customer waits until the last one has made room.
 $('counter').classList.toggle('late',here!==null)
 if(here!==null&&!reduced)leave()
 here=who;$('counter').classList.remove('enter')
 if(!reduced){void $('counter').offsetWidth;$('counter').classList.add('enter')}
}
// The last customer steps back from the bar and walks off past the window.
function leave(){
 const box=$('guest').querySelector('canvas').getBoundingClientRect(),room=$('cafe').getBoundingClientRect(),copy=snapshot(),way=document.createElement('div')
 if(!copy.width)return
 copy.style.cssText='left:'+(box.left-room.left)+'px;top:'+(box.top-room.top)+'px;width:'+box.width+'px;height:'+box.height+'px'
 way.className='leaving';way.append(copy);$('cafe').insertBefore(way,$('counter'))
 setTimeout(()=>way.remove(),950)
}
for(const type of ['animationend','animationcancel'])$('counter').addEventListener(type,e=>{if(e.animationName==='walkin'&&!$('counter').getAnimations().some(a=>a.animationName==='walkin'))$('counter').classList.remove('enter')})
function dateKey(date=new Date()){return date.toLocaleDateString('sv')}
function dayBefore(key){const d=new Date(key+'T12:00');d.setDate(d.getDate()-1);return dateKey(d)}
// A string of bulbs or flags that hangs in two arcs.
function garland(kind){
 return '<div class="lights '+kind+'" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 12Q25 104 50 12Q75 104 100 12"/></svg>'+
  Array.from({length:13},(_,i)=>{const x=i*100/12,y=12+46*Math.sin(Math.PI*(x%50)/50);return '<i style="left:'+x+'%;top:'+y+'%;--n:'+i%5+'"></i>'}).join('')+'</div>'
}
const paint=({hue,pattern})=>({'--h':hue,'--pattern':['none','repeating-linear-gradient(45deg,#fff3 0 7px,#0000 7px 18px)','radial-gradient(circle,#fff6 24%,#0000 28%) 0 0/15px 15px','repeating-linear-gradient(#fff3 0 9px,#0000 9px 18px),repeating-linear-gradient(90deg,#fff3 0 9px,#0000 9px 18px)'][pattern]})
function dress(){
 const under=worn.tatakan?coaster(+worn.tatakan.slice(1)):{};setCoaster(under.hue,under.pattern)
 const painted=worn.nampan&&paint(tray(+worn.nampan.slice(1)))
 main.classList.toggle('painted',!!painted)
 for(const k in painted||{})main.style.setProperty(k,painted[k])
 $('cafe').dataset.mood=worn.suasana||'pagi'
 $('wall').innerHTML=worn.dinding?garland(worn.dinding):''
 $('ornament').hidden=!worn.meja
 if(worn.meja){$('ornament').src='assets/'+worn.meja+'.webp';$('ornament').className=worn.meja}
}
function shopCard(){
 leaveHome();main.classList.add('shopping');say('Wah, mau dihias?')
 const scroll=document.querySelector('.goods')?.scrollTop||0,next=Math.floor(top/10)*10+10,sum=total(),goal=sum-sum%50+50
 if(seen<top||starSeen<sum){seen=top;starSeen=sum;save()}
 // The tray on the card shows what the painted ones look like.
 const look=(slot,id)=>slot==='meja'&&id?`<img src="assets/${id}.webp" alt="">`:slot==='tatakan'?`<i class="coaster" style="--h:${id?coaster(+id.slice(1)).hue:328}"></i>`:slot==='nampan'?`<i${id?' style="'+Object.entries(paint(tray(+id.slice(1)))).map(e=>e.join(':')).join(';')+'" class="painted"':''}></i>`:''
 screenEl.innerHTML=`<section class="card"><div class="inner"><h1>Hias kedai</h1><p class="lesson">🪙 ${balance} koin &nbsp; • &nbsp; Level ${next} membuka <b>${opening(next)[1]}</b><br>★ ${sum} bintang &nbsp; • &nbsp; ★ ${goal} membuka <b>${gift(goal)[1]}</b></p><div class="goods">${shop.map(({slot,name,items})=>
  `<h2>${name}</h2><div>${stock(slot,top,sum).map(([id,label,price])=>{
   const mine=!price||owned.has(id),on=(worn[slot]||items[0][0])===id
   return `<button data-slot="${slot}" data-item="${id}" aria-pressed="${on}" ${mine||balance>=price?'':'disabled'}>${look(slot,id)}${label}<small>${on?'Dipakai':mine?'Pakai':'🪙 '+price}</small></button>`
  }).join('')}</div>`).join('')}</div><button id="return">Kembali</button></div></section>`
 document.querySelector('.goods').scrollTop=scroll
 $('return').onclick=home
 document.querySelectorAll('[data-item]').forEach(el=>el.onclick=()=>{
  const {slot,item}=el.dataset,price=stock(slot,top,sum).find(i=>i[0]===item)[2]
  if(price&&!owned.has(item)){
   if(balance<price)return
   balance-=price;owned.add(item);$('coins').textContent=balance;sfx('win')
  }
  worn[slot]=item;save();dress();shopCard()
 })
}
function storyCard(){
 leaveHome();say('Mau dengar ceritaku?')
 screenEl.innerHTML=`<section class="card"><div class="inner"><h1>Cerita pelanggan</h1><div class="tales">${guests.slice(0,regulars()).map((name,id)=>{
  const open=milestones.filter(n=>met[id]>=n).length
  return `<article><div class="face"><span></span></div><div><h2>${name} <small>${'♥'.repeat(open)+'♡'.repeat(milestones.length-open)}</small></h2>${stories[id].slice(0,open).map(t=>`<p>${t}</p>`).join('')}${open<milestones.length?`<p class="locked">Sajikan ${milestones[open]-met[id]} pesanan lagi untuk ${open?'lanjutannya':'mendengar ceritanya'}.</p>`:''}</div></article>`
 }).join('')}</div><button id="return">Kembali</button></div></section>`
 document.querySelectorAll('.face span').forEach((el,id)=>portrait(el,id,0))
 $('return').onclick=home
}
// Progress lives on this device only. The code carries it to another one.
function backupCard(){
 leaveHome();say('Simpan baik-baik, ya!')
 screenEl.innerHTML=`<section class="card"><div class="inner"><h1>Cadangan progres</h1>
 <p class="lesson">Salin kode dan simpan di catatan. Di HP lain, tempel kodenya di sini, lalu tekan Pulihkan.</p>
 <textarea id="code" aria-label="Kode progres" placeholder="Tempel kode di sini" spellcheck="false" autocomplete="off"></textarea>
 <p class="lesson" id="note" aria-live="polite">&nbsp;</p>
 <div class="results"><button id="copy">Salin kode</button><button id="restore" class="primary">Pulihkan</button></div><button id="return">Kembali</button></div></section>`
 const code=$('code'),note=t=>{$('note').textContent=t}
 $('return').onclick=home
 $('copy').onclick=async()=>{
  code.value=await pack(state());code.select()
  let ok=true
  try{await navigator.clipboard.writeText(code.value)}catch{ok=document.execCommand('copy')}
  note(ok?'Kode tersalin.':'Salin kode di atas secara manual.')
 }
 $('restore').onclick=async()=>{
  let next
  try{next=await unpack(code.value)}catch{note('Kode tidak cocok. Pastikan tersalin semua.');return}
  if($('code')===code)restoreCard(next)
 }
}
function restoreCard(next){
 const line=(level,sum,coins)=>`<b>Level ${level+1}</b><small>★ ${sum} &nbsp; • &nbsp; ${coins} koin</small>`
 screenEl.innerHTML=`<section class="card"><div class="inner"><h1>Ganti progres?</h1>
 <div class="stats swapping"><span>Sekarang${line(top,total(),balance)}</span><span>Dari kode${line(next.top,next.done.reduce((a,n)=>a+(next.stars[n]||1),0),next.balance)}</span></div>
 <p class="lesson">Progres sekarang akan hilang dan tidak bisa dikembalikan, kecuali kodenya sudah kamu salin.</p>
 <div class="results"><button id="return">Batal</button><button id="replace" class="primary">Ganti</button></div></div></section>`
 $('return').onclick=backupCard
 $('replace').onclick=()=>{try{localStorage.keburu=JSON.stringify(next)}catch{unsaved=true;home();return}location.reload()}
}
// A practice cup on the first board. No clock, coins, records or combo.
function tutorial(){
 leaveHome();guide=true;endless=null;guestId=0
 initial={...createLevel(0),paid:true};round={phase:'order'};arrive('latihan')
 begin()
}
function tutorialEnd(){
 glove('');$('cup').hidden=true
 screenEl.innerHTML=`<section class="card"><div class="inner"><h1>Siap buka kedai!</h1>
 <ul class="rules"><li>Salah langkah? <b>Geser mundur</b>.</li><li>Tanpa salah beruntun: <b>combo</b>!</li><li>Santai saja, <b>tanpa batas waktu</b>.</li><li>Mau tantangan? Ketuk <b>Santai</b>.</li></ul>
 <div class="results"><button id="retry">Ulangi</button><button id="next" class="primary">Main</button></div></div></section>`
 main.classList.remove('active')
 $('retry').onclick=tutorial
 $('next').onclick=()=>order()
}
function endlessCard(){
 leaveHome()
 screenEl.innerHTML=`<section class="card"><div class="inner"><h1>Kejar waktu</h1>
 <p class="lesson">Pelanggan datang terus dan waktunya makin singkat, dari 30 ke 15 detik. Selesai saat waktu habis.</p>
 <div class="stats"><span>Rekor skor<b>${record.score}</b></span><span>Pesanan terbanyak<b>${record.served}</b></span></div>
 <div class="results"><button id="return">Kembali</button><button id="go" class="primary">Mulai</button></div></div></section>`
 $('return').onclick=()=>back()
 $('go').onclick=startEndless
}
function startEndless(){
 endless={turn:0,score:0,served:0,coins:0,top:0}
 nextCustomer()
}
function nextCustomer(){
 guestId=endless.turn++%regulars()
 initial=createEndless(endless.served,Math.random,usual,guestId)
 round={phase:'order'};arrive('endless-'+endless.turn);begin()
}
function comboChip(){return combo>1?` <span class="combo">Combo ×${combo}</span>`:''}
const STEP=88
// A winding path that grows with the player. `from` keeps very long journeys light.
function menu(e,from=Math.max(0,level-90)){
 leaveHome();main.classList.add('mapping')
 const end=Math.ceil((top+8)/10)*10,count=end-from,H=count*STEP+150,x=i=>50+31*Math.sin(i*.82),y=i=>H-95-(i-from)*STEP
 let path='M'+x(from)+' '+y(from),walked='',bands='',things='',nodes=''
 for(let i=from;i<end;i++){
  if(i>from){const m=(y(i)+y(i-1))/2;path+=' C'+x(i-1)+' '+m+' '+x(i)+' '+m+' '+x(i)+' '+y(i)}
  if(i===Math.max(from,top))walked=path
  const part=chapter(i)
  if(part.start||i===from){let n=1;while(i+n<end&&!chapter(i+n).start)n++
   bands+=`<div class="band" style="--k:${i<80?chapters.findIndex(c=>c[1]===part.name):Math.floor(i/10)};bottom:${i===from?0:(i-from)*STEP+50}px;height:${n*STEP+(i===from?50:0)+(i+n===end?100:44)}px"><h2 style="${x(i)>50?'left':'right'}:5%">${part.name}</h2></div>`}
  // Something small to look at on the empty side of the path.
  if(i%3===1&&!part.start)things+=`<img src="assets/${['kaktus','mug','vas','seduh','kue','radio','salju','kucing','gramofon','koki'][(i-1)/3%10]}.webp" alt="" style="top:${y(i)}px;left:${x(i)>50?15:85}%">`
  const won=starsOf(i)
  nodes+=`<button data-level="${i}" class="${i===top?'now':done.has(i)?'complete':''}" style="left:${x(i)}%;top:${y(i)}px" ${i>top?'disabled':''} aria-label="Level ${i+1}${i>top?', terkunci':', '+won+' bintang'}">${i===top?'<span class="face"><span></span></span>':''}${i+1}${won?`<small>${'★'.repeat(won)}<i>${'★'.repeat(3-won)}</i></small>`:(i+1)%10?'':'<small class="gift">+15 🪙</small>'}</button>`
 }
 screenEl.innerHTML=`<section class="map"><div class="levels"><div class="land" style="height:${H}px">${bands}<div class="trail"><svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${path}"/><path class="walked" d="${walked}"/></svg>${things}${nodes}${from?'<button id="older">Level sebelumnya</button>':''}</div></div></div>
 <div class="maphead"><button id="return">‹ Kembali</button><span title="Hadiah bintang berikutnya">★ ${total()} / ${total()-total()%50+50}</span></div></section>`
 const list=document.querySelector('.levels'),here=list.querySelector('[data-level="'+(e===null?from+90:level)+'"]')
 list.scrollTop=here.offsetTop-list.clientHeight/2
 document.querySelectorAll('.map .face span').forEach(el=>portrait(el,customerAt(top),0))
 if(from)$('older').onclick=()=>menu(null,Math.max(0,from-90))
 $('return').onclick=()=>back()
 document.querySelectorAll('[data-level]').forEach(el=>el.onclick=()=>{level=+el.dataset.level;save();order()})
}
const face=(kind,gold)=>'tile '+kind+(gold?' bonus':''),label=(kind,gold)=>ingredients[kind]+(gold?', petak emas':'')
// `straight` starts without the order card, so a new habit is explained on the board instead.
function begin(straight){
 if(round.phase==='playing'||round.phase==='between')return
 clearTimeout(delay);clearTimeout(feedback)
 path=[];active=null;helped=false;C=columns(initial.board.length);R=initial.board.length/C;$('cup').hidden=false
 main.classList.add('active');$('pause').hidden=guide
 screenEl.innerHTML=`<div id="clock" class="clock"${calm()&&!guide?' hidden':''}></div><div id="combo"></div>
 <section class="play"><div id="target" class="target"></div>
 <div class="board${C===4?' big':''}" id="board" aria-label="Papan bahan">${initial.board.map((k,i)=>`<div data-i="${i}" class="${face(k,i===initial.gold)}" aria-label="${label(k,i===initial.gold)}"></div>`).join('')}<div id="trace" aria-hidden="true"></div><canvas id="sparks" data-live="0" aria-hidden="true"></canvas>${guide?`<div class="ghost" aria-hidden="true"><img src="assets/sarung.png" alt=""></div>
 <div class="coach"><p>Ini resepnya. Sambung bahan <b>dari kiri ke kanan</b>.</p><div><button id="skip">Lewati</button><button id="got" class="primary">Coba</button></div></div>`:''}</div>
 <div class="foot"><div id="tip" class="tip" aria-live="polite"></div>${teaching()?'':`<button id="hint" aria-label="Petunjuk${calm()?'':', 5 detik'}" title="Petunjuk${calm()?'':' (−5 detik)'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M9 17c0-3-3.5-4-3.5-8a6.5 6.5 0 0 1 13 0c0 4-3.5 5-3.5 8zM10 21h4"/></svg>${calm()?'':'<small>−5</small>'}</button>`}</div></section>`
 const grid=$('board')
 emit=createSparks($('sparks'))
 if($('hint'))$('hint').onclick=hint
 grid.onpointerdown=down;grid.onpointermove=move;grid.onpointerup=up
 grid.onpointercancel=cancel;grid.onlostpointercapture=cancel
 grid.oncontextmenu=e=>e.preventDefault()

 round=startRound(initial,performance.now(),calm())
 waitingSince=performance.now();wantPause=false;hints=0;shut=covered(round)
 tickets();chips();expression('wait');draw();message()
 if(endless||straight&&(habit()||!relax)){
  // A short breath to read the new ticket. The clock waits.
  expression('order');sfx('bell');message(habit()?habit()[0]+': '+rule():calm()||endless&&!endless.served?'Pesanan baru datang.':'Pesanan baru: '+initial.seconds+' detik.')
  freeze(habit()?2200:1100,()=>message())
 }
 if(guide){
  $('clock').textContent=timeLeft();$('clock').classList.add('word');message('Latihan dulu, tanpa batas waktu.')
  freeze(Infinity,()=>{document.querySelector('.coach').remove();$('pause').hidden=false;draw();message()})
  $('got').onclick=()=>{hold.left=0}
  $('skip').onclick=()=>order()
 }
 loop()
}
function chips(){
 $('combo').innerHTML=guide?'':(endless?'<span class="combo run">Skor '+endless.score+'</span>':'<span class="place">'+(today?'Hari ini':'Level '+(level+1))+'</span>')+comboChip()
}
function tickets(){
 const now='<div class="slip active"><strong>'+title()+'</strong>'+recipe(round.recipe,shut)+'</div>'
 const two=round.cups===2
 $('target').classList.toggle('two',two)
 $('target').innerHTML=!two?now:round.next?now+'<div class="slip"><strong>'+nameOf(round.next.key)+'</strong>'+recipe(round.next.recipe)+'</div>':
  '<div class="slip finished"><strong>'+nameOf(initial.key)+'</strong>'+recipe()+'</div>'+now
 if(!shut)return
 const peek=document.createElement('button')
 peek.id='peek';peek.setAttribute('aria-label','Intip resep')
 peek.onclick=()=>{if(round.phase==='playing'){round.peek=round.played+3000;cover()}}
 $('target').append(peek)
}
// Redraws the ticket when the recipe closes or opens.
function cover(){
 if(shut===covered(round))return
 shut=!shut;tickets();draw()
 if(active===null)message()
}
function paintBoard(){
 document.querySelectorAll('#board [data-i]').forEach((el,i)=>{
  el.className=face(round.board[i],i===round.gold);hints=0;el.setAttribute('aria-label',label(round.board[i],i===round.gold))
  if(round.fall?.[i]&&!reduced){el.style.setProperty('--fall',round.fall[i]);el.classList.add('fall')}
 })
}
// Stops the clock and input for a moment. The loop counts it down, so a hidden tab waits too.
function freeze(ms,then){
 round.phase='between';hold={left:ms,at:performance.now(),then}
}
function serveNext(){
 round=nextCup(round,solved);solved=[]
 shut=covered(round);sfx('fall');paintBoard();tickets();draw();message('Gelas kedua: '+nameOf(round.key)+'.')
 freeze(800,()=>{document.querySelectorAll('#board .fall').forEach(el=>el.classList.remove('fall'));message()})
}
function twist(){
 const state=twistState(round)
 if(state==='late')round.twist=null
 if(state!=='due'||active!==null)return
 round=applyTwist(round)
 clearTimeout(feedback);sfx('change')
 const line=round.changed==='ice'?'Eh, nggak jadi pakai es!':'Eh, susunya ganti cokelat, ya!'
 say(line)
 round.fall=null;paintBoard();tickets();draw();message('Resep berubah: '+title()+'.')
 $('target').classList.add('swap')
 freeze(1200,()=>{$('target').classList.remove('swap');message()})
}
function message(msg){
 $('tip').textContent=msg||(teaching()?'Usap kopi → susu ↓ es, lalu lepas.':shut?'Usap dari ingatan, atau ketuk resepnya.':initial.trait==='perfeksionis'?'Usap dengan teliti. Sekali salah, gagal.':round.gold!=null?'Usap sesuai resep. Lewat petak emas: ★★★':'Usap sesuai resep, lalu lepas.')
}
function draw(){
 const ids=round.phase==='timeout'?round.route:round.phase==='served'||round.filled?solved:path
 const correct=matches(round.board,round.recipe,ids)
 const grid=$('board')
 grid.classList.toggle('gold',correct)
 grid.classList.toggle('matched',correct&&round.phase!=='timeout')
 const demo=teaching()&&!ids.length&&round.phase==='playing'
 const marked=demo?initial.route:ids
 grid.classList.toggle('preview',demo)
 // Each joint sits in the gutter, leaving the ingredient itself uncovered.
 $('trace').innerHTML=marked.slice(1).map((to,i)=>{
  const from=marked[i]
  const x=50*(from%C+to%C+1)/C
  const y=50*(Math.floor(from/C)+Math.floor(to/C)+1)/R
  const angle=({1:0,[C]:90,'-1':180,[-C]:270})[to-from]
  return '<span class="joint" style="left:'+x+'%;top:'+y+'%;--angle:'+angle+'deg"></span>'
 }).join('')
 Array.from(grid.querySelectorAll('[data-i]')).forEach((el,i)=>{
  const step=marked.indexOf(i)
  el.style.setProperty('--step',step)
  el.classList.toggle('chosen',!demo&&step>=0)
  el.classList.toggle('demo',demo&&step>=0)
  el.classList.toggle('latest',!demo&&i===ids.at(-1))
  if(step<0||demo)el.classList.remove('pick')
  if(step<0)el.replaceChildren()
  else if(el.textContent!==String(step+1))el.innerHTML='<b>'+(step+1)+'</b>'
 })
 document.querySelectorAll('.slip.active .tile').forEach((el,i)=>{
  el.classList.toggle('filled',i<ids.length&&round.board[ids[i]]===round.recipe[i])
  el.classList.toggle('next',i===ids.length)
 })
 $('counter').classList.toggle('ready',correct&&round.phase==='playing')
 $('counter').classList.toggle('watching',ids.length>0&&round.phase==='playing')
 const layers=round.phase==='served'||round.filled?round.recipe:path.map(i=>round.board[i])
 paintGlass?.(layers,round.recipe.length)
 $('cup').setAttribute('aria-label',layers.map(k=>ingredients[k]).join(', ')||'Gelas kosong')
}
function update(){
 if(round.phase!=='playing')return false
 tick(round,performance.now())
 if(round.phase==='timeout'){end();return false}
 if(round.twist){twist();if(round.phase!=='playing')return false}
 cover()
 const urgent=!calm()&&round.ms<=8000
 const time=timeLeft()
 if($('clock').textContent!==time){
  $('clock').textContent=time
  if(!calm()&&round.ms<=5000)sfx('tick')
 }
 $('clock').classList.toggle('urgent',urgent)
 if(pose!==(urgent?'impatient':'wait'))expression(urgent?'impatient':'wait')
 const seconds=(performance.now()-waitingSince)/1000
 const pleased=!urgent&&!path.length&&seconds>=5&&seconds<7
 $('counter').classList.toggle('pleased',pleased)
 $('hint')?.classList.toggle('offer',seconds>18&&!path.length)
 const line=urgent?'Sebentar lagi?':$('counter').classList.contains('ready')?'Wah, sudah pas!':
  path.length?'Hmm…':seconds<5?request():seconds<11?'Wanginya enak!':'Sudah hampir siap?'
 say(line)
 return true
}
function loop(){
 if(round.phase==='between'){
  const now=performance.now()
  hold.left-=Math.min(100,now-hold.at);hold.at=now
  if(hold.left<=0){
   round.phase='playing';round.last=now;hold.then()
   if(wantPause&&round.phase==='playing'){wantPause=false;pause();return}
  }
 }
 if(round.phase==='between'||update()||round.phase==='between')timer=requestAnimationFrame(loop)
}
// Lights the route one ingredient further each time. Free without a clock, five seconds with one.
function hint(){
 if(round.phase!=='playing'||active!==null||!calm()&&round.ms<=6000)return
 // Shows the plain way, so the gold one stays for the player to find.
 const all=routes(round.board,round.recipe),way=all.find(r=>!r.includes(round.gold))||all[0]
 if(hints>=way.length)return
 if(!calm())round.ms-=5000
 hints++;helped=true;waitingSince=performance.now()-6000;showHints(way)
 message(hints===1&&!endless&&!today?'Ikuti yang menyala. Dengan petunjuk, paling banyak ★★.':hints<way.length?'Ikuti yang menyala. Ketuk lagi untuk bahan berikutnya.':'Semua bahan menyala. Usap berurutan.')
}
function showHints(way=[]){
 document.querySelectorAll('#board [data-i]').forEach((el,i)=>{const step=way.indexOf(i);el.classList.toggle('hint',step>=0&&step<hints);if(step>=0)el.style.setProperty('--hint','"'+(step+1)+'"')})
}
function pick(i){
 $('board').querySelector('[data-i="'+i+'"]').classList.add('pick')
 scatter(i,round.board[i])
}
function scatter(i,kind,step){
 if(!reduced)emit((i%C+.5)/C,(Math.floor(i/C)+.5)/R,kind,step)
}
function enter(i){
 if(round.board[i]==='hole')return
 const next=extend(path,i,round.recipe.length,round.board.length)
 if(next===path)return
 const added=next.length>path.length
 path=next
 draw()
 const full=path.length===round.recipe.length,correct=matches(round.board,round.recipe,path)
 if(added)pick(i)
 sfx(added?round.board[i]:'undo')
 if(correct){sfx('ready');glove('match',!round.next&&!round.mistakes&&!initial.paid&&combo?'COMBO ×'+(combo+1)+'!':'PAS!');path.forEach((id,step)=>scatter(id,'star',step))}
 if(full)message(correct?round.gold==null?'Lepas untuk menyajikan.':path.includes(round.gold)?'Lewat petak emas! Lepas untuk menyajikan.':'Sudah pas. Lepas, atau cari jalur petak emas.':'Urutan belum pas, geser mundur.')
 else message('Geser ke bahan berikutnya.')
}
function point(e){return {x:e.clientX,y:e.clientY}}
function inside(p,r){return p.x>=r.left&&p.y>=r.top&&p.x<r.right&&p.y<r.bottom}
function sample(e){
 const r=bounds,p=point(e)
 const dx=p.x-lastPoint.x,dy=p.y-lastPoint.y
 const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/Math.min(r.width/12,r.height/16)))
 for(let j=1;j<=n;j++){
  const s={x:lastPoint.x+dx*j/n,y:lastPoint.y+dy*j/n}
  if(!inside(s,r))continue
  const x=C*(s.x-r.left)/r.width,y=R*(s.y-r.top)/r.height
  // A narrow gutter prevents diagonal corner crossings from selecting a side tile.
  if(Math.abs(x%1-.5)>.48||Math.abs(y%1-.5)>.48)continue
  enter(Math.floor(y)*C+Math.floor(x))
 }
 lastPoint=p
 return inside(p,r)
}
function down(e){
 if(active!==null||e.button!==0||!update())return
 e.preventDefault();clearTimeout(feedback)
 // Measured once per gesture. A resize cancels the gesture.
 active=e.pointerId;lastPoint=point(e);bounds=$('board').getBoundingClientRect()
 e.currentTarget.setPointerCapture(active)
 sample(e)
}
function move(e){
 if(e.pointerId===active&&update())sample(e)
}
function clearGesture(){
 const id=active;active=null;path=[]
 const grid=$('board')
 if(id!==null&&grid?.hasPointerCapture(id))grid.releasePointerCapture(id)
}
function cancel(e){
 if(e.pointerId!==active||round.phase!=='playing')return
 clearGesture();draw();message()
}
function up(e){
 if(e.pointerId!==active||!update())return
 const inGrid=sample(e),before=round.mistakes
 solved=path
 round=submit(round,path,inGrid,performance.now())
 clearGesture()
 if(round.phase==='between'){
  draw();sfx('cup');glove('release');message('Gelas pertama beres!')
  say('Satu lagi, ya!')
  freeze(650,serveNext);return
 }
 if(round.phase!=='playing'){end();return}
 draw()
 if(round.mistakes>before){
  const broken=combo>1&&!initial.paid
  if(!initial.paid){combo=0;save();chips()}
  $('board').classList.remove('oops');void $('board').offsetWidth;$('board').classList.add('oops')
  sfx('wrong');message((round.relax?'Urutan belum cocok.':'Urutan salah. −2 detik.')+(broken?' Combo putus.':round.relax?' Coba lagi.':''))
  feedback=setTimeout(()=>{if(round.phase==='playing'&&active===null)message()},1200)
 }else message()
}
function end(){
 cancelAnimationFrame(timer);clearTimeout(feedback)
 clearGesture();$('pause').hidden=true
 const win=round.phase==='served'
 if(shut){shut=false;tickets()}
 if(win&&!guide){
  if(!round.changed&&recipes[round.key])usual=round.key
  round=reward(round,combo,initial.paid);combo=round.combo;round.replay=!!initial.paid;initial.paid=true
  if(endless){endless.score+=round.score;endless.served++;endless.coins+=round.tip;endless.top=Math.max(endless.top,combo)}
  balance+=round.tip;$('coins').textContent=balance
  if(!round.replay){
   met[guestId]++
   if(milestones.includes(met[guestId])){round.story=stories[guestId][milestones.indexOf(met[guestId])];if(endless)endless.news=true}
  }
  if(today){
   if(!round.replay){
    daily={date:initial.daily,streak:daily.date===dayBefore(initial.daily)?daily.streak+1:1,score:0}
    balance+=5;$('coins').textContent=balance
   }
   daily.score=Math.max(daily.score,round.score)
  }else if(!endless){
   const before=total()
   round.stars=!round.mistakes&&!helped&&(initial.gold==null||round.golden)?3:round.mistakes<2?2:1;stars[level]=Math.max(stars[level]||0,round.stars)
   if(!round.replay&&level%10===9){round.gift=15;balance+=15;$('coins').textContent=balance;navigator.storage?.persist?.()}
   top=Math.max(top,level+1);done.add(level);best[level]=Math.max(best[level]||0,round.score)
   const reached=total()-total()%50;if(reached>before)round.prize='★ '+reached+': <b>'+gift(reached)[1]+'</b> terbuka di Hias kedai'
  }
  save()
 }else if(!initial.paid){combo=0;save()}
 $('clock').textContent=timeLeft()
 draw();chips()
 if(win&&!guide){
  const spot=solved.at(-1),points=document.createElement('b')
  points.className='points';points.textContent='+'+round.score
  if(round.bonus)points.insertAdjacentHTML('beforeend','<small>COMBO ×'+round.combo+'</small>')
  points.style.cssText='left:'+Math.min(76,Math.max(24,100*(spot%C+.5)/C))+'%;top:'+100*(Math.floor(spot/C)+.5)/R+'%'
  $('board').append(points)
 }
 if(win)glove('release')
 expression(win?'happy':'timeout');sfx(win?'win':'lose');if(round.bonus)sfx('combo')
 message(win?'Asyik! Makasih!':round.failed?'Urutan salah. Ini salah satu jalur benar.':'Waktu habis. Ini salah satu jalur benar.')
 if(round.failed)say('Yah, bukan begini…')
 delay=setTimeout(guide?tutorialEnd:endless?win||round.failed?nextCustomer:endlessResult:result,win?1280:2600)
}
function endlessResult(){
 glove('');cancelAnimationFrame(timer);round={phase:'order'}
 $('cup').hidden=true;$('pause').hidden=true
 const fresh=endless.score>record.score
 record={score:Math.max(record.score,endless.score),served:Math.max(record.served,endless.served)};save()
 screenEl.innerHTML=`<section class="card"><div class="inner">
 <div class="label">KEJAR WAKTU</div>
 <h1>${fresh?'Rekor baru!':'Kedai tutup dulu'}</h1>
 <div class="stats"><span>Skor<b>${endless.score}</b></span><span>Pesanan<b>${endless.served}</b></span><span>Combo terbaik<b>×${endless.top}</b></span><span>Tip<b>${endless.coins} koin</b></span></div>
 <div class="lesson">Rekor ${record.score}${endless.news?' &nbsp; • &nbsp; Ada cerita baru!':''}</div>
 <div class="results"><button id="next">Selesai</button><button id="retry" class="primary">Main lagi</button></div>
 </div></section>`
 main.classList.remove('active')
 $('retry').onclick=startEndless
 $('next').onclick=home
}
function result(){
 glove('')
 $('cup').hidden=true
 const win=round.phase==='served'
 screenEl.innerHTML=`<section class="card"><div class="inner">
 <div class="${win?'served':''}">${win?drink(round.key,round.recipe,title()):''}<div><div class="label">${today?'HARI INI':'LEVEL '+(level+1)} &nbsp; • &nbsp; ${round.cups===2?'Dua gelas':title()}</div>
 <h1>${win?'Asyik! Makasih!':round.failed?'Belum pas!':'Waktunya habis!'}</h1>
 ${round.stars?`<div class="stars" aria-label="${round.stars} dari 3 bintang">${'<i>★</i>'.repeat(round.stars)}${'<i class="off">★</i>'.repeat(3-round.stars)}</div>`:''}</div></div>
 <div class="stats${relax?' three':''}">${relax?'':`<span>Sisa waktu<b>${(round.ms/1000).toFixed(1).replace('.',',')} dtk</b></span>`}<span>Salah<b>${round.mistakes}×</b></span><span>Skor<b>${round.score}</b></span><span>Tip<b>${round.tip} koin</b></span></div>
 ${round.gift?'<div class="lesson"><span class="combo run">Hadiah bab +15 koin</span><br>Baru di toko: <b>'+opening(level+1)[1]+'</b></div>':round.prize&&round.story?'<div class="lesson">'+round.prize+'</div>':round.bonus?`<div class="lesson"><span class="combo">Combo ×${round.combo}</span> Bonus +${round.bonus} poin${round.combo>2?', +1 koin':''}</div>`:round.replay?'<div class="lesson">Main ulang hanya menghitung rekor dan bintang.</div>':''}
 ${round.story?`<blockquote class="story">${round.story}<cite>${guests[guestId]}</cite></blockquote>`:`<div class="lesson">${round.prize?round.prize:today?daily.date===initial.daily?daily.streak+' hari berturut-turut'+(round.replay?'':' &nbsp; • &nbsp; Hadiah +5 koin'):'Masih bisa dicoba lagi.':unsaved?'Progres tidak bisa disimpan di browser ini.':round.stars===2&&helped?'Tanpa petunjuk bisa dapat ★★★.':round.stars===2&&!round.golden&&initial.gold!=null?'Lewat petak emas bisa dapat ★★★.':'Rekor '+(best[level]||0)}</div>`}
 <div class="results"><button id="retry">Coba lagi</button><button id="next" class="primary">${win?today?'Selesai':'Lanjut':'Pesanan'}</button></div>
 </div></section>`
 main.classList.remove('active');document.querySelectorAll('.poured').forEach(pour)
 $('retry').onclick=()=>begin()
 $('next').onclick=()=>{
  if(round.phase==='order')return
  if(win&&today){home();return}
  if(win){level++;save()}
  if(win&&level%80===0){finale();return}
  order(win)
  // Only a new chapter or a new habit needs the card. Otherwise the next customer orders at the bar.
  if(win&&!(level>=10&&level<15)&&level!==goldFrom&&!chapter(level).start)begin(true)
 }
}
// Rotate the front row after the first celebration.
function finale(){
 const group=level===80?[3,4,0,2,1]:[3,4,5,6,7]
 here=null;main.classList.add('party');$('cup').hidden=true;glove('');sfx('win')
 screenEl.innerHTML=`<div class="crowd" aria-hidden="true">${garland('lampu')}${group.map(id=>'<div style="--n:'+id+'"><span></span></div>').join('')}</div>
 <section class="card"><div class="inner"><div class="label">PESTA LEVEL ${level}</div><h1>Kedaimu selalu ramai</h1>
 <p class="lesson">Terima kasih sudah menyeduh dengan sabar. Semua orang punya tempat di sini, dan itu berkat kamu. Besok kedai buka lagi dengan menu baru.</p>
 <div class="stats three"><span>Gelas disajikan<b>${met.reduce((a,n)=>a+n,0)}</b></span><span>Bintang<b>${total()}</b></span><span>Cerita<b>${met.reduce((a,n)=>a+milestones.filter(m=>n>=m).length,0)}/${milestones.length*regulars()}</b></span></div>
 <div class="results"><button id="retry">Peta</button><button id="next" class="primary">Lanjut</button></div></div></section>`
 document.querySelectorAll('.crowd span').forEach((el,k)=>portrait(el,group[k],1))
 $('next').onclick=()=>order();$('retry').onclick=()=>{order();menu()}
}
function pause(){
 if(round.phase==='between'){wantPause=!guide;return}
 if(!update())return
 clearTimeout(feedback);cancelAnimationFrame(timer)
 clearGesture();draw();message()
 pausedAt=performance.now();round.phase='paused';scene?.scene.pause();main.classList.add('paused');$('home').textContent=guide?'Lewati latihan':(endless?'Selesai':'Kembali ke pesanan')+(combo>1&&!initial.paid&&!calm()?' (combo putus)':'');modal.showModal();raiseGlove();tune()
}
function resume(){
 if(round.phase!=='paused')return
 modal.close();main.classList.remove('paused');scene?.scene.resume()
 round.last=performance.now();waitingSince+=round.last-pausedAt;round.phase='playing';loop();tune()
}
$('pause').onclick=pause
$('resume').onclick=resume
modal.oncancel=e=>{e.preventDefault();resume()}
// Both ways out of a paused round.
function abandon(){
 // Otherwise a known board could be restarted with a full clock to protect the combo.
 if(!initial.paid&&!calm()){combo=0;save()}
 modal.close();main.classList.remove('paused');scene?.scene.resume()
 if(endless)endlessResult()
}
$('home').onclick=()=>{const level=!endless;abandon();if(level)order(false)}
$('quit').onclick=()=>{abandon();home()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();if(context)tune()})
window.addEventListener('blur',pause)
window.addEventListener('resize',()=>{if(active!==null)cancel({pointerId:active})})
sound();dress();home();motion()
if(location.protocol.startsWith('http'))navigator.serviceWorker?.register('sw.js')



