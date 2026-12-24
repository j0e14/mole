import {solve,defaults,plan,worst,targets,activity} from './engine.ts'
import {sample,rerun} from './protocol.ts'
import {mesh} from './scene.ts'
const run=(x={})=>solve({...defaults(),...x}),r=run()
console.log('Pipe',r.rows[3],r.limits[3],'Boundary',r.rows[5],'Worst',worst(r))
console.log('Reach',r.physical.reach,'distances',r.limits.map(a=>a[5]),r.failures)
for(const wind of [9.9,10,30,35]){const a=run({wind,rain:30});console.log(wind,a.total,a.stopAt,a.failures.filter(k=>/wind|secure/i.test(k)))}
for(const night of [0,1]){
 const a=run({night})
 console.log('night',night,[.1,.5,1].map(n=>mesh(a).filter(k=>k[3]*n>=1).length),[0,60,100].map(t=>mesh(a).filter(k=>k[3]*activity(a.jobs,t)>=1).length))
}
for(const temp of [149,150,151,160,216,217,245]){
 const z=solve({...defaults(true),temp})
 console.log(temp,z.x.temp,z.physical.stress,z.physical.warp,z.derived['Expected yield'][0])
}
for(const a of [r,run({material:1})]){
 const v=rerun(JSON.stringify(sample(a)),a,plan())
 console.log('AI',a.physical.use,v.result.physical.use,v.sensitive,v.conditional,v.overload,a.failures.length,v.result.failures.length)
}
