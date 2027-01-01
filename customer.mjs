// Native pixel bounds keep hair, sleeves and fingertips inside each pose.
const rows=[
 [1254,1254,392,415,0,[28,431,838]],
 [1254,1254,392,419,415,[28,431,838]],
 [1254,1254,392,417,835,[28,431,838]],
 [1536,1024,466,497,0,[54,535,1016]],
 [1536,1024,466,505,511,[54,535,1016]]
]
// Eye centers and radii in the local coordinates of each customer frame.
// Blend only the eyelids from the closed-eye pose, inside the spectacle rims.
const eyes=[
 [[142,173,35,29],[246,168,35,30]],
 [[149,197,39,31],[256,190,39,31]],
 [[143,166,43,34],[259,160,42,34]],
 [[179,191,44,33],[294,189,43,33]],
 [[177,226,40,32],[295,225,40,32]]
]
const smiles=[[204,232,46,34],[206,250,47,33],[208,221,46,34],[236,272,61,40],[236,292,50,36]]
const blush=[[34,70,52],[32,72,56],[32,73,51],[34,69,50],[34,68,54]]
const necks=[67,67,65,64,66]
const worriedOffset=[[0,5],[0,7],[0,3],[1,0],[0,0]]
let blinkTimer,blinkAnim
function attachLids(guest,id,column){
 clearTimeout(blinkTimer)
 blinkAnim?.cancel()
 guest.replaceChildren()
 // Head, body and hands are the same picture behind different masks, so each can move a little.
 const part=name=>{const el=document.createElement('span');el.className='part '+name;guest.append(el);return el}
 guest.style.setProperty('--neck',necks[id]+'%')
 part('body');const head=part('head');part('palm-left');part('palm-right')
 const [left,right,topCheek]=blush[id]
 guest.style.setProperty('--left',left+'%')
 guest.style.setProperty('--right',right+'%')
 guest.style.setProperty('--cheek',topCheek+'%')
 if(column===1||guest.closest('.reduced'))return
 const [, ,width,height,,columns]=rows[id]
 const [dx,dy]=column===2?worriedOffset[id]:[0,0]
 const lids=document.createElement('span')
 lids.className='lids'
 const mask=eyes[id].map(([x,y,rx,ry])=>
  'radial-gradient(ellipse '+100*rx/width+'% '+100*ry/height+'% at '+100*(x+dx)/width+'% '+100*(y+dy)/height+'%, black 84%, transparent 100%)'
 ).join(',')
 lids.style.maskImage=mask
 lids.style.backgroundPositionX=100*columns[1]/(rows[id][0]-width)+'%'
 head.append(lids)
 if(column===0){
  const [x,y,rx,ry]=smiles[id]
  const smile=lids.cloneNode()
  smile.className='smile'
  smile.style.maskImage='radial-gradient(ellipse '+100*rx/width+'% '+100*ry/height+'% at '+100*x/width+'% '+100*y/height+'%, black 82%, transparent 100%)'
  head.append(smile)
 }
 const top=100*(eyes[id][1][1]+dy-36)/height
 const bottom=100*(eyes[id][0][1]+dy+36)/height
 const closed='inset(0 0 0 0)'
 const open='inset('+top+'% 0 '+(100-top)+'% 0)'
 const half='inset('+top+'% 0 '+(100-(top+bottom)*.5)+'% 0)'
 function blink(double=false){
  if(!lids.isConnected)return
  if(!document.hidden&&!guest.closest('.paused')){
   blinkAnim=lids.animate([
    {clipPath:open,opacity:0,offset:0},
    {clipPath:half,opacity:.96,offset:.17},
    {clipPath:closed,opacity:1,offset:.32},
    {clipPath:closed,opacity:1,offset:.57},
    {clipPath:half,opacity:.93,offset:.81},
    {clipPath:open,opacity:0,offset:1}
   ],{duration:double?158:198})
  }
  const repeat=!double&&Math.random()<(column===2 ? .4 : .12)
  blinkTimer=setTimeout(()=>blink(repeat),repeat?325:1700+Math.random()*(column===2?1000:2700))
 }
 blinkTimer=setTimeout(blink,950+Math.random()*1150)
}

// Poses: 0 waiting, 1 happy, 2 worried.
export function pose(guest,id,column){
 const [w,h,width,height,y,columns]=rows[id]
 guest.style.backgroundImage='url(assets/'+(id<3?'pelanggan':'tetangga')+'.webp)'
 guest.style.aspectRatio=width+'/'+height
 guest.style.backgroundSize=(100*w/width)+'% '+(100*h/height)+'%'
 guest.style.backgroundPosition=(100*columns[column]/(w-width))+'% '+(100*y/(h-height))+'%'
}
export function showGuest(id,state,name){
 const column=state==='happy'?1:state==='timeout'||state==='impatient'?2:0
 const guest=document.getElementById('guest')
 pose(guest,id,column)
 guest.setAttribute('aria-label',name)
 attachLids(guest,id,column)
 document.getElementById('counter').dataset.state=state
}
const colors={
 coffee:['#41170c','#a85526','#622612'], milk:['#ecbc84','#fff7dc','#f5d2a8'],
 chocolate:['#35110b','#69301d','#401815'],palm:['#9c4108','#ffa730','#b9580e'],
 berry:['#b72e45','#ff8583','#e94056'],ice:['#72badd','#e9faff','#86cafa']
}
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
  oval(120,270,115,33,'#ae6491')
  oval(120,262,115,32,'#f7aed1')
  oval(120,261,98,26,'#ad6485')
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

