// The browser draws the glove as a native cursor, so it never lags behind the mouse. This layer adds the effects.
// Chrome drops large native cursors that cross the window edge, so there the layer draws the glove itself.
const layer=document.createElement('div')
layer.id='glove';layer.popover='manual';layer.setAttribute('aria-hidden','true')
layer.innerHTML=`<svg id="trail"><polyline/><polyline/></svg><div class="hand"><i class="aim"></i>
<svg class="rays" viewBox="-50 -50 100 100">${Array.from({length:11},(_,i)=>`<path d="M0-${i%2?29:25}V-${i%2?37:42}" transform="rotate(${i*30-180})"/>`).join('')}</svg>
<img src="assets/sarung.png" alt="" draggable="false"><b></b></div>`
document.body.append(layer)
const hand=layer.querySelector('.hand'),lines=layer.querySelectorAll('polyline')
const calm=()=>document.querySelector('main').classList.contains('reduced')
let points=[],running=false,dragging=false
export function glove(effect,label=''){
 hand.querySelector('b').textContent=label
 delete hand.dataset.fx
 if(!effect)hand.classList.remove('over')
 if(calm())return
 if(!effect)return
 void hand.offsetWidth // restarts the animation
 hand.dataset.fx=effect
}
// Opening a dialog puts it above the glove, so the glove is raised again.
export function raiseGlove(){
 if(layer.matches(':popover-open')){layer.hidePopover();layer.showPopover()}
}
function hide(){
 if(layer.matches(':popover-open'))layer.hidePopover()
 document.documentElement.classList.remove('edge');points=[];dragging=false
}
function follow(e){
 if(e.pointerType!=='mouse'){hide();return}
 if(!layer.matches(':popover-open')){layer.showPopover()}
 hand.style.translate=e.clientX+'px '+e.clientY+'px'
 document.documentElement.classList.toggle('edge',e.clientX<17||e.clientY<8||e.clientX>innerWidth-66||e.clientY>innerHeight-77)
 hand.classList.toggle('flip',e.clientX>innerWidth-190)
 const held=(e.buttons&1)===1
 if(!held)dragging=false
 hand.classList.toggle('down',held)
 hand.classList.toggle('over',!held&&!!e.target.closest?.('.board,button'))
 if(dragging&&!calm()){
  points.push([e.clientX,e.clientY,performance.now()])
  if(!running){running=true;requestAnimationFrame(ribbon)}
 }
}
function ribbon(){
 const now=performance.now()
 points=points.filter(p=>now-p[2]<240)
 const line=points.map(p=>p[0]+','+p[1]).join(' ')
 lines.forEach(el=>el.setAttribute('points',line))
 running=points.length>0
 if(running)requestAnimationFrame(ribbon)
}
document.addEventListener('pointermove',follow)
document.addEventListener('pointerdown',e=>{
 dragging=!!e.target.closest?.('.board')
 follow(e)
 if(e.pointerType==='mouse')glove('tap')
})
document.addEventListener('pointerup',e=>{
 const connected=dragging&&hand.dataset.fx!=='match'
 follow(e)
 if(e.pointerType==='mouse'&&connected)glove('release')
})
document.documentElement.addEventListener('mouseleave',hide)
