import {points,type XY} from './terrain.ts'
import type {Design} from './engine.ts'

export const chart=[[0,12000],[8,10500],[13,8000],[17,5300],[24,3200],[30,1800]]
export function capacity(radius:number){
 for(let i=1;i<chart.length;i++){
  const [a,b]=chart[i-1],[c,d]=chart[i]
  if(radius<=c)return b+(d-b)*(radius-a)/(c-a)
 }
 return 0
}
export const assuranceFields={
 dig:['Excavation depth','m',0,0,30,.1],digX:['Pit centre X','m',0,-120,120,.1],digZ:['Pit centre Z','m',0,-120,120,.1],
 shore:['Shoring factor','×',.65,.1,1,.05],cover:['Pipe axis depth','m',1,.3,40,.1],gapMin:['Required clearance','m',1,.1,10,.1],
 truckR:['Minimum turn radius','m',6,2,30,.5],apron:['Turning apron','m',10,2,60,.5],concrete:['Batch to placement','min',65,0,240,1],
 wbgt:['Adjusted WBGT','°C',20,0,50,.5],accl:['Acclimatised','id',0,0,1,1,['No','Yes']],workload:['Metabolic rate','id',0,0,1,1,['Moderate','High']]
}
// Minimise distance to a rectangular pit along each pipe centreline segment.
// Squared distance to the closed convex box is convex on each segment.
export function excavation(x:Design){
 const pipe:XY[]=x.pipeN>=2?points(x,'pipe'):[[-4,-15],[-4,17]]
 const hx=x.front/2,hz=x.depth/2
 let gap=Infinity,from=[0,0],to=[0,0]
 for(let i=1;i<pipe.length;i++){
  const [a,b]=pipe[i-1],[c,d]=pipe[i]
  function at(t:number){
   const u=a+t*(c-a),v=b+t*(d-b)
   const s=Math.max(x.digX-hx,Math.min(u,x.digX+hx)),z=Math.max(x.digZ-hz,Math.min(v,x.digZ+hz))
   const g=Math.hypot(s-u,z-v,Math.max(0,x.cover-x.dig))
   if(g<gap){gap=g;from=[u,v];to=[s,z]}
   return g
  }
  let l=0,h=1
  for(let k=0;k<56;k++){const m=(h-l)/3;if(at(l+m)<at(h-m))h-=m;else l+=m}
  at(0);at(1);at((l+h)/2);at(.5)
 }
 return {from,to,hx,hz,gap,depth:x.dig,cx:x.digX,cz:x.digZ,peak:x.dig*[5,3,1.5,.3][x.soil]*x.shore*(1+.015*x.rain)}
}
export function screens(x:Design,q:any){
 const radii=q.team.towers.map((c:any,i:number)=>i?x.jib:Math.max(...q.route.legs.flatMap((l:any)=>[l.start,l.end])))
 const cycles=radii.map((r:number,i:number)=>({r,cap:capacity(r),i}))
 const limit=x.workload?(x.accl?26:23):(x.accl?28:26)
 const available=Math.min(x.apron,x.roadWidth/2+x.apron/2)
 const checks:{id:string,input:string,formula:string,value:number,limit:number,unit:string,delta:number}[]=[]
 const rule=(id:string,input:string,formula:string,value:number,limit:number,unit:string,lower=false)=>checks.push({id,input,formula,value,limit,unit,delta:(lower?-1:1)*(value-limit)})
 for(const z of cycles)rule('C'+(z.i+1)+' · load chart',z.r.toFixed(2)+' m × '+Math.round(q.payload)+' kg','100 m / C(r)',100*q.payload/z.cap,100,'%')
 if(x.dig>0)rule('Pipe clearance',x.dig+' m / '+x.cover+' m','min ‖pipe − pit‖',q.pit.gap,x.gapMin,'m',true)
 rule('Truck turn',x.apron+' m · '+x.roadWidth+' m','Rmin ≤ min(apron, (road + apron)/2)',x.truckR,available,'m')
 if(q.template?q.template.rules.includes('concrete'):x.structure===1||x.material===1)rule('Concrete window',x.concrete+' min','t(place) − t(batch)',x.concrete,90,'min')
 rule('WBGT', (x.workload?'High':'Moderate')+' / '+(x.accl?'accl.':'unaccl.'),'WBGT + clothing adjustment',x.wbgt,limit,'°C')
 return {cycles,audit:checks,heat:x.wbgt>limit}
}

