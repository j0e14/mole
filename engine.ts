import {deliveryProgress,methodJobs,methodHistory,gates,type Run} from './method.ts'
import {liftPlan,yardIssues,yard,travelSeconds} from './yard.ts'
import {activity,elapsed,running,dustAt,profile,exposureStats} from './sources.ts'
export {activity,elapsed,running} from './sources.ts'
import {bounds,fleet,assignment,areaIssues} from './site.ts'
import {opposite} from './opposite.ts'
import {stockIDs,materials,response} from './materials.ts'
import {pendulum,groundAt,barriers,screening,gain} from './dynamics.ts'
import {points,nearest,pathPoint,kinds,meshKey} from './terrain.ts'
import {assuranceFields,excavation,screens,fieldAudit,vulnerability} from './assurance.ts'
export type Design=Record<string,number>
type Spec=[string,string,number,number,number,number,string[]?]
export const inputs:Record<string,Spec>={
material:['Material','id',0,0,stockIDs.length-1,1,stockIDs.map(i=>materials[i].en)],
qty:['Quantity','pcs',24,1,200,1],area:['Contact area','m²',6,0.2,50,.1],tiers:['Stack levels','layers',4,1,12,1],
L:['Length','m',4,.5,10,.1],W:['Width','m',.6,.1,3,.1],H:['Height','m',.12,.02,1,.01],mass:['Unit mass • 0 = auto','kg',0,0,20000,1],batch:['Lift load','pcs',2,1,24,1],face:['Projected area • 0 = auto','m²',0,0,100,.1],drop:['Drop height','m',8,.1,30,.1],speed:['Transfer speed','m/s',2,.1,8,.1],offset:['Eccentricity','m',.12,0,2,.01],
soil:['Ground','id',1,0,3,1,['Clay','Sand','Gravel','Bedrock']],wall:['Barrier','id',0,0,2,1,['None','Plywood','Steel sheet']],height:['Barrier height','m',3,1,6,.1],distance:['Building distance','m',24,19,45,1],wind:['Wind speed','m/s',4,0,35,.5],direction:['Wind bearing','°',45,0,360,1],crews:['Parallel crews','teams',2,1,6,1],night:['Lighting','id',0,0,1,1,['Day','Night']],rain:['Rainfall','mm/h',0,0,30,1],hours:['Shift length','h',8,1,12,.5]}
Object.assign(inputs,{pipeType:['Pipe material','id',0,0,1,1,['PVC','Ductile iron']],roadTemp:['Road temperature','°C',20,0,70,1],days:['Elapsed days','days',0,0,3650,1],saturation:['Wet sand','%',0,0,100,1],rope:['Rope length','m',8,1,30,.5],span:['Support span • 0 = auto','m',0,0,10,.1],pad:['Support','id',0,0,3,1,['Direct','Timber sleepers','Rubber pad','Crushed stone']],liner:['Acoustic lining','id',0,0,1,1,['None','Rock wool']],frequency:['Excitation','Hz',8,1,40,.5]})
Object.assign(inputs,{siteW:['Site width','m',26,16,240,1],siteD:['Site depth','m',24,16,240,1],spacing:['Block pitch','m',36,32,100,1],density:['Building density','%',100,0,100,1],sky:['Neighbour heights','%',100,30,350,5],cranes:['Cranes','units',1,1,6,1],jib:['Auxiliary jib','m',10,4,30,1],slew:['Main slew','id',0,0,1,1,['Full circle','Planned sector']]})
import {role,meta,recipe} from './catalog.ts'
Object.assign(inputs,assuranceFields,meta)
export const projectFields=[...Object.keys(meta),...Object.keys(assuranceFields),'siteW','siteD','spacing','density','sky','front','depth','floors','storey','usage','structure',...Array.from({length:8},(_,i)=>'mask'+i)]
Object.assign(inputs,{front:['Frontage','m',14,4,90,.1],depth:['Building depth','m',10,4,90,.1],floors:['Floors','levels',4,1,40,1],storey:['Storey height','m',3.2,2.4,5,.1],usage:['Use','id',0,0,2,1,['Office','Residential','Workshop']],structure:['Structure','id',1,0,2,1,['Steel','Concrete','Timber']]})
for(let i=0;i<8;i++)inputs['mask'+i]=['Footprint row '+i,'bits',255,0,255,1]
export function footprint(x:Design){
 const cells:number[][]=[]
 for(let i=0;i<8;i++)for(let j=0;j<8;j++)if(x['mask'+i]&(1<<j))cells.push([j,i])
 return cells
}
export function floorArea(x:Design){return x.front*x.depth*footprint(x).length/64}
const field=(k:string,v:number,u='m',min=-500,max=500)=>{inputs[k]=[k,u,v,min,max,.0000001];projectFields.push(k)}
field('mapSpan',100,'m',30,800);field('mapRatio',1,'ratio',.001,50);field('mapped',0,'id',0,1);field('lat',0,'°',-85,85);field('lon',0,'°',-180,180)
for(const [k,a,b] of [['house',-24,0],['rc',5,-24],['person',14,12]] as const){field(k+'X',a);field(k+'Z',b)}
field('roadWidth',5.4,'m',1,35)
for(const k of kinds){
 inputs[k+'N']=[k+'N','vertices',0,0,40,1];projectFields.push(k+'N')
 for(let i=0;i<40;i++){field(k+i+'X',0);field(k+i+'Z',0)}
}
export const boards:Record<string,Spec>={
L:['Length','mm',160,30,500,1],W:['Width','mm',100,20,400,1],H:['Thickness','mm',1.6,.4,4,.1],layers:['Copper layers','layers',6,2,24,1],foil:['Copper thickness','µm',35,10,100,1],fill:['Copper coverage','%',60,5,100,1],balance:['Face imbalance','%',20,0,100,1],trace:['Trace width','mm',.14,.05,1,.01],vias:['Vias','pcs',300,1,5000,1],hole:['Hole diameter','mm',.25,.1,1,.01],parts:['Components','pcs',80,1,1000,1],part:['Part mass','g',.3,.01,10,.01],qty:['Panel count','pcs',12,1,100,1],temp:['Reflow peak','°C',245,120,300,1],ramp:['Ramp','K/s',3,.5,8,.1],hold:['Dwell','s',45,5,180,1],crews:['Batch size','pcs',4,1,20,1]}
Object.assign(boards,{substrate:['Substrate','id',0,0,1,1,['FR-4','Polyimide']],moisture:['Moisture','%',0,0,3,.1]})
export const names=['Steel','Concrete','Timber','Clay','Sand','Gravel','Plywood','Steel sheet','FR-4','Copper','Aluminium']
export const props=['Density','Modulus','Allowable','Friction','Restitution','Transmission','Vulnerability','Expansion','Damping']
export const mats=[[7850,205000,156,.35,.38,1,.65,12],[2400,25000,3.2,.6,.18,.86,1,10],[550,10000,9,.48,.32,.55,1.4,5],[1700,9,.08,.3,.1,1.3,1.6,0],[1900,28,.15,.45,.13,1,.95,0],[2100,75,.3,.65,.2,.75,.7,0],[620,7000,8,.45,.3,.55,1.2,5],[7800,200000,150,.4,.3,.32,.8,12],[1850,20000,50,.4,.2,.65,1.2,14],[8960,110000,80,.35,.3,1,.9,17],[2700,69000,150,.45,.3,.93,.8,23]]
for(let i=0;i<mats.length;i++)mats[i].push([.02,.03,.04,.24,.16,.1,.2,.06,.015,.003,.002][i])
for(const id of stockIDs.slice(4)){
 const m=materials[id]
 names.push(m.en);mats.push([m.rho,m.E,m.strength,m.mu,m.bounce,.9,1,m.alpha,m.damping])
}
export function property(i:number,j:number){let value=mats[i][j];return {value,unit:['kg/m³','MPa','MPa','1','1','1','1','ppm/K','1'][j],range:[value*.8,value*1.2],type:'Estimated',source:'Strata v2 illustrative preset',condition:i<8||i>=10?'Dry, uniform • static reference':'Uniform laminate',confidence:'Low'}}
export const site=['Delivery','Unloading','Stacking','Pile driving','Crane transfer','Removal','Excavation','Footings','Slab','Frame','Roof','Facade','Services','Fit-out','Landscaping','Handover']
export const pcb=['Selection','Lamination','Drilling','Desmear','Electroless Cu','Electroplating','Etching','Solder mask','Finish','Assembly','Reflow','Inspection']
for(const [key,title,v] of [['yardX','Stock X',-4],['yardZ','Stock Z',3],['yardW','Stock width',6],['yardD','Stock depth',4]] as const){
 const dimension=['yardW','yardD'].includes(key)
 inputs[key]=[title,'m',v,dimension?1:-500,dimension?80:500,.01]
 projectFields.push(key)
}
export const spec=(b:boolean)=>b?boards:inputs
export function defaults(b=false){return Object.fromEntries(Object.entries(spec(b)).map(([k,v])=>[k,v[2]])) as Design}
export const g=9.81
export const sound=(db:number,r:number,n=1)=>db-20*Math.log10(Math.max(1,r))+10*Math.log10(Math.max(.000001,n))
export function beam(F:number,L:number,w:number,h:number,E:number){return {stress:1.5*F*L/(w*h*h)/1e6,deflection:F*L**3/(4*E*1e6*w*h**3)*1000}}
export const thermal=(dt:number,L:number)=>({expansion:L*mats[8][7]*dt/1e6,strain:(mats[9][7]-mats[8][7])*dt/1e6})
export type Plan={order:number[],start:number[],duration:number[],method?:number,records?:Record<string,'missing'|'failed'>}
export function plan(b=false){let duration=b?[5,12,10,6,9,18,12,8,5,10,4,6]:[16,18,22,48,32,12,10,12,8,28,7,14,12,15,6,5];return {order:b?duration.map((_,i)=>i):[0,1,2,3,4,6,7,8,9,10,11,12,13,5,14,15],start:duration.map(()=>0),duration}}
export const deps=(b:boolean)=>b?[[],[0],[1],[2],[3],[4],[5],[6],[6],[7,8],[9],[10]]:[[],[0],[1],[0],[2],[13],[3,4],[6],[7],[8],[9],[10],[9],[11,12],[5],[14]]
export function check(p:Plan,b:boolean){
let d=deps(b)
if(!p||Object.keys(p).sort().join()!= 'duration,order,start'||[p.start,p.duration,p.order].some(a=>!Array.isArray(a)||a.length!==d.length)||p.order.some((i,t)=>!Number.isInteger(i)||!d[i]||d[i].some(j=>!p.order.slice(0,t).includes(j)))||new Set(p.order).size!==d.length||[...p.start,...p.duration].some(x=>!Number.isInteger(x)||x<0)||p.duration.some(v=>v<1||v>720)||p.start.some(v=>v>(b?720:525600)))throw Error('Invalid order, dependency or minutes')
}
// Common state transition: run the domain reducer in dependency order and
// retain a snapshot only after all required predecessors have completed.
function advance<T>(order:number[],jobs:any[],initial:T,step:(state:T,i:number,relativeTime:number)=>T,baseline:number[]){
 let state=initial
 return order.map(i=>{
  const j=jobs[i]
  state=step(state,i,j.nominal/baseline[i])
  return {id:i,at:j.end,state}
 })
}
export function schedule(x:Design,p:Plan,b:boolean,mass:number,slip=-1){
if(!b&&p.method!==undefined){
 const jobs=methodJobs(x,p as Run,mass)
 return {jobs,total:Math.max(...jobs.map(j=>j.end)),wait:jobs.reduce((a,j)=>a+j.wait,0),...exposureStats(jobs),dose:jobs.reduce((a,j)=>a+j.dust,0)}
}
check(p,b)
const team=b?null:fleet(x)
let jobs:any[]=[],lanes=Array(b?1:x.crews).fill(0),loads=b?Math.ceil(x.qty/x.crews):1
for(let i of p.order){
let ready=Math.max(p.start[i],...deps(b)[i].map(j=>jobs[j].end)),lane=lanes.indexOf(Math.min(...lanes))
const module=b?null:role(x,i)
let resource=module?.equipment??(b?pcb:['Truck','Hoist','Crew','Hammer','Hoist','Truck','Excavator','Crew','Mixer','Hoist','Hoist','Facade','Services','Crew','Crew','Inspector'])[i]
let start=Math.max(ready,lanes[lane],...jobs.filter(j=>j.resource===resource).map(j=>j.end))
const required=team&&[1,4,9,10].includes(i)?([1,4].includes(i)?team.width:Math.max(...team.groups.map(g=>g.length))):1
const reserved=lanes.map((v,k)=>k).sort((a,b)=>lanes[a]-lanes[b]).slice(0,required)
start=Math.max(start,...reserved.map(k=>lanes[k]))
let hold=0
if(!b&&(i===3||i===4)&&(x.wind>=10||mass/x.qty*Math.min(x.batch,x.qty)>6000)){
 const other=jobs[i===3?4:3]
 if(other&&other.end>start){hold=other.end-start;start=other.end}
}
let factor=b?loads*(1+mass/x.qty/2+x.L*x.W/80000+x.layers/40+(i===2?x.vias/500:i===10?(x.hold+(x.temp-25)/x.ramp)/240:i===9?x.parts/100:0)):
(i===3?1:(x.qty/24)**.65)*(i===4?2/x.speed*2/x.batch:1)*(1+.04*(x.crews-1))
if(!b&&i===0)factor*=.65+.07*Math.ceil(mass/12000)
const size=b?1:floorArea(x)/140
if(!b&&i>=6)factor=(.45+.55*size)*([9,11,12,13].includes(i)?x.floors/4:1)*(i===9?[.8,1,.65][x.structure]:1)*(i===13?[1,1.35,.6][x.usage]:1)
let coordination=0,parallel=1
if(team&&x.cranes>1&&[1,4,9,10].includes(i)){
 const lifting=i===1||i===4
 parallel=lifting?team.lifts/team.waves.length:x.cranes/team.groups.length
 const ideal=Math.min(x.cranes,x.crews,lifting?team.lifts:x.cranes)
 const work=p.duration[i]*factor
 const setup=(lifting?team.initialConflicts:team.postConflicts)*.35
 coordination=Math.max(0,Math.ceil(work/parallel+setup)-Math.ceil(work/ideal))
 factor=work/parallel/p.duration[i]+setup/p.duration[i]
}
// The board clock divides each job into equal waves. C1 must have enough
// loaded time within its wave even when a short imported duration was requested.
const liftFloor=team&&(i===1||i===4)?Math.ceil(team.waves.length*travelSeconds(x,i===4)/(60*.7*(i===1?.9:1))):0
let dur=Math.max(liftFloor,Math.ceil(p.duration[i]*factor))+Number(slip===i),shift=b?1440:x.hours*60
if(start%1440>=shift)start+=1440-start%1440
let end=start+dur+Math.floor((start%1440+dur-1)/shift)*(1440-shift)
const unitPower=b?1:(module?.power??1)*[.16,.32,.22,1,.48,.27,.39,.26,.25,.35,.16,.17,.1,.09,.08,.03][i]*(1+mass/150000)*(i>=6?Math.sqrt(size)*[.9,1,.68][x.structure]:1)
const groups=team?([1,4].includes(i)?team.waves:i===9?Array.from({length:x.floors},()=>team.groups).flat():i===10?team.groups:undefined):undefined
const {power,energy,slices}=profile(unitPower,dur,groups,!b&&i===1)
jobs[i]={i,liftFloor,energy,slices,hold,coordination,parallel,nominal:p.duration[i],name:recipe(x)?.sequence[i]??(b?pcb:site)[i],resource,start,end,dur,shift,wait:coordination+start-ready+(b?(loads-1)*dur/2:0),power,vibration:power*7,noise:sound(101,1,power),dust:energy*(module?.dust??1)*(b?1:[.25,.1,.12,1,.1,.5,4,.8,.6,.25,.2,.25,.1,.35,.55,.05][i]),heat:energy*.2,waste:mass*.0002*(i+1),failure:b?'Invalid predecessor or defect limit':['Road exposure','Hoist load','Bearing or slip','Vibration limit','Overturn or reach','Dust limit'][i]||'Review limits'}
for(const k of reserved)lanes[k]=end
}
let total=Math.max(...lanes),wait=jobs.reduce((a,j)=>a+j.wait,0)
const {peak,exposure}=exposureStats(jobs)
return {jobs,total,wait,peak,exposure,dose:jobs.reduce((a,j)=>a+j.dust,0)}
}
export const targets=['Timber house','RC building','Roadway','Buried pipe','Pedestrian zone','Site boundary']
import {auxPose,boundary,cargoPose,corridor,reachRatio} from './envelope.ts'
// Convert the illustrative pressure sensitivity to an additive dB correction.
// Unspecified receivers (including the field grid) use zero correction.
const noiseOffsetDb=[0,-20*Math.log10(.8),-20*Math.log10(.9)]
export const noiseLimit=(x:Design,target=-1)=>75-5*x.night-(x.recipe&&x.environment===0&&x.night?3:0)+20*Math.log10(vulnerability(x,target))+(noiseOffsetDb[target]??0)
const all=[0,1,2,3,4,5,6]
export const channels=[all,all,all,[0,3,4,5,6],all,[0,1]]
export function positions(d:number,x?:Design):number[][]{
 if(!x)return [[-d,0],[5,-d],[0,17],[-4,4],[14,12],[0,-12]]
 const {rx,rz,X,Z}=bounds(x)
 return [...(x.mapped?[[x.houseX,x.houseZ],[x.rcX,x.rcZ],x.streetN?nearest(points(x,'street')):[0,rz],x.pipeN?nearest(points(x,'pipe'),x.yardX??-4,x.yardZ??3):[-4,4],[x.personX,x.personZ]]:[[-d-rx+17,0],[5,-d-rz+17],[0,rz],[-4,4],[X+1,Z]]),boundary(x)]
}
export const metrics=['Vibration','Noise','Dust exposure','Settlement','Differential','Fall reach','Added stress']
export const units=['mm/s','dB','idx·min','mm','mm','m','kPa']
export const causes=['Hammer + concurrent tools → ground transmission → velocity','Source power → distance + screening → level','Work duration → wind transport → cumulative dose','Weight / footprint → soil compression','Ground gradient → unequal movement','Release speed + wind → flight + rebound','Contact pressure → depth attenuation']
export const fixes=['Stagger hammer work','Raise barrier','Screen or reduce overlap','Spread load','Stiffen subgrade','Lower lift height','Increase contact area']
export function solve(raw:Design,p:Plan=plan('temp' in raw),f=1,seed=42){
let b='temp' in raw,x=defaults(b)
for(let [k,[,,v,min,max,s]] of Object.entries(spec(b)))x[k]=Number.isFinite(raw[k])?Math.min(max,Math.max(min,s===1?Math.round(raw[k]):raw[k])):v
if(!b)for(let [k,v] of Object.entries(raw))if(meshKey(k,v))x[k]=v
const tpl=recipe(x)
const outside=b?[]:['floors','wind','material','soil','area','qty','L','W','H','mass','dig','recipe'].filter(k=>!Number.isFinite(raw[k])||raw[k]!==x[k])
if(tpl)seed=x.variant
let {L,W,H,qty,area,tiers,drop,speed}=x
let material=b?8:x.material>=3?x.material+7:x.material, [rho,E,allow,mu,e,trans,vul]=mats[material],ground=x.soil===3?[2600,8000,2,.72,.15,1.17]:mats[3+x.soil]||mats[4]
if(b&&x.substrate){rho=materials[25].rho;E=materials[25].E;allow=20}
let volume=L*W*H*(b?1e-9:1),unit=b?volume*rho+L*W*x.layers*x.foil*1e-12*x.fill/100*mats[9][0]+x.parts*x.part/1000:x.mass||volume*rho
let mass=unit*qty,weight=mass*g,s=schedule(x,p,b,mass)
let derived:Record<string,[number,string]>={'Total mass':[mass,'kg'],'Total volume':[volume*qty,'m³'],'Weight':[weight,'N'],'Unit mass':[unit,'kg'],'Duration':[s.total,'min'],'Queue':[s.wait,'min'],'Waste':[s.jobs.reduce((a,j)=>a+j.waste,0),'kg'],'Heat':[s.dose*.2,'MJ']}
let history:{id:number,at:number,state:Record<string,number>}[]=[]
let rows:number[][]=[],limits:number[][]=[],labels=metrics,u=units,paths=causes,tips=fixes,physical:any={}
if(!b){
const land=bounds(x),team=fleet(x)
const hoist=!p.method||s.jobs.some(j=>j.lift)
derived['Site area']=[land.area,'m²']
derived['Crane conflicts']=[team.conflicts,'pairs']
derived['Hoist waves']=[team.waves.length,'cycles']
derived['Coordination wait']=[s.jobs.reduce((a,j)=>a+j.coordination,0),'min']
derived['Gross floor area']=[floorArea(x)*x.floors,'m²']
derived['Frame pressure']=[(tpl?.form==='road'?1.8:tpl?.form==='bridge'?8:tpl?.form==='tunnel'?3:x.floors*[3.8,6,2.1][x.structure]),'kPa']
derived['Roof level']=[x.floors*x.storey,'m']
const n=Math.min(tiers,qty),stack=unit*n,payload=unit*Math.min(x.batch,qty),cg=n*H/2,pressure=weight/area/1000,bottom=unit*g*(n-1)
const dir=x.direction*Math.PI/180,side=L*Math.abs(Math.sin(dir))+W*Math.abs(Math.cos(dir))
const face=x.face||side*H*n,wind=.613*1.3*face*x.wind**2,liftWind=.613*1.3*(x.face||side*H*Math.min(x.batch,qty))*x.wind**2
const turn=wind*cg+stack*g*x.offset,restore=stack*g*Math.min(W,Math.sqrt(area))/2,ratio=turn/restore
const stat=mu*(x.pad?[1,1.1,1.65,1.2][x.pad]:[.75,1,1.15,1.2][x.soil])*(1-x.rain*.012),friction=stack*g*stat
mu=.8*stat
const inertia=stack*(W**2+(2*cg)**2)/3,alpha=Math.max(0,turn-restore)/inertia
const span=Math.min(L,x.span||L/Math.sqrt(1+area/24)),cross=[2,7,8].includes(x.material)?500:E
const indentation=stack*g*H/(Math.min(area/Math.ceil(qty/n),W*L)*cross*1000)
const beamLoad=beam(stack*g,span,W,H,E),stress=beamLoad.stress/2,deflection=beamLoad.deflection*5/8
const wetBearing=1/(1+.015*x.rain),use=100*Math.max(stress/allow,pressure/(ground[2]*1000*wetBearing),hoist?payload/8000:0),fall=Math.sqrt(2*g*drop)
const flight=fall/g
function reachFor(v:number){
 const impact=v+liftWind/payload*flight
 return Math.hypot(L,W,H)/2+v*flight+.5*liftWind/payload*flight**2+impact*2*e*flight+impact**2/(2*g*mu)
}
const reach=reachFor(speed)
const consolidation=x.soil===0?.55*(1-Math.exp(-x.days/90)):0
const wet=x.soil===1?x.saturation/100*Math.min(1,s.exposure/500):0
const groundFactor=1+consolidation+wet
const settle=groundFactor*pressure*Math.sqrt(area)/ground[1]*f*(1+x.rain*.015)*(x.pad===3?.72:1)
const frame=derived['Frame pressure'][0],radius=Math.max(1,Math.sqrt(floorArea(x))),frameSink=groundFactor*frame*radius/ground[1]*f*(1+x.rain*.015)
history=p.method?methodHistory(s.jobs):advance(p.order,s.jobs,{frame:0,dose:0,stock:0},(previous,i)=>({
 frame:previous.frame+(({7:.05,8:.10,9:.85} as Record<number,number>)[i]||0),
 dose:previous.dose+s.jobs[i].dust,stock:i===1?mass:i===4?0:previous.stock
}),plan().duration)
const edges=barriers(x),shield=1,amp=s.peak*trans*ground[5]*f*(x.pad===2?gain(x.frequency,3,.15):1)
const paths3=[false,true].map(v=>pendulum(x,v,liftWind,payload,mats[material][8]))
Object.assign(derived,{'Period':[2*Math.PI*Math.sqrt(x.rope/g),'s'],'Peak sway':[paths3[1].peak,'m'],'Wind angle':[Math.atan2(liftWind,payload*g)*180/Math.PI,'°'],'Stack inertia':[inertia,'kg·m²'],'Support span':[span,'m'],'Indentation':[indentation,'mm'],'Static friction':[stat,'1'],'Sliding friction':[mu,'1'],'Projected area':[face,'m²'],'Frame settlement':[frameSink,'mm']})
const route=liftPlan(x)
physical={...yard(x),route,yardFlags:yardIssues(x,route),team,land,groundFactor,soilE:ground[1],soilT:ground[5],edges,frame,frameSink,radius,factor:f,alpha,stack,stat,friction,liftWind,indentation,wave:[120,220,360,480][x.soil],damping:mats[material][8],vul,trans,beamRatio:stress/allow,wetBearing,bearing:pressure/(ground[2]*1000*wetBearing),pressure,cg,ratio,use,reach,settle,amp,shield,wind,mu,e,fall,payload}
Object.assign(derived,{'Contact pressure':[pressure,'kPa'],'Center of mass':[cg,'m'],'Tip margin':[(1-ratio)*100,'%'],'Load utilization':[use,'%'],'Capacity factor':[100/use,'×'],'Momentum':[payload*speed,'kg·m/s'],'Kinetic energy':[payload*speed**2/2,'J'],'Drop energy':[payload*g*drop,'J'],'Impact speed':[fall,'m/s'],'Impact impulse':[payload*fall*(1+e),'N·s'],'Friction limit':[friction,'N'],'Braking distance':[speed**2/(2*g*mu),'m'],'Slide ratio':[wind/friction,'×'],'Wind force':[wind,'N'],'Overturn':[turn,'N·m'],'Restoring':[restore,'N·m'],'Tip utilization':[ratio*100,'%'],'Beam stress':[stress,'MPa'],'Strain':[stress/E,'1'],'Deflection':[deflection,'mm'],'Lower load':[bottom,'N'],'Fatigue proxy':[Math.ceil(qty/x.batch)*(stress/allow)**3,'idx'],'Spread at 1 m':[weight/(Math.sqrt(area)+1)**2/1000,'kPa'],'Impact force':[payload*fall*(1+e)/.08,'N'],'Elastic shortening':[bottom*H/(W*L*E*1000),'mm'],'Load integral':[weight*s.total,'N·min'],'Source settlement':[settle,'mm'],'Peak power':[s.peak,'idx'],'Emissions':[s.dose,'idx·min'],'Overlap exposure':[s.exposure,'idx²·min'],'Congestion':[(x.crews-1)*4,'%']})
physical.template=tpl;physical.hoist=hoist
physical.pit=excavation(x)
Object.assign(physical,screens(x,physical))
if(!hoist)physical.audit=physical.audit.filter((c:any)=>!c.id.includes('load chart'))
physical.use=hoist?Math.max(use,...physical.cycles.map((c:any)=>100*payload/c.cap)):use
derived['Load utilization'][0]=physical.use
derived['Capacity factor'][0]=100/physical.use
derived['Excavation sink']=[physical.pit.peak*f,'mm']
derived['Wet bearing factor']=[wetBearing,'×']
derived['C1 chart load']=[physical.cycles[0].cap,'kg']
Object.defineProperty(physical,'paths3',{value:paths3})
const hooks=team.towers.map(c=>c.id?[false,true].map(v=>pendulum(x,v,liftWind,payload,mats[material][8],c)):paths3)
Object.defineProperty(physical,'hooks',{value:hooks})
physical.craneStats=hooks.map(([unload,transfer],id)=>{
 const active=team.waves.some(ids=>ids.includes(id))
 const release=id?Math.max(active?unload.release:0,transfer.release):Math.max(speed,unload.release,transfer.release)
 return {id,peak:transfer.peak,release,reach:reachFor(release)}
})
physical.reach=Math.max(...physical.craneStats.map((c:any)=>c.reach))
derived['Peak sway'][0]=Math.max(...hooks.map(pair=>pair[1].peak))
derived['C1 radius']=[route.radius,'m']
derived['Unload travel']=[route.legs[0].length,'m']
derived['Transfer travel']=[route.legs[1].length,'m']
const geometry=corridor(x,physical,positions(x.distance,x))
physical.checks=geometry.checks
physical.overreach=hoist?geometry.flags:[]
physical.buildings=hoist?geometry.buildings:[]
Object.defineProperty(physical,'legs',{value:geometry.paths})
Object.defineProperty(physical,'trajectory',{value:geometry.path})
positions(x.distance,x).forEach(([a,z],i)=>{
let r=Math.max(1,Math.hypot(a,z)),down=Math.cos(Math.atan2(z,a)-dir),screen=screening(x,edges,a,z,[3,13,1.5,1.5,1.5,1.5][i],i)
let k=[1,.8,.9,1.2,1,1][i],response=i<2?gain(x.frequency,[6,3][i],[.05,.04][i]):1
const start=groundAt(physical,a,z,1,1,0),finish=groundAt(physical,a,z,0,.6,1)
const beforeStrip=tpl?.form==='demolition'?groundAt(physical,a,z,1,1,1,0):start
const peak=start.map((v,j)=>Math.max(v,finish[j],beforeStrip[j]))
rows.push([amp*response*55/r**1.12,sound(101,r,s.peak*screen.sound*f*Math.exp(down*x.wind/40)),s.dose*screen.dust*f*Math.exp(down*x.wind/12-x.rain*.07)/(1+r/6)**2,peak[0],peak[1],geometry.checks[i].reach,peak[2]])
limits.push([5/k,noiseLimit(x,i),16/k,8/k,3/k,geometry.checks[i].gap,80/k].map((v,j)=>j===0?v*vulnerability(x,i)/(i===0?mats[2][6]:i===1?mats[1][6]:1):v))
// Preserve metric IDs across targets. Missing channels have no estimates or limits.
for(const j of all)if(!channels[i].includes(j)||!hoist&&j===5){delete rows[i][j];delete limits[i][j]}
})
const pipe=response(x.pipeType?22:11,rows[3][6],20,0,0),road=response(16,rows[2][6],x.roadTemp,(p.method?s.jobs.filter(j=>j.traffic).reduce((a,j)=>a+j.dur,0):s.jobs[0].dur)*60,x.rain)
derived['Pipe ovality']=[pipe.ring*100,'%']
derived['Road strain']=[road.strain*100,'%']
derived['Clay consolidation']=[consolidation*frameSink/groundFactor,'mm']
}else{
// Board state is carried through the same scheduled operations.
const above=x.substrate?0:Math.max(0,x.temp-150),zStrain=((x.temp-25-above)*60+above*260-(x.temp-25)*17)*1e-6
const hotE=above?4000:E,cu=x.foil*x.fill*x.layers/100000/H
const below=x.temp-25-above, effective=(e:number)=>e*cu*110000/(e+cu*110000)
const integrated=effective(E)*below+effective(4000)*above
const meanE=(E*below+4000*above)/(x.temp-25),unmelted=x.temp<217
derived['Z mismatch']=[zStrain*100,'%'];derived['Hot modulus']=[hotE,'MPa']
let {strain,expansion}=x.substrate?{strain:18e-6*(x.temp-25),expansion:35e-6*(x.temp-25)*L}:thermal(x.temp-25,L),drill=0,smear=0,coverage=0,variation=0,etch=0,warp=0,stress=0,joint=0,adhesion=1
history=advance(p.order,s.jobs,{drill,smear,coverage,variation,etch,warp,stress,adhesion,joint},(state,i,t)=>{
;({drill,smear,coverage,variation,etch,warp,stress,adhesion,joint}=state)
switch(i){
case 1:adhesion=Math.sqrt(t)*H/1.6;break
case 2:drill=f*.012*(1+x.vias/1000)*H/x.hole/t;break
case 3:smear=drill/(1+t);break
case 4:coverage=t/(1+smear);break
case 5:variation=f*(.04+x.crews*.01+x.fill/800+x.balance/600+smear)/Math.max(.05,coverage*t);break
case 6:etch=.00055*x.foil*t*(1+variation);break
case 7:adhesion*=Math.sqrt(t);break
case 8:coverage*=Math.sqrt(t);break
case 9:joint=unit*x.parts/100/t;break
case 10:stress=integrated*(strain/(x.temp-25))*f*(1+x.ramp/8+x.hold/240)*x.layers/6;warp=stress/meanE*L**2/H*x.balance/100*(1+unit)*t/8; joint+=Number(unmelted)+Math.abs(x.temp-240)/100+Math.abs(x.hold-50)/150+smear;break
}
return {drill,smear,coverage,variation,etch,warp,stress,adhesion,joint}
},plan(true).duration)
const creep=response(21,0,x.temp,x.hold,0).creep
derived['Solder creep']=[creep,'idx']
joint*=creep/(1+Math.log1p(45)*(.1+225/300))
adhesion/=1+x.moisture*(x.substrate?.35:.12)
let width=Math.max(.001,x.trace-etch),risk=[etch/x.trace,variation*x.fill/100,drill+smear+zStrain*H/x.hole,variation*35/x.foil,warp,(stress/allow+zStrain*cu*25)/adhesion,joint/coverage,drill/x.hole]
labels=['Open trace','Short circuit','Via defect','Thin copper','Warpage','Delamination','Solder defect','Land offset'];u=labels.map((_,i)=>i===4?'mm':'idx')
paths=['Etch time → width loss','Copper coverage → bridging','Drill offset → smear','Seed coverage → plating spread','Cu imbalance → bending','CTE mismatch → interface stress','Dwell + assembly load → joint','Drill drift → annular loss'];tips=['Widen trace','Lower fill','Increase bore','Reduce batch','Balance faces','Slow ramp','Tune dwell','Reduce drill feed']
rows=[risk];limits=[[.25,.22,.24,.3,1,.65,.5,.5]]
Object.assign(derived,{'Panel area':[L*W*qty,'mm²'],'Expansion':[expansion,'mm'],'Mismatch':[strain,'1'],'Thermal stress':[stress,'MPa'],'Load utilization':[100*stress/allow,'%'],'Capacity factor':[allow/stress,'×'],'Copper spread':[variation*x.foil,'µm'],'Trace resistance':[.017*L/(width*x.foil),'Ω'],'Expected yield':[unmelted?0:100*Math.exp(-risk.reduce((a,v,i)=>a+v/limits[0][i],0)*.015),'%']})
physical={allow,unmelted,meanE,hotE,zStrain,cu,warp,drill,smear,coverage,variation,etch,stress,adhesion,joint,width,use:100*stress/allow}
}
const extraCranes=!b&&physical.hoist?x.cranes-1:0
const people=b?2+Math.ceil(x.crews/6):2+3*x.crews+2*extraCranes
const cost=b?Math.round(50*x.qty+people*s.total*3):Math.round(people*s.total*42+extraCranes*s.total*75+s.total*110+x.pad*850+x.liner*2200+x.area*900+(x.wall?x.height*x.wall*3600:0))
const co2=b?s.dose*.003+x.qty*.05:s.dose*.12+extraCranes*s.total*.045+s.total*.04+x.pad*.75+x.liner*1.5+x.area*.8+(x.wall?x.height*x.wall*1.5:0)
Object.assign(derived,{'Budget estimate':[cost,'JPY'],'Staff':[people,'people'],'Emissions estimate':[co2,'kg CO₂e']})
let failures=rows.flatMap((r,i)=>r.flatMap((v,j)=>v>limits[i][j]?[(b?'Panel':targets[i])+' / '+labels[j]]:[]))
if(!b){
 Object.assign(physical,fieldAudit(x,physical,s.jobs,rows,limits,s.peak))
 if(p.method)gates(physical,s.jobs)
 if(outside.length)physical.unknown.push('Missing or out of range · '+outside.join(', '))
 if(tpl?.rules.includes('survey')&&!x.surveyed)physical.unknown.push('Survey missing')
 if(tpl&&(x.environment===3||tpl.rules.includes('runoff'))&&!x.intercept)physical.audit.push({id:'River review',input:'Runoff',formula:'containment record',value:1,limit:0,delta:1,unit:'count'})
 if(tpl?.rules.includes('groundwater'))physical.audit.push({id:'Groundwater review',input:'No hydraulic model',formula:'review needed',value:1,limit:0,delta:1,unit:'count'})
 const issues=[...physical.hard,...physical.unknown,...areaIssues(x).filter(k=>physical.hoist||k.includes("footprint")),...physical.yardFlags]
 physical.mastOutside=issues.includes('Moved mast outside site')
 failures.push(...issues,...physical.audit.filter((c:any)=>c.delta>1e-7).map((c:any)=>c.id))
}
if(physical.unmelted)failures.push('Unmelted solder')
if(!b){
 failures.push(...physical.overreach)
 for(const bld of physical.buildings)if(bld.reach>bld.gap)failures.push(bld.id+' / Fall reach')
}
// Constant wind: retain the planned forecast, cap actual progress.
const exposed=[1,4,5,9,10,11,12,13]
const stopAt=!b&&x.wind>=10&&(!p.method||s.jobs.some(j=>j.wind))?Math.min(...s.jobs.filter(j=>(p.method?j.wind:exposed.includes(j.i))).map(j=>j.start)):null
const holdAt=p.method?Math.min(...s.jobs.filter(j=>j.record!=='assumed').map(j=>j.end)):Infinity
if(holdAt<Infinity){
 history=history.filter(step=>step.at<=holdAt)
 failures.push('Hold point')
 for(const j of s.jobs)j.stopAt=Math.min(holdAt,stopAt??Infinity)
}
if(stopAt!==null){
 history=history.filter(step=>step.at<=stopAt)
 failures.push('Strong wind stop')
 if(x.wind>30)failures.push('Secure equipment and prevent overturning')
 for(const j of s.jobs){j.stopAt=Math.min(holdAt,stopAt);j.windStop=(p.method?j.wind:exposed.includes(j.i))}
}
if(physical.use>100)failures.push('Load utilization > 100%')
if(physical.ratio>1)failures.push('Overturning moment')
if(physical.wind>physical.friction)failures.push('Sliding')
const across=b?[]:opposite(x,physical,positions(x.distance,x),s.peak,s.dose,rows,limits)
return {stopAt,x,b,across,history,seed,...s,derived,physical,rows,limits,labels,u,paths,tips,failures:[...new Set(failures)]}
}
export type Result=ReturnType<typeof solve>

