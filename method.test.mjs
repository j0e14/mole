import {test} from 'node:test'
import assert from 'node:assert/strict'
import {methods,methodPlan,workEnd,stateAt,exposureWindows,verifyRun,calendar} from './method.ts'
import {generate,preset} from './generate.ts'
import {solve,instant,frameProgress,worst} from './engine.ts'
import {rerun,rejectedSample,sample,canAccept} from './protocol.ts'
import {cards,same} from './trust.ts'
import {works} from './works.ts'
const expected=[
 ['shutter','strip','pump',34],['column','torque','tower',102],['post','diagonal','hammer',19],['portal','tie','crane',35],
 ['launch','cross','crane',22],['mill','cool','paver',28],['crush','haul','crusher',37],['thrust','grout','shield',131]]
function setup(id){
 const {x}=generate(preset(id)),p=methodPlan(x)
 return {x,p,r:solve(x,p)}
}
for(const [i,m] of methods.entries()){
 test(m.id+' · phase state, resource, release, completion and AI resimulation',()=>{
  const {x,p,r}=setup(i+1),[start,finish,equipment,count]=expected[i]
  assert.equal(r.jobs.length,count)
  assert.equal(r.history.length,count)
  assert.equal(r.jobs.find(j=>j.key===m.focus).machine,equipment)
  assert.ok(r.jobs.every(j=>j.e.crewJa&&j.gateInfo.en&&j.prev.every(k=>r.jobs[k].until<=j.from)))
  const a=r.jobs.find(j=>j.key===start),b=r.jobs.find(j=>j.key===finish)
  assert.equal(a.zone,i===6?x.floors:1)
  const open=stateAt(r,a.from+1).open
  assert.equal(open[0].key,finish)
  assert.equal(stateAt(r,b.until).open.filter(z=>z.zone===a.zone).length,0)
  const t=stateAt(r,workEnd(r))
  assert.equal(t.active.length,0)
  assert.equal(frameProgress(r,t.t),i===6?0:1)
  assert.ok(Number.isFinite(worst(r).ratio))
  assert.throws(()=>rerun(JSON.stringify(rejectedSample(r)),r,p),/Forecast/)
  const v=rerun(JSON.stringify(sample(r)),r,p)
  assert.equal(v.result.jobs.length,count)
  assert.equal(v.status,'Conditional');assert.equal(canAccept(v),false)
  const file=JSON.parse(JSON.stringify({x,p}));assert.deepEqual(solve(file.x,file.p).rows,r.rows)
  const scale=structuredClone(x)
  if(m.unit==='floor'||m.unit==='descending')scale.floors--
  else scale.front-=m.pitch
  if(!scale.floors)scale.floors=2
  assert.equal(Math.abs(methodPlan(scale).duration.length-p.duration.length),m.cycle.length)
 })
}
test('Holds stop the working clock, block the verifier, and survive a round trip',()=>{
 const {x,p,r}=setup(2),j=r.jobs.find(j=>j.key==='torque')
 for(const rec of ['missing','failed']){
  const edit=JSON.parse(JSON.stringify({...p,records:{[j.i]:rec}})),z=solve(x,edit)
  assert.equal(workEnd(z),j.until);assert.equal(stateAt(z,z.total).stopped,true)
  assert.ok(z.physical[rec==='failed'?'hard':'unknown'].length)
  assert.equal(z.history.at(-1).id,j.i)
  assert.throws(()=>rerun(JSON.stringify(sample(z)),z,edit))
 }
 assert.ok(workEnd(r)>j.until)
 assert.throws(()=>verifyRun(x,{...p,records:{0:'verified'}}))
 assert.throws(()=>verifyRun(x,{...p,duration:p.duration.slice(0,16)}))
 assert.throws(()=>rerun(JSON.stringify({...sample(r),plan:p}),r,p),/Locked method/)
})
test('Delay crosses shift, changes exposure window and propagates to handover',()=>{
 const {x,p,r}=setup(6),w=exposureWindows(r.jobs)[0]
 assert.equal(w.unattended,0)
 p.start[w.finish.i]=480
 const next=solve(x,p),v=next.physical.handoffs[0]
 assert.equal(v.unattended,960);assert.ok(v.span>w.span)
 assert.ok(next.total>r.total&&next.failures.includes('Shift handoff · Check density and cooling #1'))
 assert.equal(calendar(480,480,true),480);assert.equal(calendar(480,480),1440)
})
test('Crew capacity controls overlap. Mechanical sources drive receptor levels and dose',()=>{
 const {x,p,r}=setup(1),alone=solve({...x,crews:1},p)
 assert.ok(alone.total>r.total&&alone.wait>r.wait)
 const a=r.jobs.find(j=>j.key==='pile'),b=r.jobs[0]
 assert.ok(instant(r,5,a.start+2)[1]>instant(r,5,b.start+2)[1])
 p.duration[a.i]*=2
 assert.ok(solve(x,p).dose>r.dose)
})
test('Wind follows high work. No hoist screening on a rolling road closure',()=>{
 for(const id of [1,2,3,4,5,6,7,8]){
  const {x,p,r}=setup(id),z=solve({...x,wind:10},p)
  const first=r.jobs.find(j=>j.wind)
  assert.equal(z.stopAt,first?.start??null)
  if(first)assert.equal(workEnd(z),first.from)
  if(id===6){
   assert.equal(z.physical.overreach.length,0)
   assert.ok(z.rows.every(a=>!(5 in a)))
   assert.ok(z.across.every(a=>Number.isFinite(a.score)))
  }
 }
})
test('Model cards and dimensions cover interval, release gate and completion fraction',()=>{
 for(const id of ['Shift handoff','Release record','Completed fraction']){
  const c=cards.find(c=>c.id===id)
  assert.ok(c.description&&c.source&&same(c.left,c.right))
 }
 assert.throws(()=>same('s + m','s'))
})
test('Every method generates finite geometry and changes position mid-task, in both projections',()=>{
 globalThis.window={devicePixelRatio:1}
 try{
 const ctx=new Proxy({measureText:()=>({width:20})},{get:(o,k)=>o[k]??(()=>{})})
 const canvas={clientWidth:840,clientHeight:580,getContext:()=>ctx}
 for(const [i,m] of methods.entries()){
  const {r}=setup(i+1),j=r.jobs.find(j=>j.key===m.focus)
  const draw=(v,plan)=>{
   let hash=0
   const gpu={begin(){},add(pts){for(const p of pts){for(const t of [...p,...p.xyz]){assert.ok(Number.isFinite(t));hash=Math.imul(31,hash)+Math.round(t*100)|0}}},render(){}}
   works(canvas,gpu,r,j.from+j.dur*v,.49,.56,1,plan,false,true)
   return hash
  }
  assert.notEqual(draw(.31,false),draw(.69,false))
  assert.notEqual(draw(.31,true),draw(.31,false))
 }
 }finally{delete globalThis.window}
})
