// Native pixel bounds keep hair, sleeves and fingertips inside each pose.
const rows=[
 [1254,1254,392,415,0,[28,431,838]],
 [1254,1254,392,419,415,[28,431,838]],
 [1254,1254,392,417,835,[28,431,838]],
 [1536,1024,466,497,0,[54,535,1016]],
 [1536,1024,466,505,511,[54,535,1016]],
 [1254,1254,400,411,0,[16,424,842]],
 [1254,1254,400,416,414,[16,426,842]],
 [1254,1254,400,418,836,[16,426,842]]
]
// Eye centers and radii in the local coordinates of each customer frame.
// Blend only the eyelids from the closed-eye pose, inside the spectacle rims.
const eyes=[
 [[142,173,35,29],[246,168,35,30]],
 [[149,197,39,31],[256,190,39,31]],
 [[143,166,43,34],[259,160,42,34]],
 [[179,191,44,33],[294,189,43,33]],
 [[177,226,40,32],[295,225,40,32]],
 [[154,171,45,34],[252,169,45,34]],
 [[154,170,35,27],[250,168,35,27]],
 [[151,174,48,32],[255,174,50,32]]
]
const smiles=[[204,232,46,34],[206,250,47,33],[208,221,46,34],[236,272,61,40],[236,292,50,36],[206,223,45,30],[203,236,43,30],[206,231,42,29]]
const blush=[[34,70,52],[32,72,56],[32,73,51],[34,69,50],[34,68,54],[34,69,51],[35,67,49],[34,70,52]]
const worriedOffset=[[0,5],[0,7],[0,3],[1,0],[0,0],[0,4],[0,-1],[0,1]]
const sheets=['pelanggan','tetangga','tamu'].map(name=>Object.assign(new Image(),{src:'assets/'+name+'.webp'}))