export function instant(r:Result,i:number,t:number){
t=Math.min(t,r.stopAt??t)
if(r.b)return r.rows[0].map((v,j)=>{
 const step=r.jobs[[6,6,3,5,10,10,10,2][j]]
 const frac=elapsed(step,t)/step.dur
 if(j===2)return r.physical.drill*elapsed(r.jobs[2],t)/r.jobs[2].dur+r.physical.smear*frac
 return frac?v*frac:null
})
const d=Math.hypot(...positions(r.x.distance,r.x)[i]),lag=t-d/r.physical.wave/60,h=r.jobs[3]
const soundPower=activity(r.jobs,t-d/343/60)/r.peak
if(r.physical.handoffs){
 const excavation=r.jobs.find(j=>['pit','shaft','break','mill'].includes(j.key))
 const pit=excavation?elapsed(excavation,t)/excavation.dur:0
 const [a,z]=positions(r.x.distance,r.x)[i]
 const frame=deliveryProgress(r,t),ground=groundAt(r.physical,a,z,0,0,frame,pit)
 const row=r.rows[i],power=activity(r.jobs,lag)/r.peak
 return [row[0]*power,soundPower&&1 in row?row[1]+10*Math.log10(soundPower):null,2 in row?row[2]*dustAt(r.jobs,t)/r.dose:null,ground[0],ground[1],r.jobs.some(j=>j.lift&&running(j,t))?row[5]:null,ground[2]].map((v,k)=>k in row?v:null)
}
const pulse=running(h,lag)?h.power*.84*(1-Math.exp(-(elapsed(h,lag)/3%1)*4)):0
const power=(activity(r.jobs,lag)-pulse)/r.peak,load=stock(r,t)
const dose=dustAt(r.jobs,t)
const row=r.rows[i],[a,z]=positions(r.x.distance,r.x)[i]
const ground=groundAt(r.physical,a,z,load,compression(r,t),frameProgress(r,t),phase(r,6,t))
return [row[0]*power,soundPower&&1 in row?row[1]+10*Math.log10(soundPower):null,2 in row?row[2]*dose/r.dose:null,ground[0],ground[1],motion(r,t).reach,ground[2]].map((v,j)=>channels[i].includes(j)?v:null)
}

