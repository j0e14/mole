import test from 'node:test'
import assert from 'node:assert/strict'
import {solve,defaults,plan,spec,activity} from './engine.ts'
import {canAccept,validate,rerun,packet,sample} from './protocol.ts'
import {screening,barriers} from './dynamics.ts'
const run=x=>solve({...defaults(),...x}),base=run({}),lot={siteW:100,siteD:100,distance:50,soil:3}
function attempt(r,key,value,metric){
 const [n,unit]=run({...r.x,[key]:value}).derived[metric]
 return rerun(JSON.stringify({origin:'external',changes:[{key,value,unit:spec(false)[key][1]}],prediction:{metric,value:n,unit}}),r,plan())
}
for(const [reason,x,k,bad,better,metric] of [
 ['Overturning moment',{offset:.4},'offset',.6,.35,'Tip utilization'],
 ['Sliding',{material:2,wind:9,face:90,offset:0},'tiers',3,5,'Slide ratio']
]){
 test(reason+' worsening refused, remaining excess conditional',()=>{
  const r=run({...lot,...x})
  assert.throws(()=>attempt(r,k,bad,metric),new RegExp(reason))
  const v=attempt(r,k,better,metric)
  assert.ok(v.conditional&&v.residual.includes(reason))
  assert.equal(canAccept({...v,conditional:false,sensitive:[]}),false)
 })
}
test('Slew flags alone block unconditional acceptance',()=>{
 const v=attempt(base,'area',12,'Contact pressure')
 assert(v.conditional&&v.residual.some(s=>s.startsWith('Overreach')))
 assert.equal(canAccept({...v,conditional:false,sensitive:[]}),false)
})
test('Reject scope and unchanged response forecasts before acceptance',()=>{
 for(const metric of ['Total mass','Total volume','Weight','Site area','Unit mass','Frame pressure']){
 const a=sample(base),[value,unit]=base.derived[metric]
 assert.throws(()=>validate(JSON.stringify({...a,prediction:{metric,value,unit}}),base,plan()),/response metric/)
 assert(!packet(base,plan()).predictionMetrics.includes(metric))
 }
 assert.throws(()=>attempt(base,'wall',1,'Contact pressure'),/Unchanged/)
})
test('Boundary sees coincident wall, interior and gate do not',()=>{
 const s=run({wall:2})
 assert(s.rows[5][1]<run({wall:1}).rows[5][1]&&run({wall:1}).rows[5][1]<base.rows[5][1])
 for(const [x,z] of [[0,11],[-13,9]])assert.equal(screening(s.x,barriers(s.x),x,z,1.5,5).sound,1)
})
test('RC threshold has an additive dB offset at both times',()=>{
 const day=base.limits[1][1],night=run({night:1}).limits[1][1]
 assert(Math.abs(day-76.9382)<1e-4)
 assert.equal(day-night,5)
 assert.equal(base.limits[5][1],75)
})
test('Single machines ignore spare crews, incomplete lift waves use actual count',()=>{
 const a=run({crews:1}),b=run({crews:6})
 assert.equal(a.jobs[3].power,b.jobs[3].power)
 assert(b.peak>a.peak)
 const z=run({...lot,crews:4,cranes:4,qty:10,batch:2}),j=z.jobs[4]
 assert.deepEqual(z.physical.team.waves.map(w=>w.length),[4,1])
 assert.equal(activity([j],j.start+.2*j.dur),4*activity([j],j.start+.8*j.dur))
 assert(Math.abs(j.energy-j.dur*j.power*5/8)<1e-8)
})
test('Moved mast flagged after excavation even when footprint fits',()=>{
 const z=run({front:24})
 assert(z.physical.mastOutside&&!base.physical.mastOutside)
 assert(z.failures.includes('Moved mast outside site'))
})
