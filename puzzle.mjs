export const recipes = {
  kopiSusu: ['coffee', 'milk'],
  esKopi: ['coffee', 'ice'],
  esKopiSusu: ['coffee', 'milk', 'ice'],
  moka: ['coffee', 'chocolate', 'milk', 'ice'],
  aren: ['palm', 'coffee', 'milk', 'ice'],
  pekat: ['coffee', 'coffee', 'milk', 'ice'],
  arenMoka: ['palm', 'coffee', 'chocolate', 'milk', 'ice'],
  stroberiMoka: ['berry', 'chocolate', 'coffee', 'milk', 'ice'],
  pekatAren: ['coffee', 'coffee', 'palm', 'milk', 'ice']
}
// A tray has 12 tiles in 3 columns, or 20 tiles in 4.
export const columns = size => size === 20 ? 4 : 3
const all20 = Array.from({length: 20}, (_, i) => i), all12 = all20.slice(0, 12)
const tiles = size => size === 20 ? all20 : all12
const near = (a, b, c = 3) => Math.abs(a % c - b % c)
  + Math.abs(Math.floor(a / c) - Math.floor(b / c)) === 1

export function extend(path, id, limit, size = 12) {
  if (!tiles(size).includes(id)) return path
  if (!path.length) return [id]
  if (id === path.at(-2)) return path.slice(0, -1)
  if (path.length >= limit || path.includes(id) || !near(path.at(-1), id, columns(size)))
    return path
  return [...path, id]
}

export function matches(board, recipe, path) {
  return path.length === recipe.length && new Set(path).size === path.length
    && path.every((id, i) => tiles(board.length).includes(id) && board[id] === recipe[i]
      && (i === 0 || near(path[i - 1], id, columns(board.length))))
}

export function makeBoard(recipe, pool = ['coffee','milk','ice'], rng = Math.random, size = 12) {
  const ids = tiles(size), c = columns(size)
  if (recipe.length < 2 || recipe.length > 6 || !pool.length)
    throw new RangeError('Periksa panjang resep dan daftar bahan')
  const pick = list => list[Math.floor(rng() * list.length)]
  let route = [pick(ids)]
  while (route.length < recipe.length) {
    const next = ids.filter(id => !route.includes(id) && near(route.at(-1), id, c))
    if (!next.length) { route = (c === 3 ? [0,1,4,5,8,7] : [0,1,5,6,10,9]).slice(0, recipe.length); break }
    route.push(pick(next))
  }
  const board = ids.map(() => pick(pool))
  route.forEach((id, i) => { board[id] = recipe[i] })
  return { board, route }
}

export function release(round, path, inside = true) {
  if (round.phase !== 'playing') return round
  const ms = Math.max(0, round.ms)
  if (!ms) return {...round, phase:'timeout', ms:0}
  if (!inside || path.length !== round.recipe.length) return round
  if (!matches(round.board, round.recipe, path)) {
    const left = Math.max(0, ms - 2000)
    return {...round, ms:left, mistakes:round.mistakes + 1,
      phase:left ? 'playing' : 'timeout'}
  }
  return {...round, phase:'served',
    score:Math.max(0, 100 + 5 * Math.floor(ms / 1000) - 10 * round.mistakes),
    tip:round.mistakes === 0 ? 3 : 1}
}

export const tutorial = {
 board: ['coffee','milk','berry','chocolate','ice','coffee','milk','berry','chocolate','ice','coffee','milk'],
 route: [0,1,4]
}
const basic=['coffee','milk','ice'],all=[...basic,'berry','chocolate','palm']
const short=['esKopiSusu','kopiSusu','esKopi'],long=['moka','aren','pekat'],big=['arenMoka','stroberiMoka','pekatAren']

