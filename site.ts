import {points} from './terrain.ts'
import type {Design} from './engine.ts'
export function bounds(x:Design){
 const pts=points(x,'lot')
 const custom=pts.length>2
 const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1])
 const w=custom?Math.max(...xs)-Math.min(...xs):x.siteW
 const d=custom?Math.max(...zs)-Math.min(...zs):x.siteD
 const area=custom?Math.abs(pts.reduce((s,[a,b],i)=>{const c=pts[(i+1)%pts.length];return s+a*c[1]-b*c[0]},0))/2:w*d
 const X=custom?Math.max(...xs.map(Math.abs)):w/2,Z=custom?Math.max(...zs.map(Math.abs)):d/2
 const rx=X+1.3+x.roadWidth/2,rz=Z+2.3+x.roadWidth/2
 return {w,d,area,custom,X,Z,rx,rz}
}
export function fleet(x:Design){
 const {X,Z}=bounds(x),u=Math.max(2,X-3),v=Math.max(2,Z-3)
 const places=[[5,4],[-u,-v],[u,-v],[-u,v],[u,v],[0,-v]]
 const towers=places.slice(0,Math.max(1,x.cranes||1)).map(([a,b],id)=>({a,b,radius:id===0?17:x.jib,id}))
 // Hoisting is suspended during excavation. Re-colour conflicts at the
 // relocated mast before scheduling either frame or roof batches.
 const moved=towers.map(c=>c.id?c:{...c,a:towerX(x,1)})
 const pairs=new Set<string>()
 function partition(positions:typeof towers){
  const groups:number[][]=[]
  let conflicts=0
  for(const c of positions){
   const blocked=positions.filter(d=>d.id<c.id&&Math.hypot(d.a-c.a,d.b-c.b)<d.radius+c.radius+1)
   blocked.forEach(d=>pairs.add(d.id+'-'+c.id))
   conflicts+=blocked.length
   let group=groups.find(g=>g.length<x.crews&&!blocked.some(b=>g.includes(b.id)))
   if(!group){group=[];groups.push(group)}
   group.push(c.id)
  }
  return {groups,conflicts}
 }
 const initial=partition(towers),post=partition(moved)
 const groups=initial.groups
 const lifts=Math.max(1,Math.ceil((x.qty||1)/Math.max(1,x.batch||1))),waves:number[][]=[]
 let remaining=lifts
 while(remaining>0){
 const wave=groups[waves.length%groups.length].slice(0,remaining)
 waves.push(wave);remaining-=wave.length
 }
 const width=Math.max(...waves.map(w=>w.length))
 return {towers,moved,initialGroups:groups,groups:post.groups,waves,conflicts:pairs.size,
  initialConflicts:initial.conflicts,postConflicts:post.conflicts,width,lifts}
}
export function assignment(waves:number[][],fraction:number){
 const n=Math.min(waves.length-1,Math.floor(fraction*waves.length))
 return {ids:waves[n],index:n,u:fraction*waves.length-n}
}
export function routes(x:Design){
 const {rx,rz}=bounds(x)
 const offset=[-2,-1,0,0,1,2]
 const axis=(v:number)=>offset.map((n,i)=>(i<3?-1:1)*(v+Math.abs(n)*x.spacing))
 const range=Math.max(rx,rz)+x.spacing*3
 return {xs:axis(rx),zs:axis(rz),range}
}
export function towerX(x:Design,excavation:number){
 return 5+Math.min(1,excavation*3)*Math.max(0,x.front/2-3)
}
export function areaIssues(x:Design){
 const {custom,w,d}=bounds(x),pts=points(x,'lot')
 const inside=(a:number,b:number)=>{
 if(!custom)return Math.abs(a)<=w/2&&Math.abs(b)<=d/2
 let yes=false
 for(let i=0;i<pts.length;i++){
 const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length]
 if((y1>b)!==(y2>b)&&a<(x2-x1)*(b-y1)/(y2-y1)+x1)yes=!yes
 }
 return yes
 }
 const issues:string[]=[]
 if([-1,1].some(i=>[-1,1].some(j=>!inside(i*x.front/2,j*x.depth/2))))issues.push('Check footprint boundary')
 if(!inside(towerX(x,1),4))issues.push('Moved mast outside site')
 if(fleet(x).towers.some(c=>!inside(c.a,c.b)))issues.push('Check tower location')
 return issues
}

export function roads(x:Design){
 const {xs,zs,range:g}=routes(x)
 const path=points(x,'street')
 return path.length>1?path.slice(1).map(([a,b],i)=>[...path[i],a,b]):[...zs.map(v=>[-g,v,g,v]),...xs.map(v=>[v,-g,v,g])]
}
