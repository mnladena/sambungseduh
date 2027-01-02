// Progress as one line of text, so it can move to another phone without an account.
import {recipes} from './puzzle.mjs'
import {guests,shop,stock} from './kedai.mjs'
const through=(data,stream)=>new Response(new Blob([data]).stream().pipeThrough(stream)).arrayBuffer()
export async function pack(text){
 const small=globalThis.CompressionStream
 const bytes=new Uint8Array(small?await through(text,new CompressionStream('deflate-raw')):new TextEncoder().encode(text))
 return 'SS'+(small?1:0)+btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''))
}
// Throws on anything that is not a code from this game.
export async function unpack(code){
 const [,kind,body]=code.replace(/\s/g,'').match(/^SS([01])([\w+/]+=*)$/)
 const bytes=Uint8Array.from(atob(body),s=>s.charCodeAt())
 return clean(JSON.parse(new TextDecoder().decode(kind==='1'?await through(bytes,new DecompressionStream('deflate-raw')):bytes)))
}
// A pasted code is not trusted: every field is rebuilt with the type and range the game expects.
export function clean(d){
 if(!Array.isArray(d?.done))throw Error('no progress')
 const int=(v,max=1e7)=>Number.isInteger(v)&&v>0?Math.min(v,max):0
 const done=[...new Set(d.done.filter(n=>Number.isInteger(n)&&n>=0&&n<1e5))],top=Math.min(1e5,Math.max(int(d.top),int(d.level),done.reduce((a,n)=>Math.max(a,n+1),0)))
 const perLevel=(o,max)=>Object.fromEntries(done.map(n=>[n,int(o?.[n],max)]).filter(e=>e[1]))
 const stars=perLevel(d.stars,3),sum=done.reduce((a,n)=>a+(stars[n]||1),0),sold=shop.map(s=>[s.slot,stock(s.slot,top,sum).map(i=>i[0])]),ids=new Set(sold.flatMap(s=>s[1]))
 const worn={};for(const [slot,all] of sold)if(all.includes(d.worn?.[slot]))worn[slot]=d.worn[slot]
 return {level:int(d.level,top),top,stars,done,best:perLevel(d.best,1e5),balance:int(d.balance),combo:int(d.combo),tutored:true,
  relax:d.relax!==false,muted:!!d.muted,quiet:!!d.quiet,reduced:!!d.reduced,
  record:{score:int(d.record?.score),served:int(d.record?.served)},met:guests.map((_,i)=>int(d.met?.[i])),
  usual:Object.hasOwn(recipes,d.usual)?d.usual:undefined,owned:Array.isArray(d.owned)?d.owned.filter(i=>i&&ids.has(i)):[],worn,seen:int(d.seen,top),starSeen:int(d.starSeen,sum),
  daily:/^\d{4}-\d\d-\d\d$/.test(d.daily?.date)?{date:d.daily.date,streak:int(d.daily.streak),score:int(d.daily.score)}:{}}
}
