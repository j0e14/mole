import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,verifyCatalog,library} from './catalog.ts'
import {generate,preset,randomSite,packSite,unpackSite} from './generate.ts'
import {solve,worst,phase,frameProgress,instant,defaults} from './engine.ts'
import {rerun,rejectedSample,sample,canAccept} from './protocol.ts'
import {checked} from './trust.ts'
import {geo} from './terrain.ts'
import fs from 'node:fs'
for(const [i,t] of catalog.entries()){
 test(t.name+' · one scheduler, full completion, same verifier, portable project and GeoJSON',()=>{
 const {x,p}=generate(preset(i+1))
 const r=solve(x,p)
 assert.equal(r.stopAt,null);assert.ok(Number.isFinite(worst(r).ratio));assert.equal(r.history.length,16)
 for(const j of r.jobs){
  assert.equal(phase(r,j.i,r.total),1)
  assert.equal(j.name,t.sequence[j.i])
  assert.equal(j.resource,library[j.name].equipment)
 }
 assert.throws(()=>rerun(JSON.stringify(rejectedSample(r)),r,p),/Forecast/)
 const v=rerun(JSON.stringify(sample(r)),r,p)
 assert(v.conditional&&!canAccept(v));assert.equal(v.status,'Conditional')
 assert(v.result.physical.pressure<r.physical.pressure)
 assert(v.result.derived['Emissions estimate'][0]>r.derived['Emissions estimate'][0])
 p.duration[8]+=3
 const loaded=unpackSite(JSON.parse(JSON.stringify(packSite(x,p))))
 assert.deepEqual(loaded,{x,p})
 assert.deepEqual(solve(loaded.x,loaded.p).rows,solve(x,p).rows)
 const g=geo(x,JSON.parse(fs.readFileSync('./samples/site.geojson','utf8')))
 assert.equal(g.recipe,x.recipe);assert.ok(g.lotN)
 assert.equal(solve(g,p).jobs[9].name,t.sequence[9])
 })
}
test('different dimensions, land and district change resources, outputs and threshold',()=>{
 const home=preset(1),small=generate(home),large=generate({...home,front:42,depth:22,siteW:74,siteD:40,shape:2,environment:2})
 const a=solve(small.x,small.p),b=solve(large.x,large.p)
 assert.ok(b.x.cranes>a.x.cranes&&b.total>a.total)
 assert.ok(b.limits[1][0]<a.limits[1][0]&&b.physical.land.area<74*40)
 assert.notDeepEqual(a.rows,b.rows)
})
test('repeatable random case and denied template tampering',()=>{
 const s=generate(randomSite(14671)),t=generate(randomSite(14671))
 assert.deepEqual(s,t);assert.notDeepEqual(s,generate(randomSite(14672)))
 const a=solve(s.x,s.p)
 assert.equal(a.seed,14671)
 assert.throws(()=>rerun(JSON.stringify(rejectedSample(a)),a,s.p),/Forecast/)
 let z=structuredClone(packSite(s.x,s.p));z.template.sequence[0]='?'
 assert.throws(()=>unpackSite(z));assert.throws(()=>verifyCatalog([z.template]))
 z=structuredClone(packSite(s.x,s.p));delete z.design.wind;assert.throws(()=>unpackSite(z),/Missing/)
})
test('demolition reduces load, rejects missing survey; tunnel requires review',()=>{
 const d=generate(preset(7)),r=solve(d.x,d.p)
 assert.equal(frameProgress(r,0),1);assert.equal(frameProgress(r,r.total),0)
 assert.ok(instant(r,3,0)[6]>instant(r,3,r.total)[6])
 assert.equal(checked({...d.x,surveyed:0},d.p).status,'Unknown')
 const t=generate(preset(8))
 assert.ok(solve(t.x,t.p).failures.includes('Groundwater review'))
})
test('invalid raw data cannot be washed through legacy solver defaults and a valid AI change',()=>{
 const x=defaults(),r=solve({...x,wind:100})
 assert.throws(()=>rerun(JSON.stringify(sample(r)),r,{order:[]}),/Unknown/)
})
test('revision remains usable with an existing barrier and preserves the number of crews',()=>{
 const {x,p}=generate(preset(5)),r=solve({...x,wall:1},p)
 const v=rerun(JSON.stringify(sample(r)),r,p)
 assert.equal(v.result.x.crews,x.crews)
})
