import {solve,defaults,plan,spec} from './engine.ts'
import {sample,rerun} from './protocol.ts'
const run=x=>solve({...defaults(),...x})
const round=v=>+v.toFixed(5)
const print=(k,...values)=>console.log(k,...values.map(n=>typeof n==='number'?round(n):n))
for(const crews of [1,2,6]){
 const r=run({crews})
 print('crews / pile power / pile dB / overall peak',crews,r.jobs[3].power,r.jobs[3].noise,r.peak)
}
for(const wall of [0,1,2]) print('wall / boundary dB',wall,run({wall}).rows[5][1])
for(const night of [0,1]) print('night / RC limit dB',night,run({night}).limits[1][1])
for(const front of [14,24])print('front / mast X / site half-width / shifted mast flag',front,5+Math.max(0,front/2-3),run({front}).x.siteW/2,run({front}).failures.filter(s=>s.includes('mast')).length)
for(const [k,params,key,value] of [
 ['tip',{offset:.4,siteW:100,siteD:100,distance:50,soil:3},'offset',.6],
 ['slide',{material:2,wind:9,face:90,offset:0,siteW:100,siteD:100,distance:50,soil:3},'tiers',3],
 ['scope',{},'area',12],['slew',{},'area',12]
]){
 const a=run(params),b=run({...params,[key]:value})
 const proposal={origin:'external',changes:[{key,value,unit:spec(false)[key][1]}],prediction:k==='scope'?{metric:'Total mass',value:a.derived['Total mass'][0],unit:'kg'}:{metric:k==='tip'?'Tip utilization':k==='slide'?'Slide ratio':'Contact pressure',value:k==='tip'?b.physical.ratio*100:k==='slide'?b.physical.wind/b.physical.friction:b.physical.pressure,unit:k==='tip'?'%':k==='slide'?'×':'kPa'}}
 print(k,'tip %',a.physical.ratio*100,b.physical.ratio*100,'slide %',... [a,b].map(r=>100*r.physical.wind/r.physical.friction))
 try{const v=rerun(JSON.stringify(proposal),a,plan());print(k,'rerun',v.conditional?'conditional':'unconditional','error',v.error)}catch(e){print(k,String(e).slice(0,180))}
}
for(const x of [{},{cranes:4,crews:4,jib:19,siteW:96,siteD:80,front:60,depth:46,floors:24,spacing:52,sky:150}]){
 const a=run(x)
 try{const v=rerun(JSON.stringify(sample(a)),a,plan())
 for(const r of [a,v.result]) print('sample noise / pipe vibration / duration / flags',r.rows[0][1],r.rows[3][0],r.total,r.failures.length)
 }catch(e){print('sample',String(e).slice(0,190))}
}
