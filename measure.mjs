import {defaults,plan,solve,targets,worst} from './engine.ts'
import {generate,preset} from './generate.ts'
import {methodPlan,workEnd,stateAt,methods} from './method.ts'
import {story} from './trust.ts'
import assert from 'node:assert/strict'
function run(label,x,p){
 const r=solve(x,p),s=story(r,p),v=s.revision?.result,h=worst(r)
 console.log([label,r.jobs.length,targets[h.i],r.labels[h.j],s.revision?.status,r.total,v?.total,r.physical.pressure.toFixed(1),v?.physical.pressure.toFixed(1),r.derived['Budget estimate'][0],v?.derived['Budget estimate'][0],r.failures.length,v?.failures.length].join('\t'))
 assert.ok(s.refused);assert.equal(s.revision?.status,'Conditional')
 if(p.method){
  assert.equal(stateAt(r,workEnd(r)).active.length,0);assert.equal(r.history.length,r.jobs.length)
  if(x.recipe===1){
   const j=r.jobs.find(j=>j.key===methods[0].focus)
   console.log('RC first rejection',s.refused.slice(0,175),'\nRC first and revision',JSON.stringify(s.first),JSON.stringify(s.fixed))
   const zz=solve({...x,wind:35},p)
   console.log('wind',zz.stopAt,stateAt(zz,workEnd(zz)).current.en)
   const z=solve(x,{...p,records:{[j.i]:'missing'}});console.log('unknown',z.physical.unknown[0],workEnd(z))
   assert.ok(stateAt(z,workEnd(z)).stopped)
  }
 }
}
console.log('case\ttasks\ttarget\tmetric\trevision\tmin-A\tmin-B\tkPa-A\tkPa-B\tJPY-A\tJPY-B\tflags-A\tflags-B')
for(let id=1;id<=8;id++){let {x,p}=generate(preset(id));run(methods[id-1].id,x,methodPlan(x));if(id===1)run('rc-reference',x,p)}
run('urban-baseline',defaults(),plan())
for(let temp of [160,245]){const z=solve({...defaults(true),temp});console.log('PCB',temp,z.derived['Expected yield'][0],z.physical.unmelted)}
