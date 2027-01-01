// Every sound is synthesised, so the offline build needs no audio files.
// Tone: [start, from Hz, to Hz, length, volume, wave]. Noise: ['n', start, filter Hz, length, volume].
const sounds={
 tap:[[0,520,340,.07,.09]],
 coffee:[['n',0,2300,.045,.5],['n',.05,3100,.04,.4],['n',.095,1900,.05,.45],[0,210,130,.09,.13]],
 milk:[[0,300,620,.11,.13],[.09,380,760,.12,.1]],
 ice:[[0,2100,2050,.16,.06],[.06,2750,2700,.2,.05],['n',0,6000,.025,.25]],
 chocolate:[['n',0,1400,.035,.7],[.01,330,190,.1,.13,'triangle']],
 palm:[[0,240,110,.14,.2],['n',.02,900,.08,.3]],
 berry:[[0,680,260,.13,.12],['n',.02,1200,.06,.25]],
 undo:[[0,460,270,.1,.09]],
 ready:[[.08,784,784,.2,.07],[.16,988,988,.2,.07],[.24,1175,1175,.24,.07],[.32,1568,1568,.5,.08],[.34,3136,3136,.4,.02]],
 wrong:[[0,250,200,.15,.13,'triangle'],[.14,190,140,.22,.13,'triangle']],
 bell:[[0,1568,1568,.35,.06],[.13,2093,2093,.5,.06]],
 cup:[[0,784,784,.16,.08],[.1,1047,1047,.3,.08]],
 fall:[[.05,300,140,.12,.13],[.14,260,120,.12,.13],[.23,220,100,.14,.13]],
 change:[[0,520,700,.13,.1,'triangle'],[.16,600,420,.22,.1,'triangle']],
 tick:[[0,980,900,.035,.06]],
 win:[[0,523,523,.2,.09],[.1,659,659,.2,.09],[.2,784,784,.22,.09],[.3,1047,1047,.45,.1],[.62,1568,1568,.08,.06],[.7,2093,2093,.35,.06]],
 combo:[[.45,1319,1319,.16,.05],[.55,1760,1760,.16,.05],[.65,2637,2637,.4,.05]],
 lose:[[0,392,380,.22,.1,'triangle'],[.2,330,318,.22,.1,'triangle'],[.4,262,235,.42,.1,'triangle']]
}
export function play(name,ctx){
 for(const s of sounds[name]){
  const noisy=s[0]==='n',[at,from,to,length,volume,wave]=noisy?[s[1],s[2],s[2],s[3],s[4]]:s
  const t=ctx.currentTime+at,gain=ctx.createGain()
  let source,out
  if(noisy){
   const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*length),ctx.sampleRate),data=buffer.getChannelData(0)
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
   source=ctx.createBufferSource();source.buffer=buffer
   out=ctx.createBiquadFilter();out.type='bandpass';out.frequency.value=from
   source.connect(out)
  }else{
   source=out=ctx.createOscillator();source.type=wave||'sine'
   source.frequency.setValueAtTime(from,t);source.frequency.exponentialRampToValueAtTime(to,t+length)
  }
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.exponentialRampToValueAtTime(volume,t+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,t+length)
  out.connect(gain).connect(ctx.destination)
  source.start(t);source.stop(t+length+.02)
 }
}

// Background music: a 16-bar lo-fi loop, rendered once and then looped by the browser.
const chords=[[41,57,60,64,67],[40,55,59,62,67],[38,53,57,60,64],[36,55,59,64,67],[41,57,60,64,69],[43,55,59,62,64],[40,55,59,62,64],[45,55,60,64,67]]
const melody=[
 [[1,76],[1.5,79],[2.5,72]],[[1,74],[2.5,71]],[[.5,72],[1.5,76],[3,74]],[[1,67]],
 [[1,76],[2,81],[3,79]],[[1,76],[2.5,74]],[[1,71],[1.5,74],[2.5,79]],[[1,76]],
 [[.5,84],[1.5,81],[2.5,79]],[[1,79],[3,74]],[[1,77],[1.5,76],[2.5,72]],[[.5,74],[1,76],[2.5,79]],
 [[1,81],[2.5,76]],[[.5,79],[1.5,76],[3,74]],[[1,74],[2.5,71]],[[1,72]]
]
export async function renderMusic(rate=22050){
 const beat=60/72,length=16*4*beat,tail=4
 const ctx=new OfflineAudioContext(1,Math.ceil((length+tail)*rate),rate)
 const warm=ctx.createBiquadFilter();warm.frequency.value=2400;warm.connect(ctx.destination)
 const echo=ctx.createDelay(1),wet=ctx.createGain();echo.delayTime.value=beat*.75;wet.gain.value=.26
 echo.connect(wet).connect(warm);wet.connect(echo)
 const voice=(t,midi,volume,decay,attack=.012,ratio=1,to=warm,end=0)=>{
  const o=ctx.createOscillator(),g=ctx.createGain(),hz=440*2**((midi-69)/12)*ratio
  o.frequency.setValueAtTime(hz,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+decay*.5)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+attack);g.gain.exponentialRampToValueAtTime(.0001,t+decay)
  o.connect(g).connect(to);o.start(t);o.stop(t+decay)
 }
 const hiss=ctx.createBuffer(1,rate,rate),h=hiss.getChannelData(0)
 for(let i=0;i<h.length;i++)h[i]=Math.random()*2-1
 const brush=(t,volume,decay,hz)=>{
  const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  s.buffer=hiss;f.type='bandpass';f.frequency.value=hz;f.Q.value=.6
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(volume,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+decay)
  s.connect(f).connect(g).connect(warm);s.start(t,Math.random()*.4,decay)
 }
 const playBar=bar=>{
  const at=b=>(bar*4+b+(b%1?.07:0))*beat,[root,...notes]=chords[bar%8]
  notes.forEach((n,i)=>{
   voice(at(0)+i*.022,n,.085,3.1);voice(at(0)+i*.022,n,.018,.9,.005,2)
   voice(at(2.5)+i*.012,n,.045,1.5)
  })
  voice(at(0),root,.2,1.7,.02);voice(at(2.5),root,.13,1,.02)
  for(const [b,n] of melody[bar]){voice(at(b),n,.075,1.5,.006,1,warm);voice(at(b),n,.05,1,.006,1,echo);voice(at(b),n,.014,.25,.003,4)}
  voice(at(0),45,.24,.26,.005,1,warm,42);voice(at(2.5),45,.15,.22,.005,1,warm,42)
  for(const b of [1,3])brush(at(b),.1,.17,1700)
  for(let b=.5;b<4;b++)brush(at(b),.035,.07,5200)
 }
 // Adding each bar just before it sounds keeps idle nodes out of the render, which is far faster.
 playBar(0)
 for(let bar=1;bar<16;bar++)ctx.suspend(bar*4*beat-.05).then(()=>{playBar(bar);ctx.resume()})
 const raw=(await ctx.startRendering()).getChannelData(0),size=Math.round(length*rate)
 // Notes ringing past the end are folded into the start so the loop has no gap.
 for(let i=size;i<raw.length;i++)raw[i-size]+=raw[i]
 let peak=0
 for(let i=0;i<size;i++)peak=Math.max(peak,Math.abs(raw[i]))
 const loop=new AudioBuffer({length:size,sampleRate:rate,numberOfChannels:1}),data=loop.getChannelData(0)
 for(let i=0;i<size;i++)data[i]=raw[i]*.3/peak
 return loop
}
