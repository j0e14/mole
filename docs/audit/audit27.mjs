import {solve,defaults} from './engine.ts'
import {geo} from './terrain.ts'
const run=x=>solve({...defaults(),...x})
const config={siteW:96,siteD:80,front:60,depth:46,floors:24,cranes:5,crews:5,spacing:52,sky:150,jib:19}
let z=run(config)
console.log('C1–C5 distance',Math.hypot(45-5,37-4),Math.hypot(45-32,37-4),'required 37','pre',z.physical.team.waves[0],'frame',z.physical.team.groups,'frame duration',z.jobs[9].dur)
for(const jib of [8,19]){
 const r=run({...config,cranes:2,jib})
 console.log('jib',jib,'peak',r.derived['Peak sway'][0],'reach',r.physical.reach,'C2',r.physical.craneStats?.[1])
}
const building=geo({...defaults(),lat:0,lon:0},{features:[{properties:{role:'building'},geometry:{type:'Polygon',coordinates:[[[.00020,.0],[.00022,0],[.00022,-.00004],[.00020,-.00004],[.00020,0]]]}}]})
for(const slew of [0,1]){
 const a=run({...building,slew})
 console.log('restricted',slew,a.physical.overreach,a.physical.buildings)
}
console.log('Wind lock',run({wind:35,rain:30}).stopAt,run({wind:35,rain:30}).total)
