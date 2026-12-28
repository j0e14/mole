import {yard,yardOutside} from './yard.ts'
import {cargoPose} from './envelope.ts'
import {defaults,inputs,check,solve,phase,schedule,motion,running,positions,instant,channels} from './engine.ts'
import type {Plan,Design,Result} from './engine.ts'
import {points,pathPoint,meshKey} from './terrain.ts'
import type {XY} from './terrain.ts'
import {front} from './field.ts'
import {towerX,segments,contains,distance,gap,frameYaw,auxPose} from './envelope.ts'
import {blocks} from './opposite.ts'

export const controls={
 yardX:[-4,-500,500],yardZ:[3,-500,500],yardW:[6,1,80],yardD:[4,1,80],
 walk:[3,-500,500],walkX:[-10,-500,500],walkEnd:[10,-500,500],wire:[-4,-500,500],wireH:[7,0,150],wireOn:[1,0,1],
 leg:[5,1,20],edge:[1.5,.1,10],ramp:[0,-50,50],grade:[10,1,60],truck:[0,0,2],
 turn:[6,1,40],gate:[5,1,80],arrival:[3,.25,60],service:[6,1,120],lane:[16,1,500],
 scaffold:[1,0,5],up:[9,0,15],down:[5,0,15],sun:[35,2,90],az:[145,0,360],
 wage:[2500,0,100000],hire:[45000,0,1000000],rent:[15000,0,1000000],idle:[0,0,100],
 partial:[0,0,2],standby:[0,0,10000000],ox:[0,-100000000,100000000],oz:[0,-100000000,100000000],scale:[1,.0001,1000],
}
export type Settings=Record<keyof typeof controls,number>
export function settings(raw:any={}):Settings{
 const c={} as Settings
 for(const k of Object.keys(controls) as (keyof Settings)[]){
  const [v,min,max]=controls[k],n=raw[k]??v
  if(!Number.isFinite(n)||n<min||n>max||(['wireOn','truck','up','down','partial'].includes(k)&&!Number.isInteger(n)))throw Error(k+' '+min+'–'+max)
  c[k]=n
 }
 return c
}
export type Survey=[number,number,number][]
export type Pack={x:Design,p:Plan,c:Settings,cloud:Survey,t:number,note:string,actual?:Record<number,[number,number]>}
export function restore(raw:any):Pack{
 if(!raw||!raw.x||'temp' in raw.x||!Array.isArray(raw.cloud)||raw.cloud.length>1600||!Number.isFinite(raw.t)||typeof raw.note!=='string'||raw.note.length>500)throw Error('Strata 2.13 JSON')
 check(raw.p,false)
 const x=defaults()
 for(const [k,v] of Object.entries(raw.x) as [string,number][]){
  if(!Number.isFinite(v)||(!Object.hasOwn(inputs,k)&&!meshKey(k,v)))throw Error(k)
  if(Object.hasOwn(inputs,k)){
   const [,,,lo,hi,s]=inputs[k]
   if(v<lo||v>hi||(s===1&&!Number.isInteger(v)))throw Error(k)
  }
  x[k]=v
 }
 for(let i=0;i<x.meshCount;i++){
  const key='mesh'+i
  if(!x[key+'H']||!x[key+'N'])throw Error(key)
  for(let j=0;j<x[key+'N'];j++)for(const s of ['X','Z'])if(!(key+'p'+j+s in x))throw Error(key)
 }
 for(const p of raw.cloud)if(!Array.isArray(p)||p.length!==3||!p.every(v=>Number.isFinite(v)&&Math.abs(v)<=1000))throw Error('XYZ')
 const c=settings({...yard(x),...raw.c})
 Object.assign(x,yard(c))
 const pack:Pack={x,p:raw.p,c,cloud:raw.cloud,note:raw.note,t:Math.max(0,raw.t)}
 if(raw.actual!==undefined){
  pack.actual={}
  for(const [k,v] of Object.entries(raw.actual)){
   if(!/^(?:[0-9]|1[0-5])$/.test(k)||!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite)||v[0]<0||v[0]>1e9||v[1]<0||v[1]>100)throw Error('Invalid progress record')
   pack.actual[+k]=[v[0],v[1]]
  }
 }
 return pack
}
export const worked=(t:number,h:number)=>Math.floor(t/1440)*h*60+Math.min(t%1440,h*60)
export function dayTime(t:number){const n=Math.floor(t);return 'D'+(1+Math.floor(n/1440))+' +'+Math.floor(n%1440/60)+':'+String(n%60).padStart(2,'0')}
export function critical(r:Result,p:Plan){
 const mass=r.derived['Total mass'][0]
 return r.jobs.map(j=>schedule(r.x,p,false,mass,j.i).total>r.total)
}
const manual=(i:number)=>[2,7,8,9,10,11,12,13,14].includes(i)
export function costs(r:Result,c:Settings){
 const days=Math.ceil(r.total/1440),setup=r.jobs[c.up].start,off=r.jobs[c.down].end
 const duration=c.scaffold?Math.max(0,Math.ceil((off-setup)/1440)):0
 // Charge the pooled trade team only once where manual jobs overlap.
 const staff=r.x.crews*3-c.partial, work=(t:number)=>worked(t,r.x.hours)
 let trade=0,last=0,operators=0
 for(const j of [...r.jobs].sort((a,b)=>a.start-b.start)){
  if(!manual(j.i)){operators+=j.dur*j.parallel;continue}
  trade+=Math.max(0,work(j.end)-work(Math.max(j.start,last)))
  last=Math.max(j.end,last)
 }
 const hours=(trade*staff+operators+work(r.total)*2)/60+c.standby*c.idle/100
 const labour=Math.round(hours*c.wage),plant=days*r.x.cranes*c.hire,temp=duration*c.rent
 const waits=r.jobs.map(j=>j.coordination+Math.max(0,work(j.start)-work(j.start-j.wait+j.coordination)))
 const wait=waits.reduce((a,b)=>a+b,0)
 return {days,staff,labour,plant,temp,wait,waits,total:labour+plant+temp}
}
export type Delay={job:number,days:number,minutes:number,absent:number,extra:number}
export function recover(r:Result,plan:Plan,c:Settings,d:Delay){
 const p=structuredClone(plan),x={...r.x}
 if(![d.job,d.days,d.minutes,d.absent,d.extra].every(Number.isInteger)||d.job<0||d.job>15||d.days<0||d.days>90||d.minutes<0||d.minutes>1440||d.extra<0||d.extra>5||d.absent<0||d.absent>=3*x.crews-c.partial||x.crews+d.extra>6)throw Error('Check available crews / 0–90 days')
 if(d.minutes||d.days)p.start[d.job]=r.jobs[d.job].start+d.days*1440+d.minutes
 x.crews+=d.extra
 // Each crew is modeled as three trade workers. Supervisors are separate.
 const remaining=x.crews*3-c.partial-d.absent
 x.crews=Math.ceil(remaining/3)
 for(const j of r.jobs)if(manual(j.i)&&remaining!==r.x.crews*3-c.partial)p.duration[j.i]=Math.ceil(p.duration[j.i]*(r.x.crews*3-c.partial)/remaining)
 check(p,false)
 const after=solve(x,p),delta=after.jobs.map((j,i)=>j.start-r.jobs[i].start)
 const standby=c.standby+(worked(after.jobs[d.job].start,x.hours)-worked(r.jobs[d.job].start,x.hours))*remaining/60
 const next=settings({...c,partial:x.crews*3-remaining,standby:Math.max(c.standby,standby)})
 return {after,p,delta,c:next,cost:costs(after,next).total}
}
export type Shape={poly:XY[],h:number,name:string}
export const box=(a:number,b:number,w:number,d:number):XY[]=>[[a-w/2,b-d/2],[a+w/2,b-d/2],[a+w/2,b+d/2],[a-w/2,b+d/2]]
export function layout(r:Result,c:Settings){
 const {x}=r,{X,Z,rx}=r.physical.land
 const lot=points(x,'lot'),path=points(x,'street')
 const parcel=lot.length>2?lot:box(0,0,X*2,Z*2)
 const buildings:Shape[]=positions(x.distance,x).slice(0,2).map(([a,b],i)=>({poly:box(a,b,i?11:8,8),h:i?13:6,name:i?'RC':'H1'}))
 if(!x.mapped)blocks(x).forEach(([a,b,w,d,h],i)=>buildings.push({poly:box(a,b,w,d),h,name:'B'+(i+1)}))
 for(let i=0;i<x.meshCount;i++){
  const k='mesh'+i
  buildings.push({name:'Geo '+(i+1),h:x[k+'H'],poly:Array.from({length:x[k+'N']},(_,n)=>[x[k+'p'+n+'X'],x[k+'p'+n+'Z']])})
 }
 points(x,'context').forEach(([a,b],i)=>buildings.push({name:'P'+(i+1),poly:box(a,b,8,8),h:9}))
 const route:XY[]=path.length>1?[...path,[-7,Math.min(9,Z-2)]]:[[-rx,Z+14],[-rx,Math.min(9,Z-2)],[-7,Math.min(9,Z-2)]]
 const walk:XY[]=[[c.walkX,c.walk],[c.walkEnd,c.walk]],wire:XY[]=[[-X-6,c.wire],[X+6,c.wire]]
 const yard=box(c.yardX,c.yardZ,c.yardW,c.yardD),frame=box(0,0,x.front,x.depth)
 const scaffold=box(0,0,x.front+2*c.scaffold,x.depth+2*c.scaffold)
 return {parcel,route,walk,wire,yard,buildings,frame,scaffold}
}
export type Layout=ReturnType<typeof layout>
export const vehicles=[[8,2.5,3.4],[9,2.5,3.8],[12,2.6,4]]
export function traffic(r:Result,c:Settings){
 const n=motion(r,0).trips
 let free=0,wait=0,queue=0
 for(let i=0;i<n;i++){
  const t=i*c.arrival
  const delay=Math.max(0,free-t)
  queue=Math.max(queue,Math.ceil(delay/c.service))
  wait+=delay;free=t+delay+c.service
 }
 return {n,wait,queue,length:queue*(vehicles[c.truck][0]+2),end:free}
}
export function park(r:Result,c:Settings,t:number){
 const m=motion(r,t),q=Math.max(0,m.delivered-m.placed),stacks=Math.ceil(q/Math.min(r.x.tiers,r.x.qty))
 const capacity=Math.max(Math.floor(c.yardW/r.x.L)*Math.floor(c.yardD/r.x.W),Math.floor(c.yardW/r.x.W)*Math.floor(c.yardD/r.x.L))
 return {q,stacks,area:stacks*r.x.L*r.x.W,capacity,overflow:Math.max(0,stacks-capacity)}
}
type Pt=[number,number]
export function onSegment(point:Pt,line:Pt[]){return distance(...point,[...line[0],...line[1]])}
const dist=(p:XY,poly:XY[])=>{const ss=segments(poly,true);return contains(ss,...p)?0:Math.min(...ss.map(l=>distance(...p,l)))}
export function shadows(poly:XY[],height:number,c:Settings){
 const l=height/Math.tan(c.sun*Math.PI/180),dx=-l*Math.sin(c.az*Math.PI/180),dz=l*Math.cos(c.az*Math.PI/180)
 return poly.map(([u,v],i)=>{const [a,b]=poly[(i+1)%poly.length];return [[u,v],[a,b],[a+dx,b+dz],[u+dx,v+dz]] as XY[]})
}
export function rig(r:Result,t:number){
 const {x,physical:q,jobs}=r,m=motion(r,t),p=m.p
 const frame=running(jobs[9],t)||running(jobs[10],t),clock=(p[9]*x.floors+p[10])*q.team.groups.length
 const moving=(running(jobs[1],t)&&p[1]<.9)||running(jobs[4],t)
 return q.team.towers.map((v:{a:number,b:number,id:number,radius:number})=>{
  const id=v.id,a=id?v.a:towerX(x,p[6]),b=v.b
  const active=frame?q.team.groups[Math.floor(clock)%q.team.groups.length].includes(id):moving&&m.dispatch.ids.includes(id)
  const f=frame?clock%1:m.dispatch.u,H=Math.max(19,x.drop+4,p[9]*x.floors*x.storey+5)+id*2.5
  const aux=id?auxPose(v,active?f:0,active?q.hooks[id][+(t>=jobs[4].start)].data:undefined):null
  const yaw=aux?aux.yaw:frame&&active?frameYaw(f):m.theta
  const point=(l:number):XY=>[a+l*Math.cos(yaw),b+l*Math.sin(yaw)]
  const hook:XY=aux?[aux.x,aux.z]:frame?point(m.arm):[m.mx+a-5,m.mz]
  const height=frame?2+p[9]*x.floors*x.storey+(aux?6:2)*Math.sin(Math.PI*f)+(aux?.up||0):m.height+(aux?.up||0)
  return {id,active,loaded:active&&f<=.7,H,a,b,boom:[point(-7),point(v.radius)],hook,height}
 }) as {id:number,active:boolean,loaded:boolean,H:number,a:number,b:number,boom:XY[],hook:XY,height:number}[]
}
export function drive(path:XY[],radius:number){
 const route:XY[]=[path[0]]
 let short=0
 for(let i=1;i<path.length-1;i++){
  const [a,b]=path[i],d1=Math.hypot(path[i-1][0]-a,path[i-1][1]-b),d2=Math.hypot(path[i+1][0]-a,path[i+1][1]-b)
  if(!d1||!d2)continue
  const incoming=Math.atan2(b-path[i-1][1],a-path[i-1][0]),out=Math.atan2(path[i+1][1]-b,path[i+1][0]-a)
  const turn=Math.atan2(Math.sin(out-incoming),Math.cos(out-incoming))
  if(Math.abs(turn)<.001){route.push([a,b]);continue}
  const want=radius*Math.tan(Math.abs(turn)/2)
  const max=Math.min(d1/(i>1?2:1),d2/(i<path.length-2?2:1))
  if(want>max)short=Math.max(short,Math.min(1e4,want-max))
  const run=Math.min(want,max),R=run/Math.tan(turn/2)
  const cx=a-run*Math.cos(incoming)-R*Math.sin(incoming),cz=b-run*Math.sin(incoming)+R*Math.cos(incoming)
  for(let k=0;k<=18;k++)route.push([cx+R*Math.sin(incoming+turn*k/18),cz-R*Math.cos(incoming+turn*k/18)])
 }
 route.push(path.at(-1)!)
 return {route,short}
}
export function vehicle(path:XY[],c:Settings,f:number){
 const q=Math.min(1,Math.max(0,f)),pos=pathPoint(path,q),a=pathPoint(path,Math.max(0,q-.001)),b=pathPoint(path,Math.min(1,q+.001))
 const yaw=Math.atan2(b[1]-a[1],b[0]-a[0]),[l,w]=vehicles[c.truck]
 const body=box(0,0,l,w).map(([x,y]):XY=>[pos[0]+x*Math.cos(yaw)-y*Math.sin(yaw),pos[1]+x*Math.sin(yaw)+y*Math.cos(yaw)])
 return {pos,body,yaw}
}
const overlap=(a:XY[],b:XY[])=>dist(a[0],b)===0||dist(b[0],a)===0||segments(a,true).some(x=>segments(b,true).some(y=>gap(x,y)===0))
export function scaffoldAt(r:Result,c:Settings,t:number){
 return !!c.scaffold&&r.jobs[c.up].start<=t&&t<r.jobs[c.down].end
}
export const warnings={
 'radius':['主機経路が成立しません','C1 route infeasible','仮置き位置と旋回制限を見直す','Review stock position and slew limits'],
 'walk':['歩車交錯','Foot route overlap','通路か時間帯を変更','Separate routes or times'],
 'swing':['吊り荷と通路','Load over walkway','歩行経路を迂回','Reroute foot traffic'],
 'crew':['作業班と重機','Crew near plant','作業時間を分離','Stagger tasks'],
 'space':['ヤード不足','Stock space short','区画・納入単位を再検討','Review storage and batches'],
 'location':['ヤードが敷地外','Stock outside lot','区画位置を再検討','Review stock location'],
 'foot':['張出しと障害物','Support conflict','設置寸法と位置を確認','Review setup footprint'],
 'vehicle':['車体と障害物','Vehicle obstruction','進入経路を再検討','Review approach'],
 'road':['通行幅不足','Width shortfall','道路・開口幅を照合','Check gate and road'],
 'slope':['勾配設定超過','Grade over input','実車条件を照合','Verify vehicle data'],
 'turn':['旋回長不足','Turn does not fit','切り返し・車種を再検討','Review shunt or truck'],
 'queue':['道路待機列','Queue spillback','到着間隔を広げる','Space arrivals'],
 'wire':['架空線との重なり','Line conflict','架空線の高さと離隔を照合','Verify surveyed line and clearance'],
 'boom':['ジブ干渉候補','Jib obstruction','揚重計画を再確認','Review lifting plan'],
 'load':['吊り荷干渉候補','Load obstruction','揚程・経路を照合','Review lift path'],
 'scaffold':['足場の期間不足','Scaffold timing','外装工程の前後を確認','Check facade dates'],
 'edge':['高所作業','Work at height','端部と仮設計画を確認','Review edges and temporary works'],
 'cut':['掘削周辺','Open excavation','掘削端・地盤条件を確認','Review ground and excavation edge'],
 'wind':['強風中止','Wind stop','条件解消後に再試算','Recheck after conditions change'],
 'gate':['搬入枠不足','Slot overrun','搬入時間と台数を照合','Check delivery window']
}
export type Flag={kind:keyof typeof warnings,at:number,until:number,xy:XY,task:number,detail:string}
export function analyze(r:Result,c:Settings,cloud:Survey=[]){
 const {jobs,x,physical:q}=r,o=layout(r,c),end=r.stopAt??r.total
 const found=new Map<string,Flag>(),trafficData=traffic(r,c)
 const lane=drive(o.route,c.turn),truck=vehicles[c.truck],foot=segments(o.parcel,true)
 function add(kind:Flag['kind'],task:number,t:number,xy:XY,detail=''){
  if(t>end||t===r.stopAt&&kind!=='wind')return
  const key=[kind,task,detail].join(':'),before=found.get(key)
  if(before){before.until=Math.max(before.until,t);return}
  found.set(key,{kind,at:t,until:t,xy,task,detail})
 }
 const gate=o.route.at(-1)!,arrival=jobs[0].start
 if(r.stopAt!==null)add('wind',1,end,[5,4])
 if(c.gate<truck[1]||x.roadWidth<truck[1])add('road',0,arrival,gate,truck[1]+' m')
 if(lane.short)add('turn',0,arrival,o.route[1],'-'+lane.short.toFixed(1)+' m')
 if(Math.abs(c.ramp)>c.grade)add('slope',0,arrival,gate,c.ramp+'%')
 if(trafficData.length>c.lane)add('queue',0,arrival,o.route[0],trafficData.length+' m')
 if(trafficData.end>jobs[0].dur)add('gate',0,arrival,gate,trafficData.end+' > '+jobs[0].dur+' min')
 if(yardOutside({...x,...yard(c)}))add('location',1,jobs[1].start,[c.yardX,c.yardZ])
 if(q.route.blocked)add('radius',1,jobs[1].start,[c.yardX,c.yardZ],q.route.radius.toFixed(2)+' m')
 if(c.scaffold&&(jobs[c.up].start>jobs[11].start||jobs[c.down].end<jobs[11].end))add('scaffold',11,jobs[11].start,[0,x.depth/2])
 const footprintHits=(a:XY[])=>a.some(p=>!contains(foot,...p))||segments(a,true).some(s=>foot.some(e=>gap(s,e)<1e-6))
 let peak=0,when=0
 const stats:{at:number,area:number}[]=[]
 const len=lane.route.reduce((n,p,i)=>n+(i?Math.hypot(p[0]-lane.route[i-1][0],p[1]-lane.route[i-1][1]):0),0)
 const surveyed=cloud.filter(p=>p[2]>.3)
 for(const job of jobs){
  const i=job.i
  if(job.start>=end)continue
  const lifts=i===1||i===4,rigging=lifts||i===9||i===10
  const driving=i===0||i===5
  const samples=driving?Math.min(480,Math.ceil(len*2)+40):lifts?Math.min(960,q.team.waves.length*18+12):i===9?Math.min(960,x.floors*q.team.groups.length*20):64
  if(i===6)add('cut',i,job.start,[0,x.depth/2])
  if([9,10,11].includes(i))add('edge',i,job.start,[0,x.depth/2])
  for(let k=0;k<samples;k++){
   const u=k/samples,h=job.start%1440+u*job.dur
   const t=job.start+u*job.dur+Math.floor(h/job.shift)*(1440-job.shift)
   if(t>=end)break
   const m=motion(r,t)
   const stock=park(r,c,t)
   stats.push({at:t,area:stock.area})
   if(stock.area>peak){peak=stock.area;when=t}
   if(stock.overflow)add('space',i,t,[c.yardX,c.yardZ])
   const scaffold=scaffoldAt(r,c,t)
   const sides=scaffold?segments(o.scaffold,true):[]
   const along=(poly:XY[])=>sides.some(side=>segments(poly,true).some(e=>gap(e,side)<=c.scaffold))
   const mast=towerX(x,m.p[6])
   if((k===0||i===6)&&m.p[5]<.65)for(const v of q.team.towers){
    const a=v.id?v.a:mast,pad=box(a,v.b,c.leg,c.leg)
    if(footprintHits(pad)||along(pad)||overlap(pad,o.yard)||o.buildings.some(s=>overlap(pad,s.poly)))add('foot',i,t,[a,v.b],'C'+(v.id+1))
   }
   if(driving){
    const {pos,body}=vehicle(lane.route,c,i===0?u:1-u)
    if(o.walk.some(p=>contains(segments(body,true),...p))||segments(body,true).some(e=>gap(e,[...o.walk[0],...o.walk[1]])<=c.edge))add('walk',i,t,pos)
    if(along(body)||overlap(body,o.yard)||o.buildings.some(s=>overlap(body,s.poly))||surveyed.some(([a,b])=>contains(segments(body,true),a,b)))add('vehicle',i,t,pos)
    if(c.wireOn&&truck[2]>=c.wireH&&segments(body,true).some(e=>gap(e,[...o.wire[0],...o.wire[1]])===0))add('wire',i,t,pos)
   }
   let machine:XY|null=null
   if(i===3)machine=[0,0]
   if(i===6){const [a,b]=front(r,m,i);machine=[a,b]}
   if(machine){
    if(onSegment(machine,o.walk)<c.edge+2)add('walk',i,t,machine)
    for(const j of jobs)if(j.i!==i&&running(j,t)){
     const [u,v]=front(r,m,j.i)
     if(Math.hypot(machine[0]-u,machine[1]-v)<c.edge+2)add('crew',i,t,machine,String(j.i))
    }
   }
   if(!rigging)continue
   for(const g of rig(r,t)){
    if(!g.active)continue
    const line=[...g.boom[0],...g.boom[1]],id='C'+(g.id+1),radius=Math.hypot(x.W,x.L)/2
    const cable=[...o.wire[0],...o.wire[1]]
    if(g.loaded&&onSegment(g.hook,o.walk)<=radius+c.edge)add('swing',i,t,g.hook,id)
    if(c.wireOn&&((gap(line,cable)<=.55&&Math.abs(g.H+1.5-c.wireH)<=1.5)||(g.loaded&&distance(...g.hook,cable)<=radius&&g.height-x.H<=c.wireH&&g.H+1>=c.wireH)))add('wire',i,t,g.hook,id)
    for(const ob of o.buildings){
     if(g.H<=ob.h&&(contains(segments(ob.poly,true),g.a,g.b)||segments(ob.poly,true).some(e=>gap(e,line)<=.5)))add('boom',i,t,g.boom[1],id+' '+ob.name)
     if(g.loaded&&g.height-x.H<=ob.h&&dist(g.hook,ob.poly)<=radius)add('load',i,t,g.hook,id+' '+ob.name)
    }
    if(scaffold&&g.height<=x.floors*x.storey+1&&g.loaded&&sides.some(e=>distance(...g.hook,e)<=c.scaffold+radius))add('load',i,t,g.hook,id+' / S')
    if(scaffold&&g.H<=x.floors*x.storey+1&&sides.some(e=>gap(line,e)<=c.scaffold))add('boom',i,t,g.boom[1],id+' / S')
    if(surveyed.some(([a,b,h])=>h>=g.H&&distance(a,b,line)<1))add('boom',i,t,g.boom[1],id+' XYZ')
    if(g.loaded&&surveyed.some(([a,b,h])=>h>=g.height-x.H&&Math.hypot(a-g.hook[0],b-g.hook[1])<=radius))add('load',i,t,g.hook,id+' XYZ')
   }
  }
 }
 const flags=[...found.values()].sort((a,b)=>a.at-b.at)
 return {flags,stats:stats.sort((a,b)=>a.at-b.at),lane,peak,when,traffic:trafficData,o}
}

