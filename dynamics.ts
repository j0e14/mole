import {liftPlan,trolley,travelSeconds} from './yard.ts'
import {bounds} from './site.ts'
import {points} from './terrain.ts'
import type {Design} from './engine.ts'
const g=9.81
// World axes east, south, up. Integrate the constrained bob in support-relative
// coordinates with world-oriented axes. Acceleration of the support is the
// second derivative of R(t)[cos(theta(t)),sin(theta(t))].
type Tower={a:number,b:number,radius:number}
export function auxSupport(t:Tower,u:number){
 const yaw=Math.atan2(-t.b,-t.a)-.8*Math.cos(Math.PI*u)
 const l=t.radius*(.62+.25*Math.sin(Math.PI*u)**2)
 return {yaw,l,x:l*Math.cos(yaw),z:l*Math.sin(yaw)}
}
export function pendulum(x:Design,transfer:boolean,force:number,mass:number,zeta:number,tower?:Tower){
 const leg=liftPlan(x).legs[+transfer]
 const seconds=tower?Math.max(4,(transfer?16:8)/x.speed,2.34*tower.radius/x.speed):travelSeconds(x,transfer)
 const L=x.rope,steps=Math.ceil(120*seconds-1e-8),dt=1/120
 const path=(i:number)=>{
 const u=Math.min(1,Math.max(0,i/steps))
 if(tower){const p=auxSupport(tower,u);return [p.x,p.z]}
 const p=trolley(leg,u)
 return [p.x,p.z]
 }
 let pos=[0,0,-L],vel=[0,0,0],peak=0,release=0
 const wind=x.direction*Math.PI/180,acc=[force*Math.cos(wind)/mass,force*Math.sin(wind)/mass,-g]
 const data=[[0,0,0]]
 let last=path(-1),now=path(0)
 for(let i=0;i<steps;i++){
 const next=path(i+1)
 for(let j=0;j<3;j++){
 const base=j<2?(next[j]-2*now[j]+last[j])/dt**2:0
 vel[j]+=dt*(acc[j]-base-2*zeta*Math.sqrt(g/L)*vel[j])
 pos[j]+=vel[j]*dt
 }
 const len=Math.hypot(...pos)
 let radial=0
 for(let j=0;j<3;j++){pos[j]*=L/len;radial+=pos[j]*vel[j]/L}
 for(let j=0;j<3;j++)vel[j]-=pos[j]*radial/L
 peak=Math.max(peak,Math.hypot(pos[0],pos[1]))
 const prev=data[i]
 release=Math.max(release,Math.hypot(next[0]+pos[0]-now[0]-prev[0],next[1]+pos[1]-now[1]-prev[1])/dt)
 data.push([pos[0],pos[1],pos[2]+L])
 last=now;now=next
 }
 return {peak,release,data,seconds:steps*dt}
}
type XY=[number,number]
export function barriers(x:Design){
 const {X,Z,rx,rz}=bounds(x)
 const lot=points(x,'lot'),edges:number[][]=[]
 function add(p:XY[],h:number,wall=false,id=-1){
 p.forEach(([a,b],i)=>{
 const [c,d]=p[(i+1)%p.length]
 edges.push([a,b,c-a,d-b,h,+wall,id])
 })
 }
 if(x.wall){
 if(lot.length>2)add(lot,x.height,true)
 else edges.push([-X,-Z,2*X,0,x.height,1],[X,-Z,0,2*Z,x.height,1],[X,Z,-2*X,0,x.height,1],[-X,-Z,0,Z+Math.min(9,Z-2)-2.5,x.height,1],[-X,Math.min(9,Z-2)+2.5,0,Math.max(0,Z-Math.min(9,Z-2)-2.5),x.height,1])
 }
 for(let id=0;id<x.meshCount;id++){
 const k='mesh'+id
 add(Array.from({length:x[k+'N']},(_,i)=>[x[k+'p'+i+'X'],x[k+'p'+i+'Z']]),x[k+'H'],false,100+id)
 }
 const boxes=[[x.mapped?x.houseX:-x.distance-rx+17,x.mapped?x.houseZ:0,4,6],[x.mapped?x.rcX:5,x.mapped?x.rcZ:-x.distance-rz+17,5.5,13]]
 for(const [idx,[a,b,w,h]] of boxes.entries())add([[a-w,b-4],[a+w,b-4],[a+w,b+4],[a-w,b+4]],h,false,idx)
 return edges
}
export function screening(x:Design,edges:number[][],a:number,b:number,height=1.5,target=-2){
 let sound=1,dust=1
 const range=Math.hypot(a,b)
 for(const [u,v,dx,dz,h,wall,id] of edges){
 if(id===target)continue
 const det=a*dz-b*dx
 if(Math.abs(det)<1e-10)continue
 const t=(u*dz-v*dx)/det,s=(u*b-v*a)/det
 // Only a wall coincident with the boundary receptor counts at the endpoint.
 const atWall=target===5&&wall===1&&Math.abs(t-1)<=1e-9
 if(t<=0||(t>=1&&!atWall)||s<0||s>1||h<=1.5+t*(height-1.5))continue
 const delta=Math.hypot(t*range,h-1.5)+Math.hypot((1-t)*range,h-height)-Math.hypot(range,height-1.5)
 const transmission=wall?[1,.32,.09][x.wall]*(x.liner?.45+.015*x.rain:1):.05
 sound=Math.min(sound,transmission+(1-transmission)/(3+20*2*delta*500/343))
 dust=Math.min(dust,Math.exp(-.35*(h-1.5)))
 }
 return {sound,dust}
}
export function gain(freq:number,natural:number,damping:number){
 const ratio=freq/natural
 return Math.hypot(1,2*damping*ratio)/Math.hypot(1-ratio**2,2*damping*ratio)
}
export function groundAt(q:any,a:number,z:number,stock:number,residual:number,frame:number,dig=frame){
 const d=Math.hypot(a-(q.yardX??-4),z-(q.yardZ??3)),r=Math.hypot(a,z)
 const p=q.pit
 const edge=p?Math.hypot(Math.max(0,Math.abs(a-p.cx)-p.hx),Math.max(0,Math.abs(z-p.cz)-p.hz)):0
 const sub=(step:number)=>(p?p.peak*q.factor*dig*Math.exp(-(edge+step)/Math.max(1,1.5*p.depth)):0)+q.settle*residual/(1+((d+step)/7)**2)+q.frameSink*frame/(1+((r+step)/q.radius)**2)
 return [sub(0),sub(0)-sub(4),q.factor*(q.pressure*stock/(1+(d/5)**2)+q.frame*frame/(1+(r/q.radius)**2))]
}
