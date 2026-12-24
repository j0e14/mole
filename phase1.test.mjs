import {test} from 'node:test'
import assert from 'node:assert/strict'
import {solve,defaults,phase,plan,instant,targets,activity,running,worst,motion,preview} from './engine.ts'
import {mesh} from './scene.ts'
import {rerun,sample,canAccept} from './protocol.ts'
import {towerX,receptorDistance} from './envelope.ts'
import {explain} from './inspect.ts'
const run=(x={})=>solve({...defaults(),...x}),base=run()
const pcb=temp=>solve({...defaults(true),temp})
test('Pipe excludes airborne channels from limits, estimates, alerts and playback',()=>{
 const r=base
 assert.deepEqual(Object.keys(r.rows[3]),['0','3','4','5','6'])
 for(const j of [1,2]){
 assert.equal(instant(r,3,60)[j],null)
 assert.equal(r.limits[3][j],undefined)
 assert(!r.failures.includes(targets[3]+' / '+r.labels[j]))
 }
 assert.deepEqual(Object.keys(r.rows[5]),['0','1'])
 assert.equal(r.limits[5][1],75)
 assert(Number.isFinite(worst(r).ratio))
 for(const i of [3,5])r.rows[i].forEach((_,j)=>assert.doesNotMatch(explain(r,i,j,true).join(' '),/NaN|undefined|Infinity/))
})
test('Full sweep crosses site, road and pedestrian zone independently of cargo reach',()=>{
 for(const target of [5,2,4])assert(base.physical.overreach.some(s=>s.endsWith(targets[target])))
 assert.equal(towerX(base.x,0),5)
 assert.equal(towerX(base.x,1),9)
 assert.equal(run({siteW:100,siteD:100}).physical.overreach.length,0)
 assert(base.limits[4][5]>base.rows[4][5])
 assert(base.limits[2][5]<base.rows[2][5])
})
test('Loaded path clearance uses line segments, buffers and mapped locations',()=>{
 assert.equal(receptorDistance([[0,0,6,0]],2,3),3)
 const m=motion(base,preview(base))
 const r=run({mapped:1,personX:m.mx,personZ:m.mz})
 assert.equal(r.limits[4][5],0)
 assert(r.failures.includes('Pedestrian zone / Fall reach'))
 assert(Number.isFinite(worst(r).ratio))
})
test('Wind at 10 stops exposed work and prevents handover, second warning strictly above 30',()=>{
 assert.equal(run({wind:9.9}).stopAt,null)
 for(const wind of [10,30,30.1,35]){
 const r=run({wind,rain:30})
 assert(r.failures.includes('Strong wind stop'))
 assert.equal(r.stopAt,r.jobs[1].start)
 assert(r.jobs[4].windStop&&r.jobs[9].windStop)
 assert(!running(r.jobs[1],r.stopAt))
 assert.equal(phase(r,15,r.total),0)
 assert(r.history.every(step=>step.at<=r.stopAt))
 assert.equal(r.failures.includes('Secure equipment and prevent overturning'),r.x.wind>30)
 assert.throws(()=>rerun(JSON.stringify(sample(r)),r,plan()))
 }
})
test('Noise mesh follows the 5 dB threshold change without changing emitted sound',()=>{
 const n=run({night:1}),day=mesh(base),night=mesh(n)
 assert.equal(n.rows[5][1],base.rows[5][1])
 assert.equal(n.limits[5][1],70)
 assert(day.every((v,i)=>Math.abs(night[i][3]/v[3]-10**.5)<1e-8))
 const count=r=>mesh(r).filter(k=>k[3]*activity(r.jobs,60)>=1).length
 assert(count(n)>count(base))
})
test('Solder cannot qualify below the 217 degree model boundary',()=>{
 for(const t of [160,216]){
 const r=pcb(t)
 assert(r.physical.unmelted)
 assert.equal(r.derived['Expected yield'][0],0)
 assert.throws(()=>rerun(JSON.stringify(sample(r)),r,plan(true)))
 }
 assert(pcb(217).derived['Expected yield'][0]>80)
})
test('FR-4 stress accumulates across Tg with continuous two-slope response',()=>{
 const stress=t=>pcb(t).physical.stress
 const a=stress(149),b=stress(150),c=stress(151)
 assert(a<b&&b<c&&c-b<b-a)
 assert(Math.abs(c-b-(stress(245)-b)/95)<1e-10)
 assert(Math.abs(b-3.54168938)<1e-6)
})
test('Reduced concrete utilization above 100 blocks unconditional acceptance',()=>{
 const r=run({material:1}),v=rerun(JSON.stringify(sample(r)),r,plan())
 assert(v.result.physical.use<r.physical.use&&v.result.physical.use>100)
 assert(v.overload&&v.conditional)
 assert(!canAccept(v))
 assert(!canAccept({...v,conditional:false,sensitive:[]}))
})
