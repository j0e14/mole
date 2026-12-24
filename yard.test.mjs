import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults,solve,plan,preview,instant,motion} from './engine.ts'
import {yardTrial,restore,hookTrace,rig,settings,siteDiff,analyze} from './operations.ts'
import {encode,decode} from './exchange.ts'
import {liftPlan,trolley,travelSeconds,yardOutside} from './yard.ts'
import {put} from './terrain.ts'
import {sample,rerun,evaluate,validate} from './protocol.ts'
import {groundAt} from './dynamics.ts'
const x=defaults(),p=plan(),c=settings()
const a=solve(x,p),data={x,p,c,t:65,note:'',cloud:[]}
const moved=yardTrial(data,settings({yardX:-8})),b=solve(moved.x,p)
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b)
test('new yard drives the same hook coordinates in the trace, timed rig, and main motion',()=>{
 for(const z of [a,b]){
  const unload=hookTrace(z,false),transfer=hookTrace(z,true)
  for(const [u,v] of [unload.at(-1),transfer[0]]){near(u,z.x.yardX);near(v,z.x.yardZ)}
  const t=preview(z),s=rig(z,t)[0],m=motion(z,t)
  assert.ok(s.loaded);near(m.mx,s.hook[0]);near(m.mz,s.hook[1])
  near(m.mx,transfer[40][0]);near(m.mz,transfer[40][1])
 }
 assert.notDeepEqual(a.physical.legs[0],b.physical.legs[0])
 assert.notEqual(a.derived['Peak sway'][0],b.derived['Peak sway'][0])
})
test('same weight and bearing pressure, different stress at pipe, fall reach and new conflicts',()=>{
 near(a.physical.pressure,b.physical.pressure)
 near(a.rows[3][6],85.30172307692307);near(b.rows[3][6],52.80582857142856)
 assert.ok(a.rows[3][6]>a.limits[3][6]&&b.rows[3][6]<b.limits[3][6])
 assert.ok(b.physical.reach>a.physical.reach)
 assert.ok(instant(a,3,preview(a))[6]>instant(b,3,preview(b))[6])
 near(groundAt(b.physical,-8,3,1,1,0)[2],b.physical.pressure)
 const diff=siteDiff(analyze(a,c).flags,analyze(b,moved.c).flags)
 assert.ok(diff.cleared.length+diff.added.length>0)
})
test('old board placement migrates from settings and survives compressed sharing',()=>{
 const old=structuredClone(moved);for(const k of ['yardX','yardZ','yardW','yardD'])delete old.x[k]
 assert.deepEqual(decode(encode(restore(old))),moved)
 assert.equal(data.x.yardX,-4)
 assert.equal(liftPlan(decode(encode(moved)).x).radius,b.physical.route.radius)
})
test('too far, insufficient mast clearance and slew limits block the plan and AI adoption',()=>{
 for(const [change,issue] of [[{yardX:-14,siteW:50},'C1 radius exceeded'],[{yardX:5,yardZ:4},'C1 mast clearance'],[{yardX:1,yardZ:8,slew:1},'C1 slew restriction']]){
  const z=solve({...x,...change})
  assert.ok(z.failures.includes(issue),issue)
  assert.ok(evaluate(z,z).includes(issue))
  assert.throws(()=>rerun(JSON.stringify(sample(z)),z,p))
  assert.ok(z.physical.route.arm<=17)
 }
 const payload=sample(a);payload.changes=[{key:'yardX',unit:'m',value:0}]
 assert.throws(()=>validate(JSON.stringify(payload),a,p),/Locked/)
})
test('concave lot with four inside corners still catches an intruding notch',()=>{
 const lot=put(x,'lot',[[-15,-15],[15,-15],[15,15],[-3.7,15],[-3.7,2],[-4.3,2],[-4.3,15],[-15,15]])
 assert.equal(yardOutside(lot),true)
 assert.equal(yardOutside({...lot,yardX:4}),false)
})
test('angular and radial speed bound and minimum hoist slots constrain an imported short task',()=>{
 const short=plan();short.duration[4]=1
 const r=solve(moved.x,short),s=solve(x,short)
 assert.equal(r.jobs[4].dur,5);assert.equal(s.jobs[4].dur,4)
 for(const transfer of [false,true]){
  const leg=liftPlan(r.x).legs[+transfer],seconds=travelSeconds(r.x,transfer)
  let prev=trolley(leg,0)
  for(let i=1;i<=600;i++){
   const next=trolley(leg,i/600)
   assert.ok(Math.hypot(next.x-prev.x,next.z-prev.z)*600/seconds<=x.speed+.0001)
   prev=next
  }
 }
})
