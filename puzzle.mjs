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
const ids = Array.from({length: 12}, (_, i) => i)
const near = (a, b) => Math.abs(a % 3 - b % 3)
  + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1

export function extend(path, id, limit) {
  if (!ids.includes(id)) return path
  if (!path.length) return [id]
  if (id === path.at(-2)) return path.slice(0, -1)
  if (path.length >= limit || path.includes(id) || !near(path.at(-1), id))
    return path
  return [...path, id]
}

export function matches(board, recipe, path) {
  return path.length === recipe.length && new Set(path).size === path.length
    && path.every((id, i) => ids.includes(id) && board[id] === recipe[i]
      && (i === 0 || near(path[i - 1], id)))
}

export function makeBoard(recipe, pool = ['coffee','milk','ice'], rng = Math.random) {
  if (recipe.length < 2 || recipe.length > 5 || !pool.length)
    throw new RangeError('Periksa panjang resep dan daftar bahan')
  const pick = list => list[Math.floor(rng() * list.length)]
  let route = [pick(ids)]
  while (route.length < recipe.length) {
    const next = ids.filter(id => !route.includes(id) && near(route.at(-1), id))
    if (!next.length) { route = [0,1,4,5,8].slice(0, recipe.length); break }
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

// Every valid route.
export function routes(board,recipe,path=[]){
 if(path.length===recipe.length)return [path]
 return ids.filter(id=>board[id]===recipe[path.length]&&!path.includes(id)&&(!path.length||near(path.at(-1),id)))
  .flatMap(id=>routes(board,recipe,[...path,id]))
}
export const solve=(board,recipe)=>routes(board,recipe)[0]||null
// Keeps the trickiest of 30 boards: the fewest ways through. Holes never sit on the known route.
function hardBoard(recipe,pool,holes,rng){
 let best
 for(let n=0;n<30;n++){
  const {board,route}=makeBoard(recipe,pool,rng),free=ids.filter(id=>!route.includes(id))
  for(let k=0;k<holes;k++)board[free.splice(Math.floor(rng()*free.length),1)[0]]='hole'
  const ways=routes(board,recipe).length
  if(!best||ways<best.ways)best={board,route,ways}
 }
 return best
}
// One habit per customer, in the order they visit.
export const traits=['pelupa','buru','perfeksionis','langganan','sultan']
function order({key,secondKey,pool,seconds,twist=null,layout,trait=null,usual,holes=0,hard=false},rng){
 let hide=trait==='pelupa'?'forget':null
 if(trait==='buru')seconds=Math.max(15,seconds-5)
 if(trait==='langganan'&&recipes[usual]){key=usual;hide='usual'}
 if(trait==='sultan'&&!secondKey){secondKey=short[Math.floor(rng()*3)];seconds=Math.max(25,seconds)}
 if(recipes[key].length>4)seconds=Math.max(25,seconds)
 const {board,route}=layout||(hard?hardBoard(recipes[key],pool,holes,rng):makeBoard(recipes[key],pool,rng))
 return {key,recipe:recipes[key],board:board.slice(),route:route.slice(),pool,seconds,twist,trait,hide,
  second:secondKey?{key:secondKey,recipe:recipes[secondKey]}:null}
}
// Milk can only turn into chocolate when the drink has none yet. Otherwise the ice goes.
const twistFor=(key,milk)=>milk&&key!=='moka'?'milk':'ice'
export function createLevel(level,rng=Math.random,usual){
 const pool=level<10?basic:all,habit=traits[level%5]
 // A regular orders one drink, so two-cup levels leave that habit out.
 const trait=(level>=10&&level<20)||(level>=40&&habit!=='langganan')?habit:null
 // Long recipes, then boards with holes, then both with a demanding customer.
 if(level>=50)return order({key:big[level%3],pool,seconds:30,hard:true,holes:level<60?0:level<70?2:3,trait:level>=70&&level%5<3?habit:null},rng)
 if(level>=30)return order({key:short[level%3],secondKey:level<40?short[(level+1)%3]:long[level%3],pool,seconds:25,trait},rng)
 const key=['esKopiSusu','kopiSusu','esKopi','esKopiSusu','esKopiSusu'][level]||['moka','aren','pekat','esKopiSusu'][(level-5)%4]
 return order({key,pool,trait,usual,seconds:level<5?30:level<10?25:20,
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
 const hard=served>=14&&rng()<.4
 return order({key:pick(served<3?short:hard?big:[...short,...long]),hard,holes:hard&&served>=18?2:0,pool,seconds:time(15),trait:served>=11&&rng()<.6?traits[guest]:null,usual},rng)
}
// The same board for everyone on the same date (YYYY-MM-DD).
export function createDaily(date){
 let seed=[...date].reduce((n,c)=>Math.imul(n^c.charCodeAt(),16777619),2166136261)
 const rng=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
 return {...order({key:big[Math.floor(rng()*3)],pool:all,seconds:40,hard:true,holes:2},rng),daily:date}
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
 if(round.next)return {...round,phase:'between',filled:true}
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
 for(let n=0;n<40&&!route;n++){board=settled.map(k=>k||pick());route=solve(board,recipe)}
 if(!route){({board,route}=makeBoard(recipe,round.pool,rng));fall.fill(4)}
 return {...round,...round.next,board,route,fall,next:null,filled:false,peek:round.played+(round.hide==='forget'?3000:0)}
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
 let route=solve(board,recipe)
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
