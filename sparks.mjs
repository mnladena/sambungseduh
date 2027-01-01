// All particles share one canvas. One DOM element per particle made swiping stutter.
const colors={coffee:'#70402c',milk:'#6b9fe3',ice:'#a5e2f8',berry:'#f0607a',chocolate:'#8d5233',palm:'#e08d35',star:'#ffc93d'}
const star=new Path2D('M0-5 1.3-1.6 4.8-1.4 2.1.8 3 4.3 0 2.3-3 4.3-2.1.8-4.8-1.4-1.3-1.6z')
const dot=new Path2D();dot.arc(0,0,2.6,0,7)
export function createSparks(canvas){
 const c=canvas.getContext('2d')
 let list=[],running=false,w=0,h=0
 new ResizeObserver(([entry])=>{
  const scale=Math.min(2,devicePixelRatio)
  w=canvas.width=Math.round(entry.contentRect.width*scale)
  h=canvas.height=Math.round(entry.contentRect.height*scale)
 }).observe(canvas)
 function frame(){
  const now=performance.now(),unit=w/120
  list=list.filter(s=>now<s.start+s.life)
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h)
  for(const s of list){
   const p=(now-s.start)/s.life
   if(p<0)continue
   const far=3+(s.far-3)*(1-(1-p)**3),fade=Math.max(0,(p-.55)/.45),size=unit*s.size*(1-.7*fade)
   // The canvas reaches a tenth of the board past each edge.
   c.setTransform(size,0,0,size,(s.x+.1)/1.2*w+Math.cos(s.turn)*far*unit,(s.y+.1)/1.2*h+Math.sin(s.turn)*far*unit)
   c.rotate(s.turn)
   c.globalAlpha=1-fade
   c.fillStyle=colors[s.kind];c.fill(s.kind==='star'?star:dot)
   c.scale(.5,.5);c.fillStyle='#fff8';c.fill(s.kind==='star'?star:dot)
  }
  canvas.dataset.live=list.length
  running=list.length>0
  if(running)requestAnimationFrame(frame)
 }
 return (x,y,kind,step=0)=>{
  const shiny=kind==='star',start=performance.now()+(shiny?180+80*step:0)
  for(let n=0;n<10;n++)list.push({x,y,kind,start,life:shiny?950:550,turn:(n+Math.random()*.6)*Math.PI/5,far:9+Math.random()*6,size:(shiny?.48:.46)*(n%2?.62:1)})
  canvas.dataset.live=list.length
  if(!running){running=true;requestAnimationFrame(frame)}
 }
}
