import {activity,dustAt} from './sources.ts'
import {reachRatio,receptorDistance} from './envelope.ts'
export {roads} from './site.ts'
import {roads,bounds} from './site.ts'
import type {Design,Result} from './engine.ts'
import {points} from './terrain.ts'
import {groundAt,screening,gain} from './dynamics.ts'
const inner=[[-25,-13,8,12,11],[-12,-25,10,9,9],[24,-12,8,9,10],[25,1,9,11,7],[-24,13,8,10,6],[-12,25,10,8,5],[19,-26,11,9,16],[-27,-28,12,11,17],[1,27,9,9,4],[26,25,10,10,9],[0,-38,12,10,18],[-38,0,10,13,8]]
export function blocks(x:Design){
 const {rx,rz}=bounds(x)
 const infill:number[][]=[]
 for(const side of [-1,1])for(const dir of [-1,1]){
 for(let i=25;i<rx-10;i+=13)infill.push([dir*i,side*(rz+5+x.roadWidth/2),8,8,(6+i%11)*x.sky/100])
 for(let i=25;i<rz-10;i+=13)infill.push([side*(rx+5+x.roadWidth/2),dir*i,8,8,(8+i%13)*x.sky/100])
 }
 return [...infill.filter((_,i)=>i*43%100<x.density),...inner.filter((_,i)=>i*37%100<x.density).map(([a,b,w,d,h])=>[a+Math.sign(a)*(Math.abs(a)>16?rx-17:0),b+Math.sign(b)*(Math.abs(b)>16?rz-17:0),w,d,h*x.sky/100])]
}
export function crossing(a:number,b:number,lines:number[][]){
 let t=Infinity
 for(const [x,z,u,v] of lines){
 const dx=u-x,dz=v-z,det=a*dz-b*dx
 if(Math.abs(det)<1e-10)continue
 const k=(x*dz-z*dx)/det,h=(x*b-z*a)/det
 if(k>0&&k<1&&h>=0&&h<=1)t=Math.min(k,t)
 }
 return t<1?[a*t,b*t]:null
}
export function district(x:Design){
 const list:number[][]=[]
 if(!x.mapped)for(let u=-108;u<=108;u+=36)for(let v=-108;v<=108;v+=36){
 if(Math.abs(u)<50&&Math.abs(v)<50)continue
 for(let i of [-7,7])for(let j of [-7,7]){
 const h=5+Math.abs(7*u+19*v+13*i+j)%16
 if(i===7&&j===7&&h<12)continue
 const {rx,rz}=bounds(x)
 const move=(u:number,o:number,v:number)=>Math.sign(u)*(Math.abs(u)/36*x.spacing+v-17)+o
 if(((u/36+3)*7*4+(v/36+3)*4+(i>0?2:0)+(j>0?1:0))*47%100<x.density)list.push([move(u,i,rx),move(v,j,rz),9,9,h*x.sky/100])
 }}
 return list
}
export function opposite(x:Design,q:any,selected:number[][],peak:number,dose:number,rows:number[][],limits:number[][]){
 const lines=roads(x),sites=selected.slice(0,2).map(([a,b],i)=>[a,b,i?13:6,i])
 for(let id=0;id<x.meshCount;id++){
 const k='mesh'+id,n=x[k+'N']
 let a=0,b=0
 for(let i=0;i<n;i++){a+=x[k+'p'+i+'X']/n;b+=x[k+'p'+i+'Z']/n}
 sites.push([a,b,x[k+'H'],100+id])
 }
 for(const [a,b] of points(x,'context'))sites.push([a,b,9*x.sky/100,-3])
 if(!x.mapped)for(const [a,b,,,h] of [...blocks(x),...district(x)])sites.push([a,b,h,-3])
 return sites.flatMap(([a,b,h,id],idx)=>{
 const cross=crossing(a,b,lines)
 if(!cross)return []
 const d=Math.max(1,Math.hypot(a,b)),w=x.wind*Math.cos(Math.atan2(b,a)-x.direction*Math.PI/180)
 const screen=screening(x,q.edges,a,b,Math.max(1.5,h*.6),id)
 const st=groundAt(q,a,b,1,1,0),end=groundAt(q,a,b,0,.6,1)
 const isMain=id===0||id===1
 const values=isMain?rows[id]:[55*q.amp*gain(x.frequency,Math.max(1,36/h),.05)/d**1.12,101+10*Math.log10(peak*screen.sound*q.factor*Math.exp(w/40))-20*Math.log10(d),dose*screen.dust*q.factor*Math.exp(w/12-.07*x.rain)/(1+d/6)**2,Math.max(st[0],end[0]),Math.max(st[1],end[1]),q.reach*q.factor,Math.max(st[2],end[2])]
 const check=q.hoist===false?null:id>=100?q.buildings[id-100]:isMain?null:q.legs.map((leg:number[][],i:number)=>({
  gap:receptorDistance(leg,a,b),reach:q.craneStats[i].reach*q.factor
 })).sort((a:any,b:any)=>(a.gap-a.reach)-(b.gap-b.reach))[0]
 if(check)values[5]=check.reach
 const cap=isMain?limits[id]:[5,75-5*x.night,16,8,3,check?.gap??0,80]
 if(q.hoist===false){delete values[5];delete cap[5]}
 const ratios=values.map((v,j)=>j===1?10**((v-cap[j])/20):j===5?reachRatio(v,cap[j]):v/cap[j])
 return [{a,b,h,cross,id:key(idx),main:isMain? id:-1,d,values,cap,ratios,score:Math.max(...ratios.filter(Number.isFinite))}]
 }).sort((u,v)=>v.score-u.score)
}
const key=(i:number)=>'B'+String(i+1).padStart(2,'0')
export type Opposite=ReturnType<typeof opposite>[number]
export function oppositeNow(r:Result,s:Opposite,t:number,stock:number,compression:number,frame:number,reach=0){
 t=Math.min(t,r.stopAt??t)
 const q=r.physical
 const power=(time:number)=>activity(r.jobs,time)/r.peak
 const dose=dustAt(r.jobs,t)
 const g=groundAt(q,s.a,s.b,stock,compression,frame)
 const sound=power(t-s.d/343/60)
 return [s.values[0]*power(t-s.d/q.wave/60),sound?s.values[1]+10*Math.log10(sound):null,s.values[2]*dose/r.dose,g[0],g[1],reach,g[2]]
}