// Find the minimum integer nominal delivery window using the same resource scheduler.
export function fitDelivery(r:Result,p:Plan,c:Settings){
 const next=structuredClone(p),target=traffic(r,c).end
 const duration=(v:number)=>{
  next.duration[0]=v
  return schedule(r.x,next,false,r.derived['Total mass'][0]).jobs[0].dur
 }
 let lo=p.duration[0],hi=720
 if(duration(hi)<target)throw Error('Split deliveries / 搬入枠上限。分割計画が必要')
 while(lo<hi){
  const mid=Math.floor((lo+hi)/2)
  if(duration(mid)>=target)hi=mid
  else lo=mid+1
 }
 next.duration[0]=lo
 return next
}
export function progressLog(r:Result,actual:Pack['actual']){
 return Object.entries(actual??{}).map(([id,[t,pct]])=>{
  const i=Number(id),planned=100*phase(r,i,Math.min(t,r.stopAt??r.total))
  return {i,t,pct,planned,delta:pct-planned}
 }).sort((a,b)=>b.t-a.t)
}

export function yardTrial(data:Pack,c:Settings):Pack{
 return {...data,c,x:{...data.x,footA:c.walkX,footB:c.walkEnd,footZ:c.walk,...yard(c)}}
}
export function hookTrace(r:Result,transfer:boolean):XY[]{
 const q=r.physical
 return Array.from({length:81},(_,i)=>{
  const v=cargoPose(transfer,i/80,q.paths3[+transfer].data,q.route)
  return [v.x,v.z]
 })
}
export function siteDiff(reference:Flag[],current:Flag[]){
 const id=(f:Flag)=>[f.kind,f.task,f.detail].join('|')
 const left=new Set(reference.map(id)),right=new Set(current.map(id))
 return {added:current.filter(f=>!left.has(id(f))),cleared:reference.filter(f=>!right.has(id(f)))}
}
