import test from 'node:test'
import assert from 'node:assert/strict'
import {recipes,makeBoard,tutorial,extend,matches,release,createLevel,startRound,submit,reward,solve,nextCup,covered,twistState,applyTwist,createEndless,createDaily,routes,tick,seeded,columns,goldFrom} from '../puzzle.mjs'
import {pack,unpack,clean} from '../cadangan.mjs'
import {opening,stock,tray,shop,gift} from '../kedai.mjs'
const fresh=()=>startRound(createLevel(0),0)
test('9 recipes, 1000 boards each',()=>{
 for(const recipe of Object.values(recipes)){
  for(let n=0;n<1000;n++){
   const {board,route}=makeBoard(recipe)
   assert.ok(matches(board,recipe,route))
  }
 }
})
test('all levels, tutorial and retry',()=>{
 for(let n=0;n<80;n++){
  const level=createLevel(n)
  assert.ok(matches(level.board,level.recipe,level.route))
  const round=startRound(level,10)
  round.board[0]='invalid'
  assert.deepEqual(startRound(level,20).board,level.board)
 }
 assert.deepEqual(createLevel(0).board,tutorial.board)
})
test('edges, diagonal, jump, repeated id, undo, cap',()=>{
 for(const [a,b] of [[0,4],[2,3],[0,2],[3,9]])assert.deepEqual(extend([a],b,3),[a])
 const p=[0,1,4]
 assert.deepEqual(extend(p,1,3),[0,1])
 assert.deepEqual(extend(p,5,3),p)
 assert.deepEqual(extend([0,1,4,3],0,5),[0,1,4,3])
 assert.equal(matches(['coffee','coffee','milk','ice','coffee','ice'],recipes.pekat,[0,1,2,5]),true)
 assert.equal(matches(['coffee','milk','coffee'],recipes.kopiSusu,[2,1]),true)
})
test('190 points with 18.6s remaining and one reward',()=>{
 const r=submit(fresh(),[0,1,4],true,11400)
 assert.deepEqual([r.phase,r.ms,r.score,r.tip],['served',18600,190,3])
 assert.equal(submit(r,[0,1,4],true,11600),r)
})
test('short path or outside costs nothing. Wrong costs 2 seconds',()=>{
 let r=submit(fresh(),[0,1],true,500)
 r=submit(r,[0,3,4],false,1000)
 assert.deepEqual([r.ms,r.mistakes],[29000,0])
 r=submit(r,[0,3,4],true,1000)
 assert.deepEqual([r.ms,r.mistakes],[27000,1])
 r=submit(r,[0,1,4],true,1000)
 assert.deepEqual([r.score,r.tip],[225,1])
})
test('timeout before reward or on penalty',()=>{
 for(const r of [submit(fresh(),[0,1,4],true,30000),submit(fresh(),[0,3,4],true,28500)]){
  assert.deepEqual([r.phase,r.ms,r.score,r.tip],['timeout',0,0,0])
 }
})
test('pause preserves time and lock',()=>{
 const r=fresh()
 tick(r,1000);r.phase='paused';tick(r,11000)
 assert.equal(release(r,[0,1,4]),r)
 r.last=11000;r.phase='playing';tick(r,11500)
 assert.equal(r.ms,28500)
})
test('relaxed mode earns no time bonus',()=>{
 const r=submit(startRound(createLevel(0),0,true),[0,1,4],true,5000)
 assert.deepEqual([r.phase,r.score,r.tip],['served',100,3])
})
test('combo grows, caps, breaks on a mistake, and ignores replays',()=>{
 const clean={score:200,tip:3,mistakes:0},got=c=>{const r=reward(clean,c);return [r.combo,r.bonus,r.score,r.tip]}
 assert.deepEqual([0,1,2,4,9].map(got),[[1,0,200,4],[2,20,220,4],[3,40,240,5],[5,80,280,5],[10,80,280,5]])
 const bad=reward({score:190,tip:1,mistakes:1},6)
 assert.deepEqual([bad.combo,bad.bonus,bad.score,bad.tip],[0,0,190,2])
 assert.equal(reward({...clean,relax:true},0).tip,3)
 const again=reward(clean,6,true)
 assert.deepEqual([again.combo,again.bonus,again.score,again.tip],[6,0,200,0])
})
test('two cups: no reward for the first, refill always solvable, shared clock',()=>{
 for(let level=30;level<50;level++)for(let n=0;n<100;n++){
  const start=startRound(createLevel(level),0),first=submit(start,start.route,true,5000)
  assert.deepEqual([first.phase,first.score,first.tip,first.ms],['between',0,0,start.seconds*1000-5000])
  const second=nextCup(first,start.route)
  assert.deepEqual(second.recipe,start.second.recipe)
  assert.ok(second.board.every(Boolean)&&matches(second.board,second.recipe,second.route))
  second.phase='playing';second.last=9000
  const done=submit(second,second.route,true,10000)
  assert.deepEqual([done.phase,done.ms,done.score,done.tip],['served',start.seconds*1000-6000,150+5*(start.seconds-6),6])
 }
})
test('refill drops tiles down their own column',()=>{
 const board=['ice','milk','ice','coffee','milk','ice','berry','milk','ice','palm','milk','ice']
 const r=nextCup({board,pool:['coffee','milk','ice'],next:{key:'kopiSusu',recipe:recipes.kopiSusu}},[3,6],()=>0)
 assert.deepEqual([r.board[9],r.board[6],r.fall[9],r.fall[6],r.fall[3],r.fall[1]],['palm','ice',0,2,2,0])
})
test('changed order: timing and a solution every time',()=>{
 for(let level=20;level<30;level++)for(let n=0;n<200;n++){
  const r=startRound(createLevel(level),0);assert.equal(twistState(r),'waiting')
  tick(r,5000);assert.equal(twistState(r),'due')
  const c=applyTwist(r)
  assert.ok(matches(c.board,c.recipe,c.route),r.key+' '+r.twist);assert.equal(twistState(c),'none')
  assert.notDeepEqual(c.recipe,r.recipe);assert.equal(c.ms,15000)
  tick(r,10500);assert.equal(twistState(r),'late')
 }
 const calm=startRound(createLevel(20),0,true);tick(calm,4000);assert.equal(twistState(calm),'waiting');tick(calm,5000);assert.equal(twistState(calm),'due')
})
test('endless: 15 to 30 seconds, solvable, all rules show up later',()=>{
 const seen=new Set()
 for(let served=0;served<60;served++)for(let n=0;n<60;n++){
  const o=createEndless(served)
  assert.ok(o.seconds>=15&&o.seconds<=30&&solve(o.board,o.recipe))
  if(served<7)assert.ok(!o.twist&&!o.second)
  if(o.twist){seen.add(o.twist);assert.ok(o.seconds>=20);const c=applyTwist(startRound(o,0));assert.ok(matches(c.board,c.recipe,c.route))}
  if(o.second)seen.add('two')
 }
 assert.deepEqual([...seen].sort(),['ice','milk','two'])
})
test('customer habits',()=>{
 const at=(level,usual)=>createLevel(level,Math.random,usual),begin=(level,usual)=>startRound(at(level,usual),0)
 for(let n=0;n<200;n++)for(const level of [10,11,12,13,14,40,41,42,43,44]){const o=at(level,'moka');assert.ok(matches(o.board,o.recipe,o.route))}
 const forget=begin(10);assert.equal(covered(forget),false);tick(forget,2999);assert.equal(covered(forget),false)
 tick(forget,3000);assert.equal(covered(forget),true);forget.peek=forget.played+3000;assert.equal(covered(forget),false)
 tick(forget,6000);assert.equal(covered(forget),true);assert.equal(covered({...forget,phase:'timeout'}),false)
 assert.deepEqual([at(11).seconds,at(41).seconds],[15,30])
 const strict=begin(12),wrong=strict.route.slice().reverse(),failed=submit(strict,wrong,true,1000)
 assert.deepEqual([failed.phase,failed.failed,failed.mistakes,failed.score,failed.tip],['timeout',true,1,0,0])
 assert.equal(submit(strict,strict.route.slice(0,2),true,1000),strict)
 const regular=begin(13,'moka');assert.deepEqual([regular.key,covered(regular)],['moka',true])
 for(const none of [undefined,'hapus'])assert.equal(covered(begin(13,none)),false)
 const sultan=at(14);assert.ok(sultan.second&&sultan.seconds===25)
 assert.ok([...Array(10).keys(),...Array.from({length:20},(_,i)=>20+i)].every(l=>!at(l).trait))
})
test('long recipes and holes: always solvable, holes never on the route',()=>{
 for(let level=50;level<80;level++)for(let n=0;n<40;n++){
  const o=createLevel(level),holes=o.board.filter(k=>k==='hole').length
  assert.equal(o.recipe.length,5);assert.equal(holes,level<60?0:2);assert.ok(o.seconds>=25&&!o.second&&!o.twist)
  assert.ok(matches(o.board,o.recipe,o.route));assert.ok(routes(o.board,o.recipe).every(r=>matches(o.board,o.recipe,r)))
 }
 const mean=(l,f)=>{let n=0;for(let k=0;k<60;k++){const o=createLevel(l);n+=f(o.board,o.recipe)}return n/60}
 // A late trap: the recipe fits up to the last ingredient and then there is no way on.
 const late=(board,recipe)=>{const full=routes(board,recipe);return routes(board,recipe.slice(0,-1)).filter(p=>!full.some(r=>p.every((id,i)=>r[i]===id))).length}
 assert.ok(mean(60,(b,r)=>routes(b,r).length)<3,'few ways through');for(const l of [52,65,78])assert.ok(mean(l,late)>1,'traps at level '+(l+1))
})
test('gold tile: one way across it, one way around it, and only the first earns it',()=>{
 for(const level of [...Array.from({length:240},(_,i)=>goldFrom+i),999,54321]){
  const o=createLevel(level,seeded('level '+level),'moka'),all=routes(o.board,o.recipe),plain=all.find(r=>!r.includes(o.gold)),name='level '+(level+1)
  assert.ok(o.route.includes(o.gold)&&plain,name)
  const play=path=>{let r=submit(startRound(o,0,true),path,true,1000);if(r.phase==='between'){r=nextCup(r,path);assert.equal(r.gold,null);r.phase='playing';r=submit(r,r.route,true,2000)}assert.equal(r.phase,'served',name);return r.golden}
  assert.deepEqual([play(o.route),play(plain)],[true,false],name)
  // A changed order must not close the way across.
  if(o.twist){const c=applyTwist(startRound(o,0));assert.ok(c.route.includes(c.gold)&&matches(c.board,c.recipe,c.route),name)}
 }
 assert.ok([createLevel(goldFrom-1),createDaily('2027-01-01'),createEndless(30)].every(o=>o.gold===null))
 // Levels 31-50 used to be the easiest stretch after the tutorial.
 for(let level=30;level<50;level++)assert.equal(createLevel(level).recipe.length>=4,true)
})
test('levels go on forever: same board every time, always solvable, rules by chapter',()=>{
 assert.equal(columns(20),4);assert.deepEqual(extend([3],4,5,20),[3]);assert.deepEqual(extend([3],7,5,20),[3,7]);assert.deepEqual(extend([2],3,5,20),[2,3])
 for(const level of [...Array.from({length:330},(_,i)=>80+i),999,1000,54321]){
  const make=()=>createLevel(level,seeded('level '+level),'moka'),o=make(),theme=Math.floor((level-80)/10)%8
  assert.deepEqual(o,make());assert.ok(matches(o.board,o.recipe,o.route),'level '+(level+1));assert.ok(o.seconds>=20)
  assert.equal(new Set(o.recipe).size,o.trait==='langganan'||theme===5?new Set(o.recipe).size:o.recipe.length)
  assert.equal(o.board.length,[1,3,6,7].includes(theme)?20:12);assert.equal(!!o.twist,theme===5);if(theme===2)assert.ok(o.second)
  if(theme===6)assert.equal(o.recipe.length,6);assert.equal(o.board.includes('hole'),theme===3||theme===7)
  if(o.second){const s=startRound(o,0),n=nextCup(submit(s,s.route,true,1000),s.route);assert.ok(matches(n.board,n.recipe,n.route))}
  if(o.twist){const c=applyTwist(startRound(o,0));assert.ok(matches(c.board,c.recipe,c.route))}
 }
})
test('shop: every tenth level opens exactly one new thing, forever',()=>{
 const ids=new Set(),names=new Set()
 for(let l=10;l<=3000;l+=10){
  const i=opening(l);assert.ok(i&&i[2]>0&&i[3]===l);ids.add(i[0]);names.add(i[1])
  const all=t=>shop.flatMap(s=>stock(s.slot,t)).length;if(l<400)assert.equal(all(l)-all(l-1),1,'level '+l)
 }
 assert.equal(ids.size,300);assert.equal(names.size,300);assert.equal(opening(0),null);assert.equal(tray(10).hue,128)
})
test('stars: every fifty open one free thing, forever',()=>{
 const ids=new Set(),all=n=>shop.flatMap(s=>stock(s.slot,0,n)).length
 for(let n=50;n<=6000;n+=50){const g=gift(n);assert.ok(g&&g[4]===n&&!g[2]);ids.add(g[0]);assert.equal(all(n)-all(n-1),1)}
 assert.equal(ids.size,120);const every=shop.flatMap(s=>s.items.map(i=>i[0]).filter(Boolean));assert.equal(new Set(every).size,every.length,'ids are unique');assert.deepEqual([gift(50)[0],gift(150)[0],gift(250)[0],gift(0),gift(49)],['sakura','laut','bersalju',null,null])
})
test('progress code: round trip, and nothing odd gets in',async()=>{
 const done=[...Array(300).keys()],save={level:120,top:300,done,stars:{0:3,5:2},best:{0:190},balance:77,combo:2,relax:false,quiet:true,record:{score:900,served:5},met:[1,2,3,4,5,6,7,8],usual:'moka',owned:['kucing','n10'],worn:{meja:'kucing',nampan:'n10',suasana:'sakura',tatakan:'t100'},seen:300,starSeen:300,daily:{date:'2027-01-01',streak:3,score:200}}
 const code=await pack(JSON.stringify(save)),back=await unpack(' '+code.slice(0,20)+'\n'+code.slice(20));assert.match(code,/^SS1/);assert.ok(code.length<2000)
 for(const k in save)assert.deepEqual(back[k],save[k],k);assert.equal(back.tutored,true)
 for(const bad of ['','SS1','halo',code.slice(0,-30),'SS0'+btoa('{}'),'SS0'+btoa('null'),'SS1!!'])await assert.rejects(unpack(bad),undefined,bad)
 assert.deepEqual(clean({done:[],met:[12,11,10,9,8]}).met,[12,11,10,9,8,0,0,0])
 const odd=clean({done:[2,-1,'x',1e9,2.5],level:99,stars:{2:9,7:3},balance:'<img>',worn:{meja:'../x',nampan:'n7',tatakan:'t9999',suasana:'bersalju'},owned:['zzz',{}],met:'a',usual:'__proto__',daily:{date:'<b>'},record:null})
 assert.deepEqual([odd.done,odd.level,odd.top,odd.stars,odd.balance,odd.worn,odd.owned,odd.met,odd.usual,odd.daily],[[2],99,99,{2:3},0,{},[],[0,0,0,0,0,0,0,0],undefined,{}])
})
test('daily order: same for everyone on a date, different on the next',()=>{
 assert.deepEqual(createDaily('2027-01-01'),createDaily('2027-01-01'));const seen=new Set()
 for(let d=1;d<29;d++){const o=createDaily('2027-02-'+String(d).padStart(2,'0'));assert.ok(solve(o.board,o.recipe));seen.add(o.board.join())}
 assert.equal(seen.size,28)
})
