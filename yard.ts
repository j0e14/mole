import type {Design} from './engine.ts'
import {bounds} from './site.ts'
import {points} from './terrain.ts'

export const yardDefaults={yardX:-4,yardZ:3,yardW:6,yardD:4}
export function yard(x:Design){
 const {yardX=-4,yardZ=3,yardW=6,yardD=4}=x
 return {yardX,yardZ,yardW,yardD}
}
export const sectorStart=2.55,sectorEnd=4.71
export const jib=17
const tau=Math.PI*2
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export function liftPlan(x:Design){
 const {yardX:a,yardZ:b}=yard(x),gate=Math.min(9,bounds(x).Z-2)
 const radius=Math.hypot(a-5,b-4)
 const angle=(Math.atan2(b-4,a-5)+tau)%tau
 const pick=Math.atan2(gate-4,-12),reach=Math.hypot(12,gate-4)
 const blocked=radius>jib+1e-8||radius<1.5||!!x.slew&&(angle<sectorStart||angle>sectorEnd)
 // Outside the envelope we only render the closest mechanical limit, never an extended jib.
 const yaw=x.slew?Math.max(sectorStart,Math.min(sectorEnd,angle)):angle
 const arm=Math.max(1.5,Math.min(jib,radius))
 const leg=(transfer:boolean)=>{
  const from=transfer?yaw:pick,to=transfer?sectorEnd:yaw
  const start=transfer?arm:reach,end=transfer?11:arm
  const turn=wrap(to-from)
  let length=0
  for(let i=0;i<64;i++)length+=Math.hypot(end-start,turn*(start+(i+.5)/64*(end-start)))/64
  return {from,turn,start,end,length}
 }
 return {radius,angle,blocked,arm,yaw,legs:[leg(false),leg(true)]}
}
export function trolley(leg:ReturnType<typeof liftPlan>['legs'][number],u:number){
 const s=(1-Math.cos(Math.PI*Math.max(0,Math.min(1,u))))/2
 const theta=leg.from+leg.turn*s,arm=leg.start+(leg.end-leg.start)*s
 return {theta,arm,x:arm*Math.cos(theta),z:arm*Math.sin(theta)}
}
export function yardOutside(x:Design){
 const {yardX:u,yardZ:v,yardW:w,yardD:d}=yard(x),{X,Z}=bounds(x),poly=points(x,'lot')
 if(poly.length<3)return Math.abs(u)+w/2>X||Math.abs(v)+d/2>Z
 // Corners alone miss a concave notch. Check for a boundary segment inside the rectangle.
 for(const [i,[a,b]] of poly.entries()){
  const [c,e]=poly[(i+1)%poly.length]
  let lo=0,hi=1
  for(const [start,delta,center,half] of [[a,c-a,u,w/2],[b,e-b,v,d/2]]){
   if(Math.abs(delta)<1e-9){if(Math.abs(start-center)>=half-1e-8)hi=-1;continue}
   const mid=(center-start)/delta,r=(half-1e-8)/Math.abs(delta)
   lo=Math.max(lo,mid-r);hi=Math.min(hi,mid+r)
  }
  if(lo<hi)return true
 }
 let inside=false
 poly.forEach(([a,b],i)=>{
  const [c,e]=poly[(i+1)%poly.length]
  if((b>v)!==(e>v)&&u<a+(v-b)*(c-a)/(e-b))inside=!inside
 })
 return !inside
}
export function yardIssues(x:Design,route=liftPlan(x)){
 const flags:string[]=[]
 if(yardOutside(x))flags.push('Stock outside lot')
 if(route.radius>jib+1e-8)flags.push('C1 radius exceeded')
 if(route.radius<1.5)flags.push('C1 mast clearance')
 if(x.slew&&(route.angle<sectorStart||route.angle>sectorEnd))flags.push('C1 slew restriction')
 return flags
}
// Bound the cosine-eased trolley speed using the outer radius, including radial motion.
export function travelSeconds(x:Design,transfer:boolean){
 const leg=liftPlan(x).legs[+transfer]
 const gradient=Math.hypot(leg.end-leg.start,Math.max(leg.start,leg.end)*leg.turn)
 return Math.ceil(120*Math.max(4,Math.PI*gradient/(2*x.speed)))/120
}