export function phase(r:Result,i:number,t:number){return elapsed(r.jobs[i],t)/r.jobs[i].dur}
function completed(r:Result,i:number,t:number){
 const cycles=r.physical.team.waves.length
 const v=(i===1?Math.min(1,phase(r,i,t)/.9):phase(r,i,t))*cycles
 return Math.min(r.x.qty,r.physical.team.waves.slice(0,Math.floor(v+.3)).reduce((n:number,w:number[])=>n+w.length,0)*r.x.batch)
}
export function stock(r:Result,t:number){
 return (completed(r,1,t)-completed(r,4,t))/r.x.qty
}
// The residual part is a scenario assumption, not measured soil recovery.
export function compression(r:Result,t:number){
 return stock(r,t)*(.55+.45*phase(r,2,t))+.6*phase(r,4,t)
}
export const resources=['Duration','Budget estimate','Staff','Emissions estimate']
export const capMultipliers=[1.6,1.65,1.25,1.25]
export function worst(r:Result){
 return r.rows.flatMap((row,i)=>row.map((value,j)=>({i,j,value,limit:r.limits[i][j],ratio:!r.b&&j===1?10**((value-r.limits[i][j])/20):!r.b&&j===5?reachRatio(value,r.limits[i][j]):value/r.limits[i][j]}))).sort((a,b)=>b.ratio-a.ratio)[0]
}
export function frameProgress(r:Result,t:number){if(r.physical.handoffs)return deliveryProgress(r,t);let last=0,progress=0
 for(const {state,id} of r.history){
 if(state.frame!==last)progress+=(state.frame-last)*phase(r,id,t)
 last=state.frame
 }
 return r.physical.template?.form==='demolition'?1-progress:progress}
