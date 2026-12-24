import {defaults,plan,check,inputs,type Design,type Plan} from './engine.ts'
import {catalog,recipe,library} from './catalog.ts'
import {put} from './terrain.ts'
import {domain} from './domain.ts'
import {restore} from './operations.ts'
export function preset(id:number,seed=42){
 const t=catalog[id-1]
 if(!t)throw Error('Unknown template')
 return {recipe:id,variant:seed,environment:t.context,season:0,shape:0,...t.scale,wind:4,rain:0,night:Number(t.form==='road')}
}
export function randomSite(seed:number){
 let n=seed
 const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
 const d=preset(1+Math.floor(rand()*catalog.length),seed)
 d.shape=Math.floor(rand()*3);d.season=Math.floor(rand()*4);d.environment=Math.floor(rand()*4)
 d.front=Math.round(d.front*(.8+.42*rand())*10)/10;d.siteW=Math.max(d.siteW,Math.ceil(d.front+10))
 d.wind=Math.floor(rand()*18)/2;d.rain=Math.floor(rand()*15)
 return d
}
export function generate(d:Design){
 const t=recipe(d),x:Design={...defaults(),...d}
 if(!t)throw Error('Unknown template')
 for(const k of Object.keys(d)){
  if(!Object.hasOwn(inputs,k))throw Error('Unknown key '+k)
 }
 const ctx=x.environment,sz=x.front*x.depth
 Object.assign(x,{structure:t.structure,material:t.materials[0],usage:t.form==='truss'?2:t.structure===0?0:1,
  storey:t.form==='truss'?5:3.2,trialPit:1,witness:1,
  cranes:sz>=500||x.floors>12?2:1,crews:sz>=500?3:2,
  qty:Math.min(75,Math.max(6,Math.round(24*Math.sqrt(sz/140)))),clock:x.night?20:8,
  wbgt:[20,22,18,10][x.season],roadTemp:[19,45,24,5][x.season],
  density:[100,80,95,45][ctx],roadWidth:[5,12,6,5][ctx],profileA:ctx===2?1:0,profileB:ctx===2?2:0,
  mapped:1,houseX:-x.siteW/2-[7,18,9,14][ctx],houseZ:(x.variant%11)-5,rcX:4+x.variant%6,rcZ:-x.siteD/2-[8,14,7,12][ctx],
  personX:x.siteW/2+1,personZ:x.siteD/2,apron:ctx===1?6:10})
 const a=x.siteW/2,b=x.siteD/2
 const lot=x.shape===2?put(x,'lot',[[-a,-b],[a,-b],[a,b*.55],[a*.72,b*.55],[a*.72,b],[-a,b]]):x.shape===1?put(x,'lot',[[-a*.86,-b],[a,-b],[a*.9,b],[-a,b]]):x
 const p=plan()
 p.duration=t.sequence.map((k,i)=>Math.min(720,Math.max(1,Math.round(p.duration[i]*library[k].time*(i===6?1+x.dig/5:1)*(i===9?1+x.front/100:1)))))
 if(domain(lot).issues.length)throw Error(domain(lot).issues.join('/'))
 return {x:lot,p}
}
export function packSite(x:Design,p:Plan){
 return {schema:'Strata/site/1',template:recipe(x),design:x,plan:p}
}
export function unpackSite(raw:any){
 if(!raw||raw.schema!=='Strata/site/1'||!raw.design||!recipe(raw.design)||JSON.stringify(raw.template)!==JSON.stringify(recipe(raw.design)))throw Error('Template mismatch')
 check(raw.plan,false)
 const issues=domain(raw.design).issues
 if(issues.length)throw Error(issues.join(' · '))
 const data=restore({x:raw.design,p:raw.plan,c:{yardX:raw.design.yardX,yardZ:raw.design.yardZ,yardW:raw.design.yardW,yardD:raw.design.yardD},t:0,note:'',cloud:[]})
 return {x:data.x,p:data.p}
}
