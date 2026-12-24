import {generate,preset,packSite} from './generate.ts'
import {solve,worst,targets} from './engine.ts'
import {story} from './trust.ts'
import fs from 'node:fs'
for(let i=1;i<=8;i++){let {x,p}=generate(preset(i));let r=solve(x,p);let z=story(r,p),w=worst(r);console.log(i,r.total,r.failures.length,targets[w.i],r.labels[w.j],z.revision?.result.failures.length,z.blocked.slice(0,130));fs.writeFileSync('samples/plan-'+i+'.json',JSON.stringify(packSite(x,p)))}