// Neighbours of every tile, worked out once. Building a board asks for them thousands of times.
const beside={12:all12.map(a=>all12.filter(b=>near(a,b,3))),20:all20.map(a=>all20.filter(b=>near(a,b,4)))}
const steps=(board,recipe,path)=>(path.length?beside[board.length===20?20:12][path.at(-1)]:tiles(board.length)).filter(id=>board[id]===recipe[path.length]&&!path.includes(id))
// Every valid route.
export function routes(board,recipe,path=[]){
 if(path.length===recipe.length)return [path]
 return steps(board,recipe,path)
  .flatMap(id=>routes(board,recipe,[...path,id]))
}
export const solve=(board,recipe)=>routes(board,recipe)[0]||null
// Walks every path that follows the recipe, from one tile or from anywhere, and counts
// ways: complete routes, plain: those that avoid the gold tile, lost: steps that lead nowhere,
// traps: paths that fit and then get stuck. The later they fail, the better the trap.
export function survey(board,recipe,gold=null,from=null){
 const out={ways:0,plain:0,lost:0,traps:0},path=from===null?[]:[from],near=beside[board.length],anywhere=tiles(board.length)
 const walk=()=>{
  const k=path.length;let stuck=true,found=false
  if(k===recipe.length){out.ways++;if(!path.includes(gold))out.plain++;return true}
  for(const id of k?near[path[k-1]]:anywhere){
   if(board[id]!==recipe[k]||path.includes(id))continue
   stuck=false;path.push(id)
   if(walk())found=true;else out.lost++
   path.pop()
  }
  if(stuck)out.traps+=Math.max(0,k-1)**3
  return found
 }
 walk();return out
}
// Changes one tile at a time and keeps what adds traps without opening more ways through.
// Holes never sit on the known route, so that route always works.
// With a gold tile the known route begins or ends on it, and at least one other way through avoids it.
// Only the ends work: a gold tile in the middle points at its neighbours and gives the route away.
function hardBoard(recipe,pool,holes,tries,rng,size,golden){
 const {board,route}=makeBoard(recipe,pool,rng,size),free=tiles(size).filter(id=>!route.includes(id))
 const first=!golden||golden==='first'||rng()<.5,gold=golden?route.at(first?0:-1):null,toward=first?recipe:recipe.slice().reverse()
 for(let k=0;k<holes;k++)board[free.splice(Math.floor(rng()*free.length),1)[0]]='hole'
 let plain=0
 const rate=()=>{
  const all=survey(board,recipe,gold)
  if(!golden)return all.traps-40*(all.ways-1)
  plain=all.plain
  return 10*survey(board,toward,null,gold).lost+Math.min(tries/2,all.traps)-20*(all.ways-plain-1)-10*Math.max(0,plain-2)-(plain?0:400)
 }
 let score=rate(),open=plain
 for(let n=0;n<tries+(golden?100:0);n++){
  const id=free[Math.floor(rng()*free.length)],old=board[id]
  board[id]=recipe[Math.floor(rng()*recipe.length)]
  const now=rate();if(now>=score){score=now;open=plain}else board[id]=old
 }
 return {board,route,gold,score,open}
}
// Some starting routes leave no room for dead ends, so the best of several boards wins.
function goldBoard(...setup){
 let best
 for(let n=0;n<8||!best?.open;n++){const made=hardBoard(...setup);if(!best||made.score>best.score)best=made}
 return best
}
// From level 81 on the cafe keeps inventing drinks. The key carries the whole recipe: "r<name>:<ingredients>".
export const recipeOf=key=>recipes[key]||key.split(':')[1].split(',')
const words=['Senja','Hujan','Embun','Fajar','Rembulan','Pelangi','Awan','Rindu','Teduh','Ombak','Melati','Kenanga','Kabut','Bintang','Mentari','Rimba','Telaga','Kunang','Purnama','Semilir','Gerimis','Selimut','Beranda','Lentera']
function brew(length,rng){
 const pick=n=>Math.floor(rng()*n),ice=length===6||rng()<.85,rest=['milk','chocolate','palm','berry'],list=[]
 while(list.length<length-(ice?2:1))list.push(rest.splice(pick(rest.length),1)[0])
 list.splice(pick(2),0,'coffee');if(ice)list.push('ice')
 return 'r'+words[pick(words.length)]+':'+list
}
// Level numbers and dates always give the same board.
export function seeded(text){
 let seed=[...String(text)].reduce((n,c)=>Math.imul(n^c.charCodeAt(),16777619),2166136261)
 return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
}
// Chapters of ten levels take turns. Every full round of eight is a little harder, up to a fair limit.
export const themes=[
 ['Racikan baru','Kedai punya menu ciptaan sendiri. Baca resepnya baik-baik.'],
 ['Meja besar','Papannya lebih luas: 20 petak.'],
 ['Datang berdua','Dua gelas dengan resep baru. Selesaikan dari kiri.'],
 ['Kebun berlubang','Papan luas dengan petak kosong yang tidak bisa dilewati.'],
 ['Wajah lama','Kebiasaan pelanggan kembali, kali ini dengan menu baru.'],
 ['Berubah pikiran lagi','Pesanan bisa berubah sekali di tengah jalan.'],
 ['Racikan agung','Enam bahan dalam satu usapan.'],
 ['Jam sibuk','Papan luas, petak kosong, dan pelanggan yang banyak maunya.']
]
function farLevel(level,rng,habit,usual){
 const n=level-80,theme=Math.floor(n/10)%8,round=Math.floor(n/80),step=n%10
 const base={golden:true,pool:all,seconds:Math.max(25,30-round),hard:Math.min(140,30+6*step+20*round),usual},big={...base,size:20,seconds:Math.max(30,40-2*round)}
 if(theme===0)return order({...base,key:brew(step<5?4:5,rng)},rng)
 if(theme===1)return order({...big,key:brew(5,rng)},rng)
 if(theme===2)return order({...base,key:brew(4,rng),secondKey:brew(3,rng),seconds:35},rng)
 if(theme===3)return order({...big,key:brew(5,rng),holes:4+Math.min(round,2)},rng)
 if(theme===4)return order({...base,key:brew(4,rng),trait:habit},rng)
 if(theme===5){const key=long[Math.floor(rng()*3)];return order({...base,key,twist:twistFor(key,rng()<.5)},rng)}
 if(theme===6)return order({...big,key:brew(6,rng)},rng)
 return order({...big,key:brew(5+step%2,rng),holes:3,trait:level%5<3?habit:null},rng)
}
// One habit per customer, in the order they visit.
export const traits=['pelupa','buru','perfeksionis','langganan','sultan']
function order({key,secondKey,pool,seconds,twist=null,layout,trait=null,usual,holes=0,hard=0,size=12,golden=false},rng){
 let hide=trait==='pelupa'?'forget':null
 if(trait==='buru')seconds=Math.max(15,seconds-5)
 if(trait==='langganan'&&recipes[usual]){key=usual;hide='usual'}
 if(trait==='sultan'&&!secondKey){secondKey=short[Math.floor(rng()*3)];seconds=Math.max(25,seconds)}
 const mix=recipeOf(key)
 if(mix.length>4)seconds=Math.max(25,seconds)
 const {board,route,gold=null}=layout||(golden?goldBoard(mix,pool,holes,hard,rng,size,twist?'first':'either'):hard?hardBoard(mix,pool,holes,hard,rng,size):makeBoard(mix,pool,rng,size))
 return {key,recipe:mix,board:board.slice(),route:route.slice(),pool,seconds,twist,trait,hide,hard,gold,
  second:secondKey?{key:secondKey,recipe:recipeOf(secondKey)}:null}
}
// Milk can only turn into chocolate when the drink has none yet. Otherwise the ice goes.
const twistFor=(key,milk)=>milk&&key!=='moka'?'milk':'ice'
// From this level on the third star asks for a route across the gold tile.
export const goldFrom=8
export function createLevel(level,rng=Math.random,usual){
 const pool=level<10?basic:all,habit=traits[level%5]
 // A regular orders one drink, so two-cup levels leave that habit out.
 const trait=(level>=10&&level<20)||(level>=40&&habit!=='langganan')?habit:null
 if(level>=80)return farLevel(level,rng,habit,usual)
 // Long recipes, then boards with holes, then both with a demanding customer.
 if(level>=50)return order({key:big[level%3],golden:true,pool,seconds:30,hard:30+3*(level-50),holes:level<60?0:2,trait:level>=70&&level%5<3?habit:null},rng)
 if(level>=30)return order({key:long[level%3],secondKey:level<40?short[level%3]:long[(level+1)%3],golden:true,pool,seconds:35,hard:20+2*(level-30),trait},rng)
 const key=['esKopiSusu','kopiSusu','esKopi','esKopiSusu','esKopiSusu'][level]||['moka','aren','pekat','esKopiSusu'][(level-5)%4]
 return order({key,pool,trait,usual,seconds:level<5?30:level<10?25:20,golden:level>=goldFrom,hard:level<goldFrom?0:10,
  twist:level>=20?twistFor(key,level%2):null,layout:level===0?tutorial:null},rng)
}
// Endless starts like the first levels, then mixes in every rule learned there. Time shrinks from 30 to 15 seconds.
export function createEndless(served,rng=Math.random,usual,guest=served%5){
 const pick=list=>list[Math.floor(rng()*list.length)],roll=rng(),pool=served<5?basic:all
 const time=least=>Math.max(least,30-served)
 if(served>=9&&roll<.25)return order({key:pick(short),secondKey:pick([...short,...long]),pool,seconds:time(25)},rng)
 if(served>=7&&roll<.55){
  const key=pick(['esKopiSusu',...long])
  return order({key,pool,seconds:time(20),twist:twistFor(key,rng()<.5)},rng)
 }
 const hard=served>=14&&rng()<.4?60:0
 return order({key:pick(served<3?short:hard?big:[...short,...long]),hard,holes:hard&&served>=18?2:0,pool,seconds:time(15),trait:served>=11&&rng()<.6?traits[guest%traits.length]:null,usual},rng)
}
// The same board for everyone on the same date (YYYY-MM-DD).
export function createDaily(date){
 const rng=seeded(date)
 return {...order({key:big[Math.floor(rng()*3)],pool:all,seconds:40,hard:100,holes:2},rng),daily:date}
}
export function startRound(initial,now,relax=false){
 return {...initial,board:initial.board.slice(),phase:'playing',ms:initial.seconds*1000,played:0,peek:initial.hide==='forget'?3000:0,last:now,relax,
  next:initial.second,cups:initial.second?2:1,mistakes:0,score:0,tip:0}
}
export function tick(round,now){
 if(round.phase!=='playing')return
 const spent=Math.max(0,now-round.last)
 round.played+=spent
 if(!round.relax)round.ms=Math.max(0,round.ms-spent)
 round.last=now
 if(!round.ms)round.phase='timeout'
}
export function submit(round,path,inside,now){
 tick(round,now)
 const result=release(round,path,inside)
 if(round.relax&&result.mistakes>round.mistakes)result.ms=round.ms
 if(round.trait==='perfeksionis'&&result.mistakes>round.mistakes)return {...result,phase:'timeout',failed:true}
 if(result===round||result.phase!=='served')return result
 // The first of two cups earns nothing yet. The game shows it, then calls nextCup.
 const golden=!!round.golden||path.includes(round.gold)
 if(round.next)return {...round,phase:'between',filled:true,golden}
 result.golden=golden
 // Without a countdown there is no remaining time to reward.
 if(round.relax)result.score=Math.max(0,100-10*result.mistakes)
 if(round.cups===2){result.score+=50;result.tip*=2}
 return result
}
// Used tiles vanish, the rest drop down their column, and new ones come in from above.
// `fall` is how many rows each tile travelled.
export function nextCup(round,path,rng=Math.random){
 const pick=()=>round.pool[Math.floor(rng()*round.pool.length)],recipe=round.next.recipe
 const settled=Array(12).fill(null),fall=Array(12).fill(0)
 for(let col=0;col<3;col++){
  let row=3
  for(let from=3;from>=0;from--){
   const id=from*3+col
   if(path.includes(id))continue
   settled[row*3+col]=round.board[id];fall[row*3+col]=row-from;row--
  }
  for(let r=row;r>=0;r--)fall[r*3+col]=row+1
 }
 let board,route=null
 // On harder levels the best of several refills wins: traps, and few ways through.
 if(round.hard){
  let top=-Infinity
  for(let n=0;n<60;n++){
   const next=settled.map(k=>k||(rng()<.7?recipe[Math.floor(rng()*recipe.length)]:pick())),{ways,traps}=survey(next,recipe),score=traps-40*ways
   if(ways&&score>top){top=score;board=next}
  }
  if(board)route=solve(board,recipe)
 }
 for(let n=0;n<40&&!route;n++){board=settled.map(k=>k||pick());route=solve(board,recipe)}
 if(!route){({board,route}=makeBoard(recipe,round.pool,rng));fall.fill(4)}
 return {...round,...round.next,board,route,fall,next:null,gold:null,filled:false,peek:round.played+(round.hide==='forget'?3000:0)}
}
// Some customers leave the recipe to memory. Peeking moves `peek` forward.
export function covered(round){
 return !!round.hide&&(round.phase==='playing'||round.phase==='between')&&round.played>=round.peek
}
// A customer changes their mind once: when 15 seconds are left, or after 5 seconds without a countdown.
export function twistState(round){
 if(!round.twist)return 'none'
 if(round.relax)return round.played>=5000?'due':'waiting'
 return round.ms<10000?'late':round.ms<=15000?'due':'waiting'
}
export function applyTwist(round){
 const board=round.board.slice()
 if(round.twist==='ice')
  return {...round,board,twist:null,changed:'ice',recipe:round.recipe.slice(0,-1),route:round.route.slice(0,-1)}
 const recipe=round.recipe.map(k=>k==='milk'?'chocolate':k)
 // The way across the gold tile has to stay open.
 let route=round.gold==null?solve(board,recipe):null
 // Swapping the milk on the known route always leaves a solution.
 if(!route){route=round.route;board[route[recipe.indexOf('chocolate')]]='chocolate'}
 return {...round,board,twist:null,changed:'milk',recipe,route}
}

// Combo counts orders served in a row without a mistake. From the second on, each adds 20 points (80 at most),
// and from the third on, one extra coin. Playing against the clock adds a coin as well. Replaying a board already served changes neither combo nor coins.
export function reward(round,combo,replay=false){
 if(replay)return {...round,combo,bonus:0,tip:0}
 const streak=round.mistakes?0:combo+1,bonus=20*Math.min(4,Math.max(0,streak-1))
 return {...round,combo:streak,bonus,score:round.score+bonus,tip:round.tip+(streak>=3?1:0)+(round.relax?0:1)}
}
