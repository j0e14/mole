import {test} from 'node:test'
import assert from 'node:assert/strict'
import {solve,defaults,plan,preview,instant,motion} from './engine.ts'
import {front,scenario,progress,trace} from './field.ts'
import {paint,home} from './scene.ts'
const p=plan(),r=solve(defaults(),p)
test('All sixteen work fronts follow scheduled progress, including simultaneous tasks',()=>{
 const v=progress(r,preview(r),true)
 assert.deepEqual(v.current.map(j=>j.i),[3,4])
 assert.equal(progress(r,r.total,true).finished,16)
 assert.equal(progress(r,r.total,true).done,1)
 globalThis.devicePixelRatio=1
 const ctx=new Proxy({measureText:()=>({width:60})},{get:(o,k)=>o[k]??((...a)=>assert.ok(a.every(x=>typeof x!=='number'||Number.isFinite(x))))})
 for(const j of r.jobs){
  const t=j.start+.52*j.dur
  assert.ok(front(r,motion(r,t),j.i).every(Number.isFinite))
  paint({clientWidth:390,clientHeight:477,getContext:()=>ctx},r,t,0,{...home(),focus:7,task:j.i},3,true)
 }
})
test('Pipe trace links to a real overlap and retains residual flags after isolation',()=>{
 const before=trace(r,3,0),z=scenario(r,p,[0]),after=trace(z,3,0)
 assert.equal(before.peak,instant(r,3,before.at)[0])
 assert.deepEqual(before.active,[3,4])
 assert.ok(before.first<before.at&&before.over>60&&after.over===0)
 assert.ok(z.failures.length&&z.derived['Budget estimate'][0]>r.derived['Budget estimate'][0])
 assert.throws(()=>trace(r,3,1))
})
test('Doubling area changes stress and pipe response while preserving material scope',()=>{
 const z=scenario(r,p,[2]),v=trace(z,3,6)
 assert.equal(v.peak*2,trace(r,3,6).peak)
 assert.equal(z.derived['Pipe ovality'][0]*2,r.derived['Pipe ovality'][0])
 assert.equal(z.derived['Total mass'][0],r.derived['Total mass'][0])
 assert.equal(r.x.area,6)
})
test('The field clock excludes overnight closure and respects wind shutdown for both plans',()=>{
 const x={...defaults(),hours:1},s=solve(x,p),a=trace(s,5,1)
 assert.ok(a.points.every(q=>q.t%1440<60))
 assert.ok(a.over<=a.total)
 assert.ok(trace(scenario(s,p,[1]),5,1).over<a.over)
 for(const z of [solve({...x,wind:35},p),scenario(solve({...x,wind:35},p),p,[1,3])]){
  const t=trace(z,5,1)
  assert.equal(t.end,z.stopAt)
  assert.ok(t.points.every(point=>point.t<z.stopAt))
  assert.equal(progress(z,z.stopAt,true).stop,true)
 }
})