export const fieldSpecs={
 basis:['Evidence','id',0,0,2,1,['Illustrative','Missing','Conflicting']],
 riggers:['Qualified riggers','people',6,0,10,1],signals:['Signal crew','people',6,0,10,1],absence:['Absent riggers','people',0,0,10,1],
 sling:['Sling angle above horizontal','°',60,10,85,1],pick:['Pick spacing / length','%',80,20,100,1],wireLimit:['Leg capacity','kN',100,1,500,1],tag:['Tag line','id',1,0,1,1,['No','Yes']],
 outrigger:['Extension','%',100,20,100,1],plate:['Pad area per leg','m²',4,.1,25,.1],bearingLimit:['Support bearing','kPa',150,5,2000,1],
 trialPit:['Trial pit','id',0,0,1,1,['No','Yes']],witness:['Utility witness booked','id',0,0,1,1,['No','Yes']],
 footZ:['Footpath Z','m',3,-500,500,.5],footA:['Path start','m',-10,-500,500,.5],footB:['Path end','m',10,-500,500,.5],isolate:['Physical barrier','id',0,0,1,1,['No','Yes']],
 clock:['Shift begins','h',8,0,23.5,.5],weekday:['First weekday','id',0,0,6,1,['Mon','Tue','Wed','Thu','Fri','Sat','Sun']],
 allowFrom:['Agreement start','h',0,0,23.5,.5],allowTo:['Agreement end','h',24,.5,24,.5],restDay:['No work','id',0,0,7,1,['None','Mon','Tue','Wed','Thu','Fri','Sat','Sun']],
 profileA:['House occupancy','id',0,0,4,1,['Home','School','Hospital','Nursery','Elder care']],
 profileB:['RC occupancy','id',0,0,4,1,['Home','School','Hospital','Nursery','Elder care']],
 escort:['Traffic marshal','id',0,0,1,1,['No','Yes']],schoolAM:['School AM','h',7.5,0,23,.5],schoolPM:['School PM','h',15,0,23,.5]
}
Object.assign(assuranceFields,fieldSpecs)
export const profiles=['Home','School','Hospital','Nursery','Elder care']
export const vulnerability=(x:Design,i:number)=>[1,.9,.75,.8,.85][i===0?x.profileA:i===1?x.profileB:0]??1
export function fieldAudit(x:Design,q:any,jobs:any[],rows:number[][],limits:number[][],peak:number){
 const hard:string[]=[],unknown:string[]=[],audit=q.audit
 const push=(id:string,input:string,formula:string,value:number,limit:number,unit:string,block=false)=>{
  audit.push({id,input,formula,value,limit,unit,delta:value-limit})
  if(block&&value>limit+1e-7)hard.push(id)
 }
 if(x.basis)unknown.push(x.basis===1?'Missing source':'Conflicting inputs')
 if(q.hoist!==false){
 const span=x.L*x.pick/200,angle=x.sling*Math.PI/180
 const need=q.handoffs||jobs[0]?.key?1:Math.max(q.team.width,...q.team.groups.map((a:any)=>a.length))
 const available=Math.max(0,x.riggers-x.absence)
 push('Riggers',x.riggers+' − '+x.absence,'parallel lifts ≤ available',need,available,'people',true)
 push('Signallers',String(x.signals),'one per lift',need,x.signals,'people',true)
 if(available===1||x.signals===1)push('Single point of failure','No reserve','required reserve',2,1,'people')
 if(x.offset>=span)unknown.push('CG outside two pick points')
 else{
  push('Sling',q.payload.toFixed(1)+' kg · '+x.offset+' m · '+x.sling+'°','mg(1+e/a)/(2 sin θ)',q.payload*9.81*(1+x.offset/span)/(2000*Math.sin(angle)),x.wireLimit,'kN',true)
  push('Tilt',span.toFixed(2)+' m · '+x.offset+' m','atan(e/(a tan θ))',Math.atan2(x.offset,span*Math.tan(angle))*180/Math.PI,10,'°')
 }
 if(x.L>6&&!x.tag)push('Untagged load',x.L+' m','wind, length > 6 m',x.wind,5,'m/s')
 push('Extension',x.outrigger+'%','full chart requires 100%',100,x.outrigger,'%',true)
 push('Bearing',x.plate+' m² · '+x.rain+' mm/h','0.6 (200 kN + mg) / A',(200+q.payload*.00981)*.6/x.plate,x.bearingLimit*q.wetBearing,'kPa',true)
 }
 if(x.dig){
  const band=x.trialPit?.1:.6
  push('Pipe uncertainty','±'+band+' m','required gap + location error',x.gapMin+band,q.pit.gap,'m')
  if(!x.trialPit&&q.pit.gap<=band)hard.push('Trial pit required')
  if(!x.witness&&q.pit.gap<x.gapMin+band)push('Witness','Utility owner','booking required',1,0,'count')
 }
 const dist=Math.hypot(x.digZ-x.footZ,Math.max(0,Math.min(x.footA,x.footB)-x.digX,x.digX-Math.max(x.footA,x.footB)))
 if(!x.isolate)push('Slew × footpath','Z '+x.footZ+' m','excavator radius vs segment distance',5,dist,'m')
 const windows=[[[6,8],[18,21]],[[8,12],[13,16]],[[12,15],[20,24],[0,7]],[[12,15]],[[12,14],[18,24]]]
 const maxima=[0,0],at=['','']
 let restricted=0,school=0
 for(const j of jobs){
  for(let lo=j.start;lo<j.end;){
   const hi=Math.min(j.end,lo-lo%1440+j.shift)
   if(hi<=lo){lo+=1440-lo%1440;continue}
   const begin=lo+60*x.clock,end=hi+60*x.clock
   for(let day=Math.floor(begin/1440);day*1440<end;day++){
    const overlap=(a:number,b:number)=>Math.max(0,Math.min(end,day*1440+b*60)-Math.max(begin,day*1440+a*60))
    const full=overlap(0,24)
    const active=x.allowFrom<=x.allowTo?overlap(x.allowFrom,x.allowTo):overlap(0,x.allowTo)+overlap(x.allowFrom,24)
    restricted+=x.restDay===(day+x.weekday)%7+1?full:full-active
    if((j.traffic??[0,5].includes(j.i))&&[x.profileA,x.profileB].includes(1))school+=overlap(x.schoolAM,x.schoolAM+1)+overlap(x.schoolPM,x.schoolPM+1)
    ;[x.profileA,x.profileB].forEach((id,i)=>{
     if(!windows[id].some(([a,b])=>overlap(a,b)))return
     const fraction=Math.min(1,j.power/peak)
     const response=Math.max(10**((rows[i][1]-limits[i][1])/20)*Math.sqrt(fraction),rows[i][0]/limits[i][0]*fraction)
     if(response>maxima[i]){maxima[i]=response;at[i]=j.name+' D'+(day+1)}
    })
   }
   lo=hi+1440-j.shift
  }
 }
 push('Work agreement',x.allowFrom+'–'+x.allowTo+' h','Σ task minutes outside window',restricted,0,'min',true)
 if(school)push('School route',x.escort?'Marshal present':'Marshal required','delivery ∩ school hours',school,0,'min')
 maxima.forEach((m,i)=>push('Quiet window '+(i+1),profiles[i?x.profileB:x.profileA]+' '+at[i],'max(sound pressure, vibration) / limits',m*100,80,'%'))
 if(q.heat)hard.push('WBGT hold')
 return {hard,unknown}
}
