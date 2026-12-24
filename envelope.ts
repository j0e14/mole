import {liftPlan,trolley,sectorStart,sectorEnd} from './yard.ts'
import {auxSupport} from './dynamics.ts'
import type {Design} from './engine.ts'
import {points} from './terrain.ts'
export {towerX} from './site.ts'
import {bounds,fleet,towerX} from './site.ts'
import {roads} from './site.ts'
type P=[number,number]
type Segment=[number,number,number,number]
export function segments(path:P[],loop=false):Segment[]{
 return path.slice(loop?0:1).map((p,i)=>[...path[loop?(i+path.length-1)%path.length:i],...p])
}
function closest(a:number,b:number,[u,v,x,y]:number[]):P{
 const dx=x-u,dy=y-v,s=Math.max(0,Math.min(1,((a-u)*dx+(b-v)*dy)/(dx*dx+dy*dy||1)))
 return [u+s*dx,v+s*dy]
}
export function distance(a:number,b:number,line:number[]){
 const [x,z]=closest(a,b,line)
 return Math.hypot(a-x,b-z)
}
export function gap(s:number[],t:number[]){
 const [a,b,c,d]=s,[e,f,g,h]=t
 const det=(c-a)*(h-f)-(d-b)*(g-e)
 if(det){
 const u=((e-a)*(h-f)-(f-b)*(g-e))/det,v=((e-a)*(d-b)-(f-b)*(c-a))/det
 if(u>=0&&u<=1&&v>=0&&v<=1)return 0
 }
 return Math.min(distance(a,b,t),distance(c,d,t),distance(e,f,s),distance(g,h,s))
}
function edges(x:Design){
 const {X,Z}=bounds(x),lot=points(x,'lot')
 return segments(lot.length>=3?lot:[[-X,-Z],[X,-Z],[X,Z],[-X,Z]],true)
}
export function boundary(x:Design){
 return edges(x).map(s=>closest(0,0,s)).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0]
}
export function cargoPose(transfer:boolean,u:number,path:number[][],route:ReturnType<typeof liftPlan>){
 const {theta,arm}=trolley(route.legs[+transfer],u)
 const tick=u*(path.length-1),i=Math.floor(tick)
 const [dx,dz,up]=u>0&&u<1?path[i].map((v,j)=>v+(path[i+1][j]-v)*(tick-i)):[0,0,0]
 return {theta,arm,dx,dz,up,x:5+arm*Math.cos(theta)+dx,z:4+arm*Math.sin(theta)+dz}
}
export function auxPose(t:{a:number,b:number,radius:number},f:number,path?:number[][]){
 const u=Math.max(0,Math.min(1,f<=.7?f/.7:(1-f)/.3))
 const hook=auxSupport(t,u)
 const tick=u*((path?.length||1)-1),i=Math.floor(tick)
 const [dx,dz,up]=path&&f<=.7?path[i].map((v,j)=>v+((path[i+1]?.[j]??v)-v)*(tick-i)):[0,0,0]
 return {...hook,x:t.a+hook.x+dx,z:t.b+hook.z+dz,up,swing:Math.hypot(dx,dz)}
}
export const frameYaw=(u:number)=>2.55+1.55*Math.sin(Math.PI*u)**2
export {sectorStart,sectorEnd}
export function contains(polygon:Segment[],x:number,z:number){
 let inside=false
 for(const [a,b,c,d] of polygon)
  if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
 return inside
}
// Outer tangent chords enclose the entire commanded arc. The convex hull of
// the two end sectors includes every intermediate location along the rail.
export function sector(a:number,end:number,z:number,back=false):P[]{
 const n=96,d=(sectorEnd-sectorStart)/n,r=(back?7:17)/Math.cos(d/2)
 const pts:P[]=[]
 for(const x of [a,end]){
  pts.push([x,z])
  for(let j=0;j<=n;j++){
   const v=sectorStart+d*j+(back?Math.PI:0)
   pts.push([x+r*Math.cos(v),z+r*Math.sin(v)])
  }
 }
 pts.sort(([x,y],[u,v])=>x-u||y-v)
 function chain(ps:P[]){
  const result:P[]=[]
  for(const p of ps){
   while(result.length>=2){
    const [x,y]=result.at(-2)!,[u,v]=result.at(-1)!
    if((u-x)*(p[1]-y)>(v-y)*(p[0]-x))break
    result.pop()
   }
   result.push(p)
  }
  result.pop()
  return result
 }
 return [...chain(pts),...chain(pts.reverse())]
}
function polygonGap(path:Segment[],polygon:Segment[]){
 if(!path.length)return Infinity
 let best=Infinity
 for(const s of path){
  if(contains(polygon,s[0],s[1]))return 0
  for(const t of polygon){
   if(Math.max(s[0],s[2])+best<Math.min(t[0],t[2])||Math.min(s[0],s[2])-best>Math.max(t[0],t[2])||
    Math.max(s[1],s[3])+best<Math.min(t[1],t[3])||Math.min(s[1],s[3])-best>Math.max(t[1],t[3]))continue
   best=Math.min(best,gap(s,t))
   if(best<1e-9)return 0
  }
 }
 return best
}
export function corridor(x:Design,q:any,pts:number[][]){
 const {towers,waves}=fleet(x),lines=roads(x),boundsEdges=edges(x)
 const [px,pz]=pts[4],flags:string[]=[],path:Segment[]=[]
 const endX=towerX(x,1)
 const polygons=Array.from({length:x.meshCount||0},(_,id)=>{
  const key='mesh'+id
  return segments(Array.from({length:x[key+'N']},(_,i)=>[x[key+'p'+i+'X'],x[key+'p'+i+'Z']]),true)
 })
 const buildings=polygons.map((_,i)=>({id:'Geo '+(i+1),gap:Infinity,reach:0,crane:0}))
 const paths:Segment[][]=[]
 for(const c of towers){
 const {id,a,b,radius}=c,axis=[a,b,id?a:endX,b]
 const prefix='Overreach (restrict slew) · C'+(id+1)+' / '
 const zones=!id&&x.slew?[false,true].map(back=>segments(sector(a,endX,b,back),true)):null
 const intersects=(line:number[],buffer=0)=>zones?
  zones.some(zone=>contains(zone,line[0],line[1])||zone.some(s=>gap(s,line)<=buffer+1e-8)):gap(axis,line)<=radius+buffer+1e-8
 if(boundsEdges.some(s=>intersects(s)))flags.push(prefix+'Site boundary')
 if(lines.some(s=>intersects(s,x.roadWidth/2)))flags.push(prefix+'Roadway')
 if(intersects([px,pz,px,pz],2))flags.push(prefix+'Pedestrian zone')
 polygons.forEach((poly,i)=>{
  if(contains(poly,a,b)||poly.some(line=>intersects(line)))flags.push(prefix+buildings[i].id)
 })
 const local:Segment[]=[]
 // Each continuous loaded leg is separate. Never connect two different hooks or empty returns.
 for(const stage of [0,1,2]){
 if(stage<2&&!waves.some(ids=>ids.includes(id)))continue
 const leg:P[]=[]
 const aux=id?q.hooks[id][Math.min(stage,1)].data:undefined
 const steps=stage===2&&!id?360:(aux||q.paths3[stage].data).length-1
 for(let i=0;i<=steps;i++){
 const u=i/steps
 if(!id&&stage===2){
 const yaw=frameYaw(.7*u)
 leg.push([endX+9*Math.cos(yaw),4+9*Math.sin(yaw)])
 }else if(!id){
 const p=cargoPose(!!stage,u,q.paths3[stage].data,q.route)
 leg.push([p.x,p.z])
 }else{
 const k=auxPose(c,u*.7,aux)
 leg.push([k.x,k.z])
 }
 }
 for(const segment of segments(leg))local.push(segment)
 }
 paths.push(local)
 for(const seg of local)path.push(seg)
 polygons.forEach((poly,i)=>{
  const bld=buildings[i],dist=polygonGap(local,poly),reach=q.craneStats[id].reach*q.factor
  if(dist-reach<bld.gap-bld.reach)Object.assign(bld,{gap:dist,reach,crane:id+1})
 })
 }
 const pipe=points(x,'pipe')
 const pipeLine:Segment[]=pipe.length>=2?segments(pipe):[[-4,-15,-4,17]]
 const minTo=(path:Segment[],s:number[][],buffer=0)=>{
 let best=Infinity
 for(const segment of path)for(const line of s){
 best=Math.min(best,gap(segment,line)-buffer)
 if(best<=0)return 0
 }
 return best
 }
 // Keep gap and reach together: never pair one crane's reach with another path.
 const checks=pts.map(([a,b],i)=>paths.map((leg,id)=>{
  const gap=i===2?minTo(leg,lines,x.roadWidth/2):i===3?minTo(leg,pipeLine):minTo(leg,[[a,b,a,b]],i===4?2:0)
  return {id,gap,reach:q.craneStats[id].reach*q.factor}
 }).sort((a,b)=>(a.gap-a.reach)-(b.gap-b.reach))[0])
 return {flags,checks,path,buildings,paths}
}
export function receptorDistance(path:number[][],a:number,b:number){
 let best=Infinity
 for(const line of path){
 const dx=line[2]-line[0],dy=line[3]-line[1]
 const t=Math.max(0,Math.min(1,((a-line[0])*dx+(b-line[1])*dy)/(dx*dx+dy*dy||1)))
 best=Math.min(best,(a-line[0]-t*dx)**2+(b-line[1]-t*dy)**2)
 }
 return Math.sqrt(best)
}
// Keep overlap ranking finite when a load passes directly above a target.
export function reachRatio(v:number,d:number){
 return v>d?1+(v-d)/v:v===0?0:v/d
}
