// Stacks the parts from tools/minuman.py into one picture per recipe. The layers in the glass follow the recipe.
const N=400,cells=['alas','isi','kaca','es','krim','tabur','cokelat','stroberi','aren','biji','sedotan','uap']
const sheet=Object.assign(new Image(),{src:'assets/minuman.webp'})
const colors={coffee:'#9a5426',milk:'#fff2dc',chocolate:'#5d2d1e',palm:'#eba23a',berry:'#e35f7c'}
const coasters=['#c9a5ef','#f79bb4','#ffad85','#ffd673','#93d8ab','#8fc9ef'],straws=['#63cf97','#ff6f61','#ffc637','#6fb9ea','#f58ab0']
const layer=Object.assign(document.createElement('canvas'),{width:N,height:N}),c=layer.getContext('2d')
// Same camera as the render: 1.72 units across, centre .66 high, 16 degrees up.
const K=N/1.72,sin=Math.sin(Math.PI*16/180),cos=Math.cos(Math.PI*16/180),inner=z=>.245+.125*z,line=(z,depth=0)=>N/2-K*(depth*sin+(z-.66)*cos)
const cell=(g,name)=>{const i=cells.indexOf(name);g.drawImage(sheet,i%4*N,Math.floor(i/4)*N,N,N,0,0,N,N)}
// Whatever is on the layer takes the shading and the outline of a part.
function shade(g,name){
 c.globalCompositeOperation='multiply';cell(c,name);c.globalCompositeOperation='destination-in';cell(c,name)
 c.globalCompositeOperation='source-over';g.drawImage(layer,0,0)
}
function tinted(g,name,color){c.clearRect(0,0,N,N);c.fillStyle=color;c.fillRect(0,0,N,N);shade(g,name)}
function liquid(g,mix){
 const parts=mix.filter(k=>k!=='ice'),n=parts.length
 c.clearRect(0,0,N,N);c.fillStyle=colors[parts[n-1]];c.fillRect(0,0,N,N)
 for(let i=n-2;i>=0;i--){
  const z=.05+.79*(i+1)/n,r=inner(z)
  c.fillStyle=colors[parts[i]]
  // Thin coats make the border soft, like one layer sinking into the next.
  for(let k=0;k<10;k++){
   c.globalAlpha=k===9?1:.2;c.beginPath();c.moveTo(0,N)
   for(let x=0;x<=N;x+=8){const X=(x-N/2)/K;c.lineTo(x,line(z,Math.abs(X)<r?-Math.sqrt(r*r-X*X):0)-15+k*3+5*Math.sin(x*.08+i*2+k*.16)+2*Math.sin(x*.19+i))}
   c.lineTo(N,N);c.fill()
  }
 }
 c.globalAlpha=1
 const r=inner(.84)*K
 c.beginPath();c.ellipse(N/2,line(.84),r,r*sin,0,0,7);c.fillStyle=colors[parts[n-1]];c.fill();c.fillStyle='#fff4';c.fill()
 shade(g,'isi')
}
export function pour(canvas){
 const g=canvas.getContext('2d'),mix=canvas.dataset.mix.split(','),tint=+canvas.dataset.tint,has=k=>mix.includes(k)
 const draw=()=>{
  const cream=mix.length>4||has('milk')&&(has('berry')||has('chocolate'))
  g.clearRect(0,0,N,N);tinted(g,'alas',coasters[tint%6])
  liquid(g,mix)
  if(has('ice'))tinted(g,'sedotan',straws[tint%5])
  if(has('chocolate'))cell(g,'cokelat')
  if(cream){tinted(g,'krim',has('berry')?'#ffc3d2':'#fffaf0');if(has('chocolate'))cell(g,'tabur')}
  else if(has('ice'))cell(g,'es')
  cell(g,'kaca')
  if(has('berry'))cell(g,'stroberi')
  if(has('palm'))cell(g,'aren')
  if(!has('chocolate')||mix.at(-1)==='coffee')cell(g,'biji')
  if(!has('ice'))cell(g,'uap')
 }
 if(sheet.complete&&sheet.naturalWidth)draw();else sheet.addEventListener('load',draw,{once:true})
}