const sheetFor=id=>sheets[id<3?0:id<5?1:2]
// Poses: 0 waiting, 1 happy, 2 worried. Small still portrait for the story list.
export function pose(guest,id,column){
 const [w,h,width,height,y,columns]=rows[id]
 guest.style.backgroundImage='url('+sheetFor(id).src+')'
 guest.style.aspectRatio=width+'/'+height
 guest.style.backgroundSize=(100*w/width)+'% '+(100*h/height)+'%'
 guest.style.backgroundPosition=(100*columns[column]/(w-width))+'% '+(100*y/(h-height))+'%'
}
// The customer is one picture that bends as a whole, so no cut ever shows. The bar holds the hands still,
// and everything above the shoulders leans, nods and breathes more the higher it is.
const PAD=.08,stage=document.createElement('canvas'),work=document.createElement('canvas'),ctx=stage.getContext('2d'),mix=work.getContext('2d')
let who=-1,mood='',column=0,layers,clock=0,last=0,still=false,painted=false
let lean=0,nod=0,tap=0,hop=0,blinkAt=1,blink=0,grin=0,rosy=0
const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function cut(id,col){
 const [, ,w,h,y,columns]=rows[id],c=canvas(w,h)
 c.getContext('2d').drawImage(sheetFor(id),columns[col],y,w,h,0,0,w,h);return c
}
// Soft ellipses of the laughing pose: closed eyes, or the smile.
function patch(happy,spots,[dx,dy]){
 const c=canvas(happy.width,happy.height),p=c.getContext('2d')
 for(const [x,y,rx,ry] of spots){
  p.setTransform(rx,0,0,ry,x+dx,y+dy)
  const g=p.createRadialGradient(0,0,0,0,0,1);g.addColorStop(.8,'#000');g.addColorStop(1,'#0000')
  p.fillStyle=g;p.fillRect(-1,-1,2,2)
 }
 p.setTransform(1,0,0,1,0,0);p.globalCompositeOperation='source-in';p.drawImage(happy,0,0);return c
}
function load(){
 const sheet=sheetFor(who)
 layers=null;painted=false
 if(!sheet.complete||!sheet.naturalWidth)return
 const base=cut(who,column),happy=cut(who,1),shift=column===2?worriedOffset[who]:[0,0]
 layers={base,eyes:column!==1&&patch(happy,eyes[who],shift),smile:column===0&&patch(happy,[smiles[who]],[0,0])}
 work.width=base.width;work.height=base.height
}
sheets.forEach(sheet=>sheet.addEventListener('load',()=>{if(who>=0&&!layers)load()}))
function resize(){
 const guest=stage.parentElement;if(!guest?.clientHeight)return false
 const scale=Math.min(2,devicePixelRatio||1),w=Math.round(guest.clientWidth*(1+2*PAD)*scale),h=Math.round(guest.clientHeight*(1+PAD)*scale)
 if(stage.width!==w||stage.height!==h){stage.width=w;stage.height=h;painted=false}
 return true
}
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)}
function paint(){
 const {base,eyes:lids,smile}=layers,W=work.width,H=work.height
 mix.globalAlpha=1;mix.clearRect(0,0,W,H);mix.drawImage(base,0,0)
 if(smile&&grin>.01){mix.globalAlpha=grin;mix.drawImage(smile,0,0)}
 if(lids&&blink>.01){mix.globalAlpha=blink;mix.drawImage(lids,0,0)}
 if(rosy>.01){
  const [left,right,top]=blush[who]
  mix.globalAlpha=rosy;mix.globalCompositeOperation='source-atop'
  for(const x of [left,right]){
   mix.setTransform(W*.085,0,0,H*.055,W*x/100,H*top/100)
   const g=mix.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'#ff775f8c');g.addColorStop(1,'#ff775f00');mix.fillStyle=g;mix.fillRect(-1,-1,2,2)
  }
  mix.setTransform(1,0,0,1,0,0);mix.globalCompositeOperation='source-over'
 }
 const k=stage.height/(H*(1+PAD)),x0=W*PAD*k,y0=H*PAD*k
 // Where a row of the picture lands. The bump presses the hands into the bar.
 const up=v=>1-smooth(.42,.84,v),rowY=v=>y0+H*k*(v-nod*up(v)-tap*Math.sin(Math.PI*Math.max(0,(v-.8)/.2)))
 ctx.clearRect(0,0,stage.width,stage.height)
 const step=3
 for(let y=0;y<H;y+=step){
  const v=y/H,top=rowY(v),bottom=rowY(Math.min(1,(y+step)/H)),shift=lean*W*k*up(v)*(1.25-.5*v),sh=Math.min(step+1,H-y)
  ctx.drawImage(work,0,y,W,sh,x0+shift,top,W*k,(bottom-top)*sh/Math.min(step,H-y))
 }
}
function animate(now){
 requestAnimationFrame(animate)
 const main=document.querySelector('main'),counter=document.getElementById('counter'),dt=Math.min(.05,(now-last)/1000);last=now
 if(who<0||!layers||document.hidden||main.classList.contains('home')||!resize())return
 if(still){if(!painted){lean=nod=tap=blink=grin=0;rosy=column===1?1:0;paint();painted=true}return}
 if(main.classList.contains('paused')&&painted)return
 clock+=dt
 const toward=(a,b,speed)=>a+(b-a)*Math.min(1,dt*speed),busy=mood==='impatient'||mood==='timeout',glad=mood==='happy'
 const ready=counter.classList.contains('ready'),watching=counter.classList.contains('watching')
 hop=Math.max(0,hop-dt)
 lean=toward(lean,(busy?.007*Math.sin(clock*4.2):.011*Math.sin(clock*1.15))+(watching?.008:0),7)
 nod=toward(nod,.0035*Math.sin(clock*1.9)+(hop?.022*Math.abs(Math.sin(hop*6.3))*Math.min(1,hop):0)+(ready?.008:0),14)
 tap=toward(tap,busy?.011*Math.max(0,Math.sin(clock*9)):0,16)
 grin=toward(grin,ready||counter.classList.contains('pleased')?1:0,16)
 rosy=toward(rosy,ready||glad?1:mood==='wait'?.3+.25*Math.sin(clock):0,5)
 // A blink fades the closed eyes in and out within a few frames.
 if((blinkAt-=dt)<-.2){blinkAt=Math.random()<.15?.14:1.8+Math.random()*(busy?1.2:2.8);stage.dataset.blinks=+(stage.dataset.blinks||0)+1}
 blink=blinkAt>0?0:Math.min(1,-blinkAt/.05,(blinkAt+.2)/.07)
 paint();painted=true
}
requestAnimationFrame(animate)
export function showGuest(id,state,name){
 const next=state==='happy'?1:state==='timeout'||state==='impatient'?2:0,guest=document.getElementById('guest'),counter=document.getElementById('counter')
 still=!!guest.closest('.reduced')
 if(stage.parentElement!==guest){stage.setAttribute('aria-hidden','true');guest.append(stage)}
 guest.style.aspectRatio=rows[id][2]+'/'+rows[id][3]
 guest.setAttribute('aria-label',name)
 if(state==='happy'&&mood!=='happy')hop=1.5
 if(id!==who||next!==column||!layers){who=id;column=next;load()}
 mood=state;painted=false
 counter.dataset.state=state
}
// A still copy of the customer at the bar, used while they walk away.
export function snapshot(){
 const c=canvas(stage.width,stage.height);if(c.width&&c.height)c.getContext('2d').drawImage(stage,0,0);return c
}
const colors={
 coffee:['#41170c','#a85526','#622612'], milk:['#ecbc84','#fff7dc','#f5d2a8'],
 chocolate:['#35110b','#69301d','#401815'],palm:['#9c4108','#ffa730','#b9580e'],
 berry:['#b72e45','#ff8583','#e94056'],ice:['#72badd','#e9faff','#86cafa']
}
// The coaster under the glass, in the colour and pattern from the shop.
let cloth=328,stitch=0
export function setCoaster(hue=328,pattern=0){cloth=hue;stitch=pattern}
// Phaser canvas texture for the stack, rendered bottom to top.
export function createGlass(scene){
 const tex=scene.textures.createCanvas('stack',240,320)
 scene.add.image(120,160,'stack')
 const c=tex.context
 function oval(x,y,a,b,color){
  c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=color;c.fill()
 }
 function gradient(stops){
  const fill=c.createLinearGradient(40,0,200,0)
  stops.forEach((v,i)=>fill.addColorStop(i/(stops.length-1),v))
  return fill
 }
 function shape(){
  c.beginPath();c.moveTo(23,40);c.lineTo(43,260)
  c.bezierCurveTo(47,295,193,295,197,260);c.lineTo(217,40);c.closePath()
 }
 return (keys,total)=>{
  c.clearRect(0,0,240,320)
  oval(120,277,117,35,'#6e344888')
  oval(120,270,115,33,`hsl(${cloth} 32% 54%)`)
  oval(120,262,115,32,`hsl(${cloth} 78% 82%)`)
  oval(120,261,98,26,`hsl(${cloth} 31% 54%)`)
  c.save();c.strokeStyle=`hsl(${cloth} 80% 93%)`;c.lineWidth=[2.5,2,5,7][stitch];c.lineCap=stitch===2?'round':'butt'
  c.setLineDash([[9,7],[],[.1,13],[7,7]][stitch]);c.beginPath();c.ellipse(120,262,107,29,0,0,7);c.stroke()
  if(stitch===1){c.beginPath();c.ellipse(120,262,101,26,0,0,7);c.stroke()}
  c.restore()
  shape();c.fillStyle='#fef8e9ae';c.fill()
  c.save();shape();c.clip()
  keys.forEach((key,i)=>{
   const y=258-(i+1)*205/total,fill=gradient(colors[key])
   c.fillStyle=fill;c.fillRect(12,y,216,205/total+1)
   oval(120,y,97,14,colors[key][1])
   if(key==='ice'){
    for(const [x,dy,angle] of [[65,12,-.2],[165,9,.2],[114,18,-.05]]){
     c.save();c.translate(x,y+dy);c.rotate(angle)
     c.fillStyle='#c4eaff';c.strokeStyle='#ffffffdb';c.lineWidth=4
     c.beginPath();c.roundRect(-23,-22,47,44,10);c.fill();c.stroke()
     oval(-8,-12,8,4,'white');c.restore()
    }
   }
  })
  c.fillStyle=gradient(['#6b211837','#fff9','#fff1','#fff0','#fff1','#42121136','#fff8'])
  c.fillRect(10,22,225,280);c.restore()
  shape();c.lineWidth=7;c.strokeStyle='#fff2dc';c.stroke()
  oval(120,39,97,18,'#fffbea22');c.stroke()
  c.beginPath();c.lineCap='round';c.moveTo(45,70);c.lineTo(51,147);c.strokeStyle='#ffffffbb';c.lineWidth=9;c.stroke()
  tex.refresh()
 }
}