export function preview(r:Result){if(r.stopAt!==null)return r.stopAt;const j=r.jobs[4];return j.start+.35*j.dur/r.physical.team.waves.length}
export function motion(r:Result,t:number){
 const p=r.jobs.map(j=>phase(r,j.i,t)),{x,physical:q}=r
 const transfer=t>=r.jobs[4].start, lifting=(running(r.jobs[1],t)&&p[1]<.9)||running(r.jobs[4],t)
 const cycles=q.team.waves.length,elapsedLifts=(transfer?p[4]:Math.min(1,p[1]/.9))*cycles
 const dispatch=assignment(q.team.waves,elapsedLifts/cycles)
 const turn=elapsedLifts%1,part=Math.min(1,turn/.7),returning=turn>.7
 const u=returning?(1-turn)/(1-.7):part
 const pose=cargoPose(transfer,u,q.paths3[+transfer].data,q.route)
 const theta=!dispatch.ids.includes(0)||(!transfer&&p[1]>=.9)?q.route.yaw:pose.theta
 const arm=t>=r.jobs[6].start?9:!dispatch.ids.includes(0)||(!transfer&&p[1]>=.9)?q.route.arm:pose.arm
 const lift=(!returning&&lifting)?Math.sin(u*Math.PI):0
 const {dx,dz,up}=lift?pose:{dx:0,dz:0,up:0}
 const swing=Math.max(dispatch.ids.includes(0)?Math.hypot(dx,dz):0,...dispatch.ids.map(id=>id&&lift?auxPose(q.team.towers[id],turn,q.hooks[id][+transfer].data).swing:0)),tilt=Math.atan2(x.offset,x.L*x.pick/200*Math.tan(x.sling*Math.PI/180))+Math.asin(Math.max(-1,Math.min(1,(dx*Math.cos(theta)+dz*Math.sin(theta))/x.rope)))
 const ax=5+arm*Math.cos(theta),az=4+arm*Math.sin(theta)
 const mx=ax+(dispatch.ids.includes(0)?dx:0),mz=az+(dispatch.ids.includes(0)?dz:0)
 const pile=running(r.jobs[3],t),beat=elapsed(r.jobs[3],t)/3
 const exit=p[5]>0||p[1]>.9,road=exit?(p[5]>0?Math.max(0,(p[5]-.25)/.75):(p[1]-.9)*10):1-p[0]
 const trips=Math.ceil(r.derived['Total mass'][0]/12000)
 const [truckX,truckZ]=x.mapped&&x.streetN>=2?pathPoint([...points(x,'street'),[-7,9]],1-road):[-7-(q.land.rx-7)*Math.min(1,road*2),Math.min(9,q.land.Z-2)+Math.max(0,road*2-1)*(q.land.Z+11)]
 const framing=running(r.jobs[9],t)||running(r.jobs[10],t)
 const frameClock=(p[9]*x.floors+p[10])*q.team.groups.length
 const hookIds:number[]=framing?(frameClock%1<.7?q.team.groups[Math.floor(frameClock)%q.team.groups.length]:[]):(lifting&&!returning?dispatch.ids:[])
 const liveReach=Math.max(0,...hookIds.map(id=>q.craneStats[id].reach))
 return {p,dispatch,exit,road,trips,truckX,truckZ,theta,arm,ax,az,mx,mz,lift,carrying:lifting&&!returning&&dispatch.ids.includes(0),swing,beat,pile,loaded:stock(r,t),
 tilt,height:.7+x.drop*lift+up,delivered:completed(r,1,t),placed:completed(r,4,t),
 pressure:q.pressure*stock(r,t),sag:q.beamRatio? r.derived.Deflection[0]*stock(r,t)*(.25+.75*p[2]):0,
 sink:q.settle*compression(r,t)+q.frameSink*frameProgress(r,t),reach:liveReach,truck:p[5]>0?-7-60*p[5]:-67+60*p[0]-60*Math.max(0,p[1]-.9)*10}
}
