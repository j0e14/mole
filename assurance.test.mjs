import test from 'node:test'
import assert from 'node:assert/strict'
import {checked,same,story,cards,tornado,rank,trace} from './trust.ts'
import {capacity,excavation,fieldSpecs} from './assurance.ts'
import {solve,plan,defaults,instant,preview,motion} from './engine.ts'
import {sample,rerun,canAccept} from './protocol.ts'
import {checkField,header} from './validation.ts'
const x=defaults(),p=plan(),run=patch=>solve({...x,...patch}),r=run({})
const find=(z,id)=>z.physical.audit.find(c=>c.id===id)
test('domains withhold results and widen the edge',()=>{
 for(const k of [{wind:100},{floors:100},{material:999},{mass:undefined},{basis:2},{area:0}])assert.equal(checked({...x,...k},p).result,null)
 assert.equal(checked({...x,wind:34},p).guard.band,.35)
 assert.throws(()=>rerun(JSON.stringify(sample(r)),run({basis:1}),p),/Unknown/)
})
test('dimension contracts catch acceleration plus velocity and every audit rule has a card',()=>{
 assert.throws(()=>same('m s^-2 + m s^-1','m s^-2'))
 assert.throws(()=>same('N m','N'))
 for(const c of run({tag:0,L:8,dig:3,profileB:1,riggers:1}).physical.audit)assert.ok(cards.some(a=>c.id.includes(a.id)&&a.description&&a.source&&a.ok),c.id)
})
test('fixed guide checks a counterfactual, bounded revision and top three',()=>{
 const s=story(r,p);assert.match(s.refused,/Forecast/);assert.ok(s.bad.list[0].delta>0)
 assert.ok(s.revision.conditional&&!canAccept(s.revision))
 assert.ok(s.bad.result.physical.pressure>r.physical.pressure&&r.physical.pressure>s.revision.result.physical.pressure)
 assert.ok(tornado(r,p).every(a=>a.vals.every(Number.isFinite)));assert.equal(tornado(r,p).length,5);assert.equal(rank(r)[0].score,Math.max(...rank(r).map(k=>k.score)))
})
test('capacity drops with radius, rain reduces bearing, inadequate extension and heat hold',()=>{
 assert.ok(capacity(16)<capacity(13));assert.equal(capacity(13),8000)
 const wet=run({outrigger:80,rain:30,plate:.1,wbgt:27})
 assert.ok(wet.physical.wetBearing<r.physical.wetBearing)
 for(const k of ['Extension','Bearing','WBGT hold'])assert.ok(wet.physical.hard.includes(k))
 assert.throws(()=>rerun(JSON.stringify(sample(wet)),wet,p),/WBGT/)
 assert(!run({accl:1,wbgt:27}).physical.heat)
})
test('utility gap, trial pit, shoring and temporal propagation',()=>{
 const a=run({dig:2}),b=run({dig:2,trialPit:1,shore:.2})
 assert.equal(a.physical.pit.gap,0);assert.ok(a.physical.hard.includes('Trial pit required'))
 assert.ok(find(a,'Pipe uncertainty').delta>find(b,'Pipe uncertainty').delta)
 assert.ok(instant(a,3,a.total)[3]>instant(b,3,b.total)[3]);assert.ok(instant(a,0,a.total)[3]>instant(r,0,r.total)[3])
 assert.equal(excavation({...x,dig:2,digX:6}).gap,3)
})
test('angle, lean, riggers, turning, concrete and footpath',()=>{
 const a=run({sling:25,wireLimit:5,riggers:1,absence:1,truckR:15,concrete:91})
 assert.ok(find(a,'Sling').value>find(r,'Sling').value)
 assert.notEqual(motion(a,preview(a)).tilt,motion(r,preview(r)).tilt)
 for(const k of ['Riggers','Sling','Truck turn','Concrete window','Slew × footpath'])assert.ok(a.failures.includes(k),k)
 assert(!run({isolate:1}).failures.includes('Slew × footpath'))
 const multi=run({siteW:100,siteD:100,cranes:2,riggers:1})
 assert(multi.physical.hard.includes('Riggers'))
})
test('clock windows, quiet profiles and weekday agreement',()=>{
 const a=run({profileA:1,restDay:1})
 assert.ok(find(a,'School route').value>0)
 assert.ok(a.physical.hard.includes('Work agreement'))
 assert.ok(a.limits[0][1]<r.limits[0][1]);assert.equal(a.limits[5][1],r.limits[5][1])
 assert(!find(run({clock:10,profileA:1,schoolPM:20}),'School route'))
 assert.ok(run({profileA:2}).limits[0][0]<a.limits[0][0])
})
test('CSV prediction minus observation at active minute',()=>{
 const minute=preview(r)
 const v=instant(r,5,minute)[1]
 assert.equal(checkField(r,header+'\nA,Site boundary,'+minute+',Noise,dB,'+(v-2)+',1,holdout').stats[0].MAE,2)
})
import {verdict} from './domain.ts'
test('unknown overrides acceptance and all four decisions remain distinct',()=>{
 assert.deepEqual([[['missing'],[],[]],[[],['hard'],[]],[[],[],['estimated']],[[],[],[]]].map(a=>verdict(...a)),['Unknown','Rejected','Conditional','Accepted'])
})
